import type { ColorName, ColorStep, ResolveColorFn } from '../hooks/useResolveColor'
import { compositeLayers, fadeColor, mixOklab } from './colorMath'

/**
 * Variant recipes — how each Variant family turns a Variant and state into the
 * colors of its parts, taken from Radix Themes CSS (see GLOSSARY.md).
 *
 * Recipes return *paints* (token descriptions), not colors, so they can be
 * tested against Radix's CSS without a theme. `resolveVariantColors` turns
 * paints into colors for the active appearance, accent and overrides.
 *
 * Change colors here only. Each recipe cites the Radix selectors it mirrors.
 */

// ─── Paints ───────────────────────────────────────────────────────────────────

/**
 * `color` = the component's `color` prop (the theme accent when unset).
 * `focus` = Radix `--focus-*`: the `color` scale, except a gray component
 * keeps the theme accent (color.css sets `--focus-*` on
 * `[data-accent-color]:not([data-accent-color='gray'])` only).
 */
type PaintScale = 'color' | 'gray' | 'focus'

export type Paint =
  | { readonly scale: PaintScale; readonly step: ColorStep }
  | { readonly raw: string }
  /** Layers listed top-most first, flattened into one color. */
  | { readonly layers: readonly Paint[] }
  | { readonly fade: Paint; readonly opacity: number }
  | { readonly light: Paint; readonly dark: Paint }
  /** CSS `color-mix(in oklab, a, b weightB)`. */
  | { readonly mix: readonly [Paint, Paint]; readonly weight: number }

export const c = (step: ColorStep): Paint => ({ scale: 'color', step })
export const g = (step: ColorStep): Paint => ({ scale: 'gray', step })
export const f = (step: ColorStep): Paint => ({ scale: 'focus', step })
export const raw = (value: string): Paint => ({ raw: value })
export const layers = (...stack: Paint[]): Paint => ({ layers: stack })
export const fade = (paint: Paint, opacity: number): Paint => ({ fade: paint, opacity })
export const byMode = (light: Paint, dark: Paint): Paint => ({ light, dark })
/** `color-mix(in oklab, a, b)`; `weightB` is b's share (CSS default 50%). */
export const mix = (a: Paint, b: Paint, weightB = 0.5): Paint => ({ mix: [a, b], weight: weightB })

export const TRANSPARENT = raw('transparent')
export const WHITE = raw('#ffffff')

/** Radix `--black-a*` / `--white-a*` (same in both appearances). */
const OVERLAY_ALPHA = [0, 0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95] as const
type OverlayStep = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12
export const blackA = (step: OverlayStep): Paint => raw(`rgba(0, 0, 0, ${OVERLAY_ALPHA[step]})`)
export const whiteA = (step: OverlayStep): Paint => raw(`rgba(255, 255, 255, ${OVERLAY_ALPHA[step]})`)

/**
 * The ring of Radix `--shadow-1` (classic variants, sunken parts):
 * `inset 0 0 0 1px gray-a5` in light mode, gray-a3 over gray-a4 in dark mode.
 */
export const SHADOW_1_RING = byMode(g('a5'), layers(g('a3'), g('a4')))

// ─── Shadows ──────────────────────────────────────────────────────────────────

/**
 * A drop shadow as a recipe part: its color is a paint, the rest are numbers in
 * points. `shadowStyle` (utils/shadow.ts) turns the resolved shadow into iOS
 * `shadow*` props and Android `elevation`. Radix's inset shadows have no RN
 * equivalent; recipes keep them as rings (`border`) or the bevel instead.
 */
export interface ShadowPaint {
  readonly color: Paint
  readonly opacity: number
  readonly offsetY: number
  readonly radius: number
  /** Android `elevation`. */
  readonly elevation: number
}

/** A ShadowPaint with its color resolved. */
export interface Shadow {
  color: string
  opacity: number
  offsetY: number
  radius: number
  elevation: number
}

const BLACK = raw('#000000')

/**
 * The drop shadow of a raised classic part. Radix Card and card items have a real
 * outer shadow (--base-card-classic-box-shadow-outer); Button draws its raised look
 * with inset shadows only, which this stands in for (see llm/differences.md).
 */
const classicLift = (s: BaseState): ShadowPaint =>
  ({ color: BLACK, opacity: s.appearance === 'dark' ? 0.3 : 0.15, offsetY: 1, radius: 2, elevation: 2 })

// ─── State ────────────────────────────────────────────────────────────────────

/**
 * What every recipe receives. Each recipe adds exactly the state it decides
 * (`Disabled`, `Checked`, `Pressed`, `Focused`…), so passing a flag a recipe
 * ignores is a type error, and the recipe returns its parts for that state
 * already chosen: components never pick between a resting and a pressed paint.
 */
export interface BaseState {
  appearance: 'light' | 'dark'
  highContrast?: boolean
  /** Whether the consumer set `color` (Radix `data-accent-color`). */
  hasColor?: boolean
}

interface WithVariant<V extends string> extends BaseState {
  variant: V
}
interface Disabled { disabled?: boolean }
interface Checked { checked?: boolean }
interface Pressed { pressed?: boolean }
interface Focused { focused?: boolean }

/**
 * The parts of a drawn surface, as `paintSurface` (internal/surface) draws them:
 * `border` is a 1px layout border, `ring` a ring drawn over the content (Radix
 * inset box-shadow, `ringWidth` default 1), `bevel` the classic gradient.
 * A recipe whose component draws more than one box names each of them as a
 * surface of its own (a Slider's `track`, `range` and `thumb`).
 */
export interface SurfacePaints {
  bg?: Paint
  border?: Paint
  ring?: Paint
  ringWidth?: number
  shadow?: ShadowPaint
  bevel?: true
  opacity?: number
}

// ─── Family: buttons (Button, IconButton) — base-button.css ───────────────────

export type ButtonVariant = 'classic' | 'solid' | 'soft' | 'surface' | 'outline' | 'ghost'

export interface ButtonPaints extends SurfacePaints {
  /** The background for the state, pressed included. */
  bg: Paint
  text: Paint
  border?: Paint
  /** Extra press feedback when the pressed bg cannot change (high-contrast solid). */
  opacity?: number
  /** Classic only: the raised look's drop shadow, gone while pressed. */
  shadow?: ShadowPaint
  /** Classic only: the bevel gradient (`ClassicOverlay`). */
  bevel?: true
}

const CLASSIC_DISABLED_RING = byMode(g('a4'), layers(g('a5'), g('a2')))

function button(s: WithVariant<ButtonVariant> & Disabled & Pressed): ButtonPaints {
  const { pressedBg, pressedOpacity, ...rest } = buttonArms(s)
  return s.pressed ? { ...rest, bg: pressedBg, opacity: pressedOpacity } : rest
}

/** The resting and pressed backgrounds of a button; `button` picks one. */
function buttonArms(s: WithVariant<ButtonVariant> & Disabled & Pressed): Omit<ButtonPaints, 'opacity'> & { pressedBg: Paint; pressedOpacity?: number } {
  const hc = !!s.highContrast
  if (s.disabled) {
    // .rt-BaseButton[data-disabled]
    const text = g('a8')
    switch (s.variant) {
      // --base-button-classic-disabled-box-shadow keeps a 1px ring: gray-a4 in
      // light, gray-a5 over gray-a2 in dark (else gray-2 vanishes on gray-1)
      case 'classic': return { bg: g(2), text, border: CLASSIC_DISABLED_RING, pressedBg: g(2) }
      case 'solid':
      case 'soft': return { bg: g('a3'), text, pressedBg: g('a3') }
      case 'surface': return { bg: g('a2'), text, border: g('a6'), pressedBg: g('a2') }
      case 'outline': return { bg: TRANSPARENT, text, border: g('a7'), pressedBg: TRANSPARENT }
      case 'ghost': return { bg: TRANSPARENT, text, pressedBg: TRANSPARENT }
    }
  }
  const coloredText = hc ? c(12) : c('a11')
  switch (s.variant) {
    case 'classic':
    case 'solid':
      return {
        // .rt-variant-classic: bevel gradient at rest and :active; :active sinks (no lift).
        // [data-disabled] (set by loading too) drops both: handled above.
        ...(s.variant === 'classic' ? { bevel: true as const, shadow: s.pressed ? undefined : classicLift(s) } : {}),
        bg: hc ? c(12) : c(9),
        // base-button is the only family whose high-contrast solid text is gray-1
        text: hc ? g(1) : c('contrast'),
        // solid :active ≈ hover step 10; classic :active stays accent-9 (pressed in)
        pressedBg: hc ? c(12) : s.variant === 'classic' ? c(9) : c(10),
        // accent-12 has no darker step: fall back to opacity for press feedback
        pressedOpacity: hc ? 0.88 : undefined,
      }
    case 'soft':
      return { bg: c('a3'), text: coloredText, pressedBg: c('a5') }
    case 'surface':
      return { bg: c('surface'), text: coloredText, border: c('a7'), pressedBg: c('a3') }
    case 'outline':
      // Radix high contrast: double inset ring accent-a7 + gray-a11 → one border
      return { bg: TRANSPARENT, text: coloredText, border: hc ? g('a11') : c('a8'), pressedBg: c('a3') }
    case 'ghost':
      return { bg: TRANSPARENT, text: coloredText, pressedBg: c('a4') }
  }
}

// ─── Family: chips (Badge, Avatar, Code) — badge.css, avatar.css, code.css ────

export type BadgeVariant = 'solid' | 'soft' | 'surface' | 'outline'
export type AvatarVariant = 'solid' | 'soft'
export type CodeVariant = 'solid' | 'soft' | 'outline' | 'ghost'

export interface ChipPaints extends SurfacePaints {
  bg?: Paint
  /** `undefined` = inherit the surrounding text color. */
  text?: Paint
  border?: Paint
}

function chip(s: WithVariant<BadgeVariant | CodeVariant>): ChipPaints {
  const hc = !!s.highContrast
  const coloredText = hc ? c(12) : c('a11')
  switch (s.variant) {
    case 'solid':
      return { bg: hc ? c(12) : c(9), text: hc ? c(1) : c('contrast') }
    case 'soft':
      return { bg: c('a3'), text: coloredText }
    case 'surface':
      return { bg: c('surface'), text: coloredText, border: c('a6') }
    case 'outline':
      // high contrast: double inset ring accent-a7 + gray-a11 → one border (like buttons)
      return { bg: TRANSPARENT, text: coloredText, border: hc ? g('a11') : c('a8') }
    case 'ghost':
      // code.tsx sets data-accent-color on ghost only when `color` is passed;
      // without it the text inherits (code.css .rt-variant-ghost[data-accent-color])
      return { text: s.hasColor ? coloredText : undefined }
  }
}

const badge = (s: WithVariant<BadgeVariant>): ChipPaints => chip(s)
const avatar = (s: WithVariant<AvatarVariant>): ChipPaints => chip(s)
const code = (s: WithVariant<CodeVariant>): ChipPaints => {
  const paints = chip(s)
  // code.css solid: var(--accent-a9), unlike a Badge's accent-9; high contrast stays accent-12
  if (s.variant === 'solid' && !s.highContrast) return { ...paints, bg: c('a9') }
  return s.variant === 'outline' ? { ...paints, bg: undefined } : paints
}

// ─── Family: selection controls (Checkbox, Radio) — base-checkbox/radio.css ───

export type SelectionVariant = 'classic' | 'surface' | 'soft'

export interface SelectionPaints extends SurfacePaints {
  bg: Paint
  border?: Paint
  /** Check mark / dot. Undefined when unchecked. */
  indicator?: Paint
  /** Classic checked: the bevel gradient (inset only in Radix, so no drop shadow). */
  bevel?: true
}

/** Disabled ring: surface gray-a6, classic shadow-1, soft none. */
function disabledSelectionBorder(variant: SelectionVariant): Paint | undefined {
  if (variant === 'surface') return g('a6')
  if (variant === 'classic') return SHADOW_1_RING
  return undefined
}

/** `.rt-variant-classic[data-state='checked']`: the bevel gradient (never when disabled). */
const classicBevel = (variant: SelectionVariant): { bevel?: true } =>
  variant === 'classic' ? { bevel: true } : {}

function checkbox(s: WithVariant<SelectionVariant> & Checked & Disabled & { card?: boolean }): SelectionPaints {
  const hc = !!s.highContrast
  if (s.disabled && s.card) {
    // A CheckboxCards item's Checkbox is base-checkbox.css alone (always surface):
    // :disabled → transparent with a gray-a6 ring, no checkbox.css gray-a3 fill
    return { bg: TRANSPARENT, border: g('a6'), indicator: s.checked ? g('a8') : undefined }
  }
  if (s.disabled) {
    // checkbox.css :disabled → gray-a3 for every variant; indicator gray-a8
    return {
      bg: g('a3'),
      border: disabledSelectionBorder(s.variant),
      indicator: s.checked ? g('a8') : undefined,
    }
  }
  if (s.variant === 'soft') {
    // .rt-variant-soft → accent-a5; indicator accent-a11 (hc accent-12)
    return { bg: c('a5'), indicator: s.checked ? (hc ? c(12) : c('a11')) : undefined }
  }
  if (s.checked) {
    // checked → accent-indicator; indicator accent-contrast (hc: accent-12 / accent-1);
    // classic adds the bevel gradient
    return { bg: hc ? c(12) : c('indicator'), indicator: hc ? c(1) : c('contrast'), ...classicBevel(s.variant) }
  }
  // unchecked → color-surface; surface ring gray-a7, classic gray-a3 + shadow-1
  return {
    bg: g('surface'),
    border: s.variant === 'classic' ? layers(g('a3'), SHADOW_1_RING) : g('a7'),
  }
}

function radio(s: WithVariant<SelectionVariant> & Checked & Disabled): SelectionPaints {
  const hc = !!s.highContrast
  if (s.disabled) {
    return {
      bg: g('a3'),
      border: disabledSelectionBorder(s.variant),
      indicator: s.checked ? g('a8') : undefined,
    }
  }
  if (s.variant === 'soft') {
    // .rt-variant-soft → accent-a4 (Checkbox uses a5); dot accent-a11 (hc accent-12)
    return { bg: c('a4'), indicator: s.checked ? (hc ? c(12) : c('a11')) : undefined }
  }
  if (s.checked) {
    return { bg: hc ? c(12) : c('indicator'), indicator: hc ? c(1) : c('contrast'), ...classicBevel(s.variant) }
  }
  // unchecked → color-surface; surface ring gray-a7, classic solid gray-7 + shadow-1
  return {
    bg: g('surface'),
    border: s.variant === 'classic' ? layers(g(7), SHADOW_1_RING) : g('a7'),
  }
}

// ─── Family: tracks (Switch, Progress, Slider) — switch.css, progress.css, slider.css

export interface SwitchPaints extends SurfacePaints {
  /** The track. */
  bg: Paint
  /** Ring drawn over the track (Radix inset box-shadow). */
  ring?: Paint
  /** The thumb: its fill and its drop shadow (every variant). */
  thumb: { bg: Paint; shadow: ShadowPaint }
}

/**
 * `.rt-SwitchThumb`: a multi-layer drop shadow in every variant (`0 1px 3px
 * black-a2/a3, 0 2px 4px -1px black-a1`; [data-disabled] `0 1px 3px black-a1`),
 * approximated with one shadow.
 */
const switchThumbShadow = (disabled: boolean): ShadowPaint =>
  ({ color: BLACK, opacity: disabled ? 0.05 : 0.15, offsetY: 1, radius: 1.5, elevation: disabled ? 0 : 1 })

/** `--switch-high-contrast-checked-color-overlay`: black-a8 in light mode, none in dark. */
const SWITCH_HC_OVERLAY = byMode(blackA(8), TRANSPARENT)

/**
 * switch.css paints the track as stacked gradients (checked half / unchecked
 * half) over a background color; each state flattens its half of the stack.
 */
function switchRecipe(s: WithVariant<SelectionVariant> & Checked & Disabled & Pressed): SwitchPaints {
  // .rt-SwitchThumb → white in every variant (soft only desaturates it); disabled gray-2
  const thumb = { bg: s.disabled ? g(2) : WHITE, shadow: switchThumbShadow(!!s.disabled) }
  return { ...switchTrack(s), thumb }
}

function switchTrack(s: WithVariant<SelectionVariant> & Checked & Disabled & Pressed): Omit<SwitchPaints, 'thumb'> {
  const hc = !!s.highContrast
  const solidChecked = hc ? layers(SWITCH_HC_OVERLAY, c('track')) : c('track')
  const pressed = !!s.pressed

  switch (s.variant) {
    case 'surface':
      if (s.disabled) return { bg: g('a3'), ring: g('a3') }
      // :active::before → gray-a4 (under the opaque checked half)
      return { bg: s.checked ? solidChecked : pressed ? g('a4') : g('a3'), ring: g('a5') }

    case 'classic':
      if (s.disabled) {
        // [data-disabled]::before → gray-a5 + shadow-1 at opacity 0.5
        return { bg: fade(g('a5'), 0.5), ring: fade(SHADOW_1_RING, 0.5) }
      }
      // .rt-high-contrast::before → gray-a3 over black-a2 in both states;
      // [data-state='unchecked']:active → gray-a5
      if (!s.checked) return { bg: pressed ? g('a5') : g('a4'), ring: hc ? layers(g('a3'), blackA(2)) : SHADOW_1_RING }
      return {
        bg: solidChecked,
        ring: hc ? layers(g('a3'), blackA(2)) : layers(g('a3'), c('a4'), blackA(1)),
      }

    case 'soft':
      if (s.disabled) return { bg: g('a4') }
      // background-color: unchecked gray-a3, :active gray-a4 (either state), under the gradients
      if (!s.checked) return { bg: layers(whiteA(1), g('a3'), pressed ? g('a4') : g('a3')) }
      return {
        bg: hc
          ? layers(SWITCH_HC_OVERLAY, c('a6'), c('a6'), c('a6'), c('a3'), ...(pressed ? [g('a4')] : []))
          : layers(c('a4'), c('a4'), c('a4'), g('a2'), ...(pressed ? [g('a4')] : [])),
      }
  }
}

export interface ProgressPaints extends SurfacePaints {
  /** The track as a surface: its fill and ring. */
  bg: Paint
  /** Ring drawn over the track (Radix inset box-shadow). */
  border?: Paint
  indicator: Paint
  /**
   * Indeterminate, once grown: the indicator fades to `pulseLow`, then alternates
   * with `pulseHigh` (rt-progress-indicator-*-indeterminate-fade / -pulse).
   */
  pulseLow: Paint
  pulseHigh: Paint
  /** High contrast pulses its opacity instead (`pulseOpacity` ↔ 1). */
  pulseOpacity: number
}

function progress(s: WithVariant<SelectionVariant>): ProgressPaints {
  const hc = !!s.highContrast
  // soft: background-image accent-a5 stays over the animated background-color
  const fill = (paint: Paint) => (s.variant === 'soft' ? layers(c('a5'), paint) : paint)
  // .rt-high-contrast: opacity 0.8 ↔ 1 on accent-12; surface / classic accent-7 ↔ accent-track;
  // soft accent-5 ↔ accent-7
  const pulse = hc
    ? { pulseLow: fill(c(12)), pulseHigh: fill(c(12)), pulseOpacity: 0.8 }
    : s.variant === 'soft'
      ? { pulseLow: fill(c(5)), pulseHigh: fill(c(7)), pulseOpacity: 1 }
      : { pulseLow: c(7), pulseHigh: c('track'), pulseOpacity: 1 }
  switch (s.variant) {
    case 'surface':
      return { bg: g('a3'), border: g('a4'), indicator: hc ? c(12) : c('track'), ...pulse }
    case 'classic':
      return { bg: g('a3'), border: SHADOW_1_RING, indicator: hc ? c(12) : c('track'), ...pulse }
    case 'soft':
      // track gray-a4 + white-a1; indicator accent-8 (hc accent-12) under accent-a5
      return {
        bg: layers(whiteA(1), g('a4')),
        indicator: fill(hc ? c(12) : c(8)),
        ...pulse,
      }
  }
}

export interface SliderPaints {
  /** The track and the ring over it (inset box-shadow). */
  track: SurfacePaints & { bg: Paint }
  /** The range and the ring over it; invisible when disabled (Radix makes the range transparent). */
  range: SurfacePaints & { bg: Paint }
  /**
   * The thumb: its 1px edge (`0 0 0 1px …` in --slider-thumb-box-shadow, around the
   * disc) and, classic / soft, the rest of that shadow as one drop shadow.
   */
  thumb: SurfacePaints & { bg: Paint; border: Paint }
}

const sliderThumbShadow: ShadowPaint = { color: BLACK, opacity: 0.1, offsetY: 1, radius: 2, elevation: 1 }

/**
 * slider.css. High contrast adds a black-a8 layer over the range in light mode
 * only, in every variant. Disabled: range invisible, thumb gray-1 with a
 * gray-6 ring (soft gray-5); Radix also blends the root (mix-blend-mode), which
 * RN cannot.
 */
function slider(s: WithVariant<SelectionVariant> & Disabled): SliderPaints {
  const hc = (paint: Paint) => (s.highContrast ? layers(SWITCH_HC_OVERLAY, paint) : paint)
  const bg = s.disabled ? g(1) : WHITE
  const hidden = { bg: TRANSPARENT }
  switch (s.variant) {
    case 'surface':
      if (s.disabled) return { track: { bg: g('a3'), ring: g('a4') }, range: hidden, thumb: { bg, border: g(6) } }
      return {
        track: { bg: g('a3'), ring: g('a5') },
        range: { bg: hc(c('track')), ring: g('a5') },
        thumb: { bg, border: blackA(4) },
      }
    case 'classic':
      if (s.disabled) return { track: { bg: g('a3'), ring: fade(SHADOW_1_RING, 0.5) }, range: hidden, thumb: { bg, border: g(6) } }
      return {
        track: { bg: g('a3'), ring: SHADOW_1_RING },
        range: {
          bg: hc(c('track')),
          ring: s.highContrast ? layers(g('a3'), blackA(2)) : layers(g('a3'), c('a4'), blackA(1)),
        },
        thumb: { bg, border: blackA(3), shadow: sliderThumbShadow },
      }
    case 'soft':
      if (s.disabled) return { track: { bg: g('a4') }, range: hidden, thumb: { bg, border: g(5) } }
      return {
        track: { bg: layers(whiteA(1), g('a4')) },
        // background-image: accent-a5, then the high-contrast layer; background-color accent-6
        range: { bg: layers(c('a5'), hc(c(6))) },
        thumb: { bg, border: blackA(3), shadow: sliderThumbShadow },
      }
  }
}

// ─── Family: cards (Card, CheckboxCards, RadioCards) — base-card.css ──────────

export type CardVariant = 'surface' | 'classic' | 'ghost'
export type CardItemVariant = 'surface' | 'classic'

export interface CardPaints extends SurfacePaints {
  bg?: Paint
  /** The ring for the state (Radix box-shadow ring; :active changes it). */
  ring?: Paint
  /** Classic: the outer drop shadow, kept while pressed. */
  shadow?: ShadowPaint
}

/** `--base-card-classic-border-color`: gray-a3 in light mode, gray-a6 in dark mode. */
const CARD_CLASSIC_BORDER = byMode(g('a3'), g('a6'))

function card(s: WithVariant<CardVariant> & Pressed): CardPaints {
  const pressed = !!s.pressed
  // @media (pointer: coarse) :active → gray-a4 over the fill, in every variant
  const bg = pressed ? layers(g('a4'), g('panel')) : g('panel')
  switch (s.variant) {
    // card.css: background --color-panel; ring --base-card-surface-box-shadow (gray-a5, :active gray-a6)
    case 'surface': return { bg, ring: pressed ? g('a6') : g('a5') }
    // ring --base-card-classic-border-color (:active gray-a4 light / gray-a6 dark)
    // shadow --base-card-classic-box-shadow-outer; :active (--base-card-classic-active-*) keeps it
    case 'classic': return { bg, ring: pressed ? byMode(g('a4'), g('a6')) : CARD_CLASSIC_BORDER, shadow: classicLift(s) }
    // ghost: no fill or ring; :active fills with gray-a4
    case 'ghost': return pressed ? { bg: g('a4') } : {}
  }
}

export interface CardItemPaints extends SurfacePaints {
  bg: Paint
  /** The ring over the content; a checked radio card's is its 2px outline. */
  ring: Paint
  ringWidth?: number
  /** Label color for plain-string children: gray-12, gray-a9 when disabled. */
  text: Paint
  /** Classic: the outer drop shadow, kept when disabled. */
  shadow?: ShadowPaint
}

/**
 * `--color-surface` flattened onto the page background (`--color-background`:
 * white / dark gray-1). Card items carry a drop shadow in the classic variant,
 * and iOS draws a shadow through a translucent fill, graying it out.
 */
const OPAQUE_SURFACE = layers(g('surface'), byMode(WHITE, g(1)))

/** checkbox-cards.css / radio-cards.css: items fill with --color-surface. */
function cardItem(s: WithVariant<CardItemVariant> & Disabled): CardItemPaints {
  const ring = s.variant === 'classic' ? CARD_CLASSIC_BORDER : g('a5')
  // classic: the card's outer shadow, which :has(:disabled) / :disabled keeps
  const shadow = s.variant === 'classic' ? classicLift(s) : undefined
  if (s.disabled) {
    // :has(:disabled) → text gray-a9, gray-a2 over the background
    return { bg: layers(g('a2'), OPAQUE_SURFACE), ring, text: g('a9'), shadow }
  }
  return { bg: OPAQUE_SURFACE, ring, text: g(12), shadow }
}

/**
 * A checkbox card marks its checked state with its Indicator, not its ring.
 * `.rt-CheckboxCardsItem` `@media (pointer: coarse) :active` → gray-a4 over the
 * fill (radio-cards.css has no such rule).
 */
function checkboxCard(s: WithVariant<CardItemVariant> & Checked & Disabled & Pressed): CardItemPaints {
  const paints = cardItem(s)
  return s.pressed && !s.disabled ? { ...paints, bg: layers(g('a4'), paints.bg) } : paints
}

function radioCard(s: WithVariant<CardItemVariant> & Checked & Disabled): CardItemPaints {
  if (!s.checked) return cardItem(s)
  // [data-state='checked'] → 2px outline accent-indicator (hc accent-12, disabled gray-8)
  return { ...cardItem(s), ring: s.disabled ? g(8) : s.highContrast ? c(12) : c('indicator'), ringWidth: 2 }
}

// ─── Family: text inputs (TextField, TextArea) — text-field.css, text-area.css ─

export type TextInputVariant = 'classic' | 'surface' | 'soft'

/**
 * The input's box is a surface: its fill and its 1px border, which is also its
 * focus ring. Soft has none until focused (`--text-field-border-width: 0px`).
 */
export interface TextInputPaints extends SurfacePaints {
  bg: Paint
  border?: Paint
  text: Paint
  placeholder: Paint
}

/**
 * text-field.css / text-area.css. `softPlaceholderOpacity`: TextField 0.6,
 * TextArea 0.65. Disabled inputs keep their variant's placeholder at half
 * opacity and turn their text gray-a11.
 */
function textInput(s: WithVariant<TextInputVariant> & Disabled & Focused, softPlaceholderOpacity: number): TextInputPaints {
  // Disabled and read-only look the same (Radix `:disabled, :read-only`). Only a
  // read-only input can still take focus; its ring is then gray-8. Soft uses
  // accent-8 instead of focus-8 ("use gray outline when component color is gray").
  const disabled = !!s.disabled
  const focusBorder = disabled ? g(8) : s.variant === 'soft' ? c(8) : f(8)

  if (s.variant === 'soft') {
    const placeholder = fade(c(12), softPlaceholderOpacity * (disabled ? 0.5 : 1))
    const border = s.focused ? focusBorder : undefined
    if (disabled) return { bg: g('a3'), border, text: g('a11'), placeholder }
    return { bg: c('a3'), border, text: c(12), placeholder }
  }

  // surface ring gray-a7 (disabled gray-a6); classic ring shadow-1 (kept when disabled)
  const ring = s.variant === 'classic' ? SHADOW_1_RING : g('a7')
  if (disabled) {
    return {
      bg: layers(g('a2'), g('surface')),
      border: s.focused ? focusBorder : s.variant === 'classic' ? SHADOW_1_RING : g('a6'),
      text: g('a11'),
      placeholder: fade(g('a10'), 0.5),
    }
  }
  return {
    bg: g('surface'),
    border: s.focused ? focusBorder : ring,
    text: g(12),
    placeholder: g('a10'),
  }
}

const textField = (s: WithVariant<TextInputVariant> & Disabled & Focused) => textInput(s, 0.6)
const textArea = (s: WithVariant<TextInputVariant> & Disabled & Focused) => textInput(s, 0.65)

/**
 * .rt-TextFieldSlot: gray-a11 (soft: accent-12, the field's color); a slot with
 * its own color (`[data-accent-color]`, `own`) is accent-a11 of that color.
 */
function textFieldSlot(s: WithVariant<TextInputVariant> & { own?: boolean }): { text: Paint } {
  if (s.own) return { text: c('a11') }
  return { text: s.variant === 'soft' ? c(12) : g('a11') }
}

// ─── Family: text (Text, Heading, Link, Blockquote) — text.css, link.css… ─────

export interface TextPaints {
  /** `undefined` = the text has no color of its own: nested it inherits, standalone it is body text. */
  text?: Paint
  /** Link underline / Blockquote border. */
  decoration?: Paint
}

/**
 * Text, Heading, Blockquote: colored with `color`; without one they have no color of
 * their own (nested text inherits, standalone text is body text: see `body`).
 */
function text(s: BaseState): TextPaints {
  return { text: s.hasColor ? (s.highContrast ? c(12) : c('a11')) : undefined }
}

/** Radix body text: `--gray-12`, what text without a color of its own renders in when not nested. */
function body(_s: BaseState): { text: Paint } {
  return { text: g(12) }
}

/** Link: always colored (accent by default); underline a5, a6 in high contrast. */
function link(s: BaseState): TextPaints {
  return {
    text: s.highContrast ? c(12) : c('a11'),
    decoration: s.highContrast ? c('a6') : c('a5'),
  }
}

/**
 * DataList.Label (data-list.css): gray-a11, high contrast gray-12; with `color`
 * accent-a11, high contrast accent-12.
 */
function dataListLabel(s: BaseState): TextPaints {
  if (s.hasColor) return { text: s.highContrast ? c(12) : c('a11') }
  return { text: s.highContrast ? g(12) : g('a11') }
}

/** Blockquote: text like Text, border accent-a6. */
function blockquote(s: BaseState): TextPaints {
  return { ...text(s), decoration: c('a6') }
}

// ─── Kbd — kbd.css ────────────────────────────────────────────────────────────

export type KbdVariant = 'classic' | 'soft'

/** The key is a surface; its bottom edge and top highlight are React Native stand-ins Kbd draws itself. */
export interface KbdPaints extends SurfacePaints {
  bg: Paint
  text: Paint
  /** Classic only: the 1px edge of `--kbd-box-shadow`, around the key. */
  border?: Paint
  /** Classic only: the darker bottom edge. */
  bottomEdge?: Paint
  /** Classic only: the inset top highlight. */
  highlight?: Paint
  /** Classic only: the outer drop shadow. */
  shadow?: ShadowPaint
}

/**
 * `.rt-Kbd`: gray-12 text. Classic: gray-1 with `--kbd-box-shadow` (ring
 * gray-a5 / dark gray-a7, bottom edge gray-a7 / dark black-a11, top highlight
 * gray-a3 / dark gray-a11, drop shadow gray-12 / dark black). Soft: gray-a3.
 */
function kbd(s: WithVariant<KbdVariant>): KbdPaints {
  if (s.variant === 'soft') return { bg: g('a3'), text: g(12) }
  return {
    bg: g(1),
    text: g(12),
    border: byMode(g('a5'), g('a7')),
    bottomEdge: byMode(g('a7'), blackA(11)),
    highlight: byMode(g('a3'), g('a11')),
    shadow: {
      color: byMode(g(12), BLACK),
      opacity: s.appearance === 'dark' ? 0.95 : 0.12,
      offsetY: 1,
      radius: 1,
      elevation: 1,
    },
  }
}

// ─── Family: callouts (Callout) — callout.css ─────────────────────────────────

export type CalloutVariant = 'soft' | 'surface' | 'outline'

export interface CalloutPaints extends SurfacePaints {
  bg: Paint
  /** The inset 1px ring (surface, outline). */
  ring?: Paint
  /** Text and icons: accent-a11, high contrast accent-12, in every variant. */
  text: Paint
}

/**
 * `.rt-CalloutRoot:where(.rt-variant-*)`: soft accent-a3; surface accent-a2 with an
 * accent-a6 ring; outline no fill and an accent-a7 ring. Unlike chips, surface is a
 * tint (accent-a2, not --color-surface) and high contrast changes only the text.
 */
function callout(s: WithVariant<CalloutVariant>): CalloutPaints {
  const text = s.highContrast ? c(12) : c('a11')
  switch (s.variant) {
    case 'soft': return { bg: c('a3'), text }
    case 'surface': return { bg: c('a2'), ring: c('a6'), text }
    case 'outline': return { bg: TRANSPARENT, ring: c('a7'), text }
  }
}

// ─── Family: segmented (SegmentedControl) — segmented-control.css ─────────────

export type SegmentedVariant = 'surface' | 'classic'

/** The root is a surface, and so is its indicator. */
export interface SegmentedPaints extends SurfacePaints {
  /** Root: gray-a3 over --color-surface (disabled: over gray-3). */
  bg: Paint
  text: Paint
  /**
   * The indicator: --segmented-control-indicator-background-color (--color-background /
   * dark gray-a3), its 1px edge (surface gray-a4, classic --shadow-2's gray-a3; none when
   * disabled) and, classic, the rest of --shadow-2 as one drop shadow.
   */
  indicator: SurfacePaints & { bg: Paint }
  separator: Paint
}

/**
 * Gray-only, like Radix (no `color` prop). Disabled: text gray-a8, root over
 * gray-3, the indicator a flat gray-a3 with no ring or shadow.
 */
function segmented(s: WithVariant<SegmentedVariant> & Disabled): SegmentedPaints {
  if (s.disabled) return { bg: layers(g('a3'), g(3)), text: g('a8'), indicator: { bg: g('a3') }, separator: g('a4') }
  return {
    bg: layers(g('a3'), g('surface')),
    text: g(12),
    indicator: {
      bg: byMode(WHITE, g('a3')),
      border: s.variant === 'classic' ? g('a3') : g('a4'),
      ...(s.variant === 'classic' ? { shadow: classicLift(s) } : null),
    },
    separator: g('a4'),
  }
}

// ─── Tab list (Tabs, TabNav) — _internal/base-tab-list.css ────────────────────

export interface TabListPaints {
  /** Trigger text: gray-a11, active gray-12. */
  text: Paint
  /** The active trigger's 2px bar: --accent-indicator, high contrast accent-12. */
  indicator: Paint
  /** The list's bottom rule (inset 0 -1px 0 0). */
  rule: Paint
}

function tabList(s: BaseState & { active?: boolean }): TabListPaints {
  return {
    text: s.active ? g(12) : g('a11'),
    indicator: s.highContrast ? c(12) : c('indicator'),
    rule: g('a5'),
  }
}

// ─── Table — table.css ────────────────────────────────────────────────────────

export type TableVariant = 'surface' | 'ghost'

/** A surface table's root is a surface (fill and 1px border); a ghost table draws none. */
export interface TablePaints extends SurfacePaints {
  text: Paint
  /** Row divider: inset 0 -1px var(--gray-a5) on every cell. */
  divider: Paint
  /** surface: the root's background (--color-panel). */
  bg?: Paint
  /** surface: 1px border, color-mix(in oklab, gray-a5, gray-6). */
  border?: Paint
  /** surface: header row background. */
  headerBg?: Paint
}

function table(s: WithVariant<TableVariant>): TablePaints {
  if (s.variant === 'ghost') return { text: g(12), divider: g('a5') }
  return { text: g(12), divider: g('a5'), bg: g('panel'), border: mix(g('a5'), g(6), 0.5), headerBg: g('a2') }
}

// ─── Dialog (Dialog, AlertDialog) — _internal/base-dialog.css ─────────────────

export interface DialogPaints extends SurfacePaints {
  /** Backdrop: --color-overlay, black-a6 / dark black-a8. */
  overlay: Paint
  /** The panel: --color-panel-solid, white / dark gray-2 (Dialog ignores a translucent panel). */
  bg: Paint
  /** --shadow-6 ring: color-mix(gray-a3, gray-3 25%) / dark color-mix(gray-a6, gray-6 25%). */
  ring: Paint
  /** The rest of --shadow-6 as one drop shadow. */
  shadow: ShadowPaint
}

function dialog(s: BaseState): DialogPaints {
  return {
    overlay: byMode(blackA(6), blackA(8)),
    bg: byMode(WHITE, g(2)),
    ring: byMode(mix(g('a3'), g(3), 0.25), mix(g('a6'), g(6), 0.25)),
    shadow: { color: BLACK, opacity: s.appearance === 'dark' ? 0.5 : 0.15, offsetY: 12, radius: 30, elevation: 12 },
  }
}

// ─── Popper panel (Popover, HoverCard, menus, Select content) ────────────────

export interface PanelPaints extends SurfacePaints {
  /** --color-panel-solid: white / dark gray-2. */
  bg: Paint
  /** The 1px ring of --shadow-4 / --shadow-5: color-mix(gray-a3 / dark gray-a6). */
  ring: Paint
  /** The rest of the shadow as one drop shadow. */
  shadow: ShadowPaint
}

/**
 * `level` is the Radix shadow token: 5 (Popover, menus, Select) or 4 (HoverCard). --shadow-4 is
 * --shadow-5 with its wide layer at 8px 40px instead of 12px 60px and fainter layers
 * (black-a1 + gray-a3 for black-a3 + gray-a5; dark black-a3 + black-a5 for black-a5 + black-a7).
 */
function popperPanel(s: BaseState & { level?: 4 | 5 }): PanelPaints {
  const dark = s.appearance === 'dark'
  return {
    bg: byMode(WHITE, g(2)),
    ring: byMode(mix(g('a3'), g(3), 0.25), mix(g('a6'), g(6), 0.25)),
    shadow: s.level === 4
      ? { color: BLACK, opacity: dark ? 0.22 : 0.05, offsetY: 5, radius: 13, elevation: 5 }
      : { color: BLACK, opacity: dark ? 0.4 : 0.12, offsetY: 8, radius: 20, elevation: 8 },
  }
}

// ─── Tooltip — tooltip.css ────────────────────────────────────────────────────

export interface TooltipPaints extends SurfacePaints {
  /** gray-12 (near-black in light, near-white in dark): the scale inverts it. */
  bg: Paint
  /** gray-1. */
  text: Paint
}

function tooltip(_s: BaseState): TooltipPaints {
  return { bg: g(12), text: g(1) }
}

// ─── Family: menus (DropdownMenu, ContextMenu, Select content) — base-menu.css ──

export type MenuVariant = 'solid' | 'soft'

/** A row is a surface: its highlight is its fill. */
export interface MenuItemPaints extends SurfacePaints {
  /** Undefined = no background. */
  bg?: Paint
  /** Item text (and indicator). */
  text: Paint
  /** The shortcut: gray-a11, inherits the text color when highlighted or disabled. */
  shortcut: Paint
  /** `.rt-BaseMenuSubTriggerIcon`: gray-12, also when disabled; only the solid highlight changes it. */
  chevron: Paint
}

export interface MenuItemState extends WithVariant<MenuVariant>, Disabled {
  /** Pressed on touch (Radix `[data-highlighted]`). */
  highlighted?: boolean
  /** An open SubTrigger. */
  subOpen?: boolean
  /** The item sets its own `color` (`.rt-BaseMenuItem[data-accent-color]`); the Content's only re-points the accent. */
  own?: boolean
}

/**
 * `.rt-BaseMenuItem`: gray-12 text (accent-a11 with its own `color`), disabled
 * gray-a8 with no highlight. Highlighted: solid accent-9 / accent-contrast
 * (high contrast accent-12 / accent-1, except items with their own color);
 * soft accent-a4. An open SubTrigger: solid gray-a3, soft accent-a3.
 */
function menuItem(s: MenuItemState): MenuItemPaints {
  const rest = s.own ? c('a11') : g(12)
  const chevron = g(12)
  if (s.disabled) return { text: g('a8'), shortcut: g('a8'), chevron }
  if (s.highlighted) {
    if (s.variant === 'soft') return { bg: c('a4'), text: rest, shortcut: rest, chevron }
    const hc = s.highContrast && !s.own
    const text = hc ? c(1) : c('contrast')
    return { bg: hc ? c(12) : c(9), text, shortcut: text, chevron: text }
  }
  if (s.subOpen) return { bg: s.variant === 'soft' ? c('a3') : g('a3'), text: rest, shortcut: rest, chevron }
  return { text: rest, shortcut: g('a11'), chevron }
}

export interface MenuChromePaints {
  /** `.rt-BaseMenuLabel`. */
  label: Paint
  /** `.rt-BaseMenuSeparator`. */
  separator: Paint
}

function menuChrome(_s: BaseState): MenuChromePaints {
  return { label: g('a10'), separator: g('a6') }
}

// ─── Select trigger — select.css ──────────────────────────────────────────────

export type SelectTriggerVariant = 'classic' | 'surface' | 'soft' | 'ghost'

export interface SelectTriggerPaints extends SurfacePaints {
  bg: Paint
  /** The inset 1px ring (surface, classic). */
  ring?: Paint
  text: Paint
  /** The value text when showing the placeholder. */
  placeholder: Paint
  /** The chevron (0.9 opacity except ghost; gray-a9 when disabled). */
  icon: Paint
}

/**
 * `.rt-SelectTrigger:where(.rt-variant-*)`. Surface / classic are gray; soft /
 * ghost take the accent (`color`). Open (`[data-state=open]`, also hover on the
 * web): surface ring gray-a8, classic a gray-a3 ring over its own, soft accent-a4,
 * ghost accent-a3. Classic's gradients flatten to gray-2. `:disabled` changes the
 * trigger's color only: `[data-placeholder]` keeps the placeholder's.
 */
function selectTrigger(s: WithVariant<SelectTriggerVariant> & Disabled & { open?: boolean }): SelectTriggerPaints {
  // [data-placeholder] .rt-SelectTriggerInner: gray-a10; soft / ghost accent-12 at opacity 0.6
  const placeholder = s.variant === 'soft' || s.variant === 'ghost' ? fade(c(12), 0.6) : g('a10')
  if (s.disabled) {
    const icon = g('a9')
    switch (s.variant) {
      case 'surface': return { bg: g('a2'), ring: g('a6'), text: g('a11'), placeholder, icon }
      case 'classic': return { bg: g(2), ring: byMode(g('a4'), g('a5')), text: g('a11'), placeholder, icon }
      case 'soft': return { bg: g('a3'), text: g('a11'), placeholder, icon }
      case 'ghost': return { bg: TRANSPARENT, text: g('a11'), placeholder, icon }
    }
  }
  switch (s.variant) {
    case 'surface':
      return { bg: g('surface'), ring: s.open ? g('a8') : g('a7'), text: g(12), placeholder, icon: fade(g(12), 0.9) }
    case 'classic': {
      // the gray-2 → gray-1 gradient and its subtle inset highlights flatten to gray-2
      const ring = byMode(g('a5'), whiteA(4))
      // [data-state='open']: inset 0 0 0 1px gray-a3 over --select-trigger-classic-box-shadow
      return { bg: g(2), ring: s.open ? layers(g('a3'), ring) : ring, text: g(12), placeholder, icon: fade(g(12), 0.9) }
    }
    case 'soft':
      return { bg: s.open ? c('a4') : c('a3'), text: c(12), placeholder, icon: fade(c(12), 0.9) }
    case 'ghost':
      return { bg: s.open ? c('a3') : TRANSPARENT, text: c(12), placeholder, icon: c(12) }
  }
}

// ─── Control label (CheckboxGroup / RadioGroup item text) ─────────────────────

export interface ControlLabelPaints {
  text: Paint
}

/** `.rt-BaseCheckboxRoot ~ label` text: gray-12, gray-a8 when disabled. */
function controlLabel(s: BaseState & Disabled): ControlLabelPaints {
  return { text: s.disabled ? g('a8') : g(12) }
}

// ─── Focus ring (every focusable control but text inputs) ─────────────────────

export interface FocusRingPaints {
  ring: Paint
}

/** `:focus-visible { outline: 2px solid var(--focus-8) }` (base-button, base-checkbox, base-card…). */
function focusRing(_s: BaseState): FocusRingPaints {
  return { ring: f(8) }
}

// ─── Theme panel (ThemeControls) — theme-panel.css ────────────────────────────

/** The panel itself: gray-2 with a 1px gray-6 border. */
function themePanel(_s: BaseState): { bg: Paint; border: Paint } {
  return { bg: g(2), border: g(6) }
}

export interface ThemePanelOptionPaints extends SurfacePaints {
  ring?: Paint
  ringWidth: number
}

/**
 * An option of the panel. `card` is `.rt-ThemePanelRadioCard`: a 1px gray-7 ring,
 * checked a 2px gray-12 outline over it (outline-offset -1px). `swatch` is a color
 * dot: no ring until it is checked, then the same 2px gray-12 one.
 */
function themePanelOption(s: BaseState & Checked & { kind: 'card' | 'swatch' }): ThemePanelOptionPaints {
  if (s.checked) return { ring: g(12), ringWidth: 2 }
  return s.kind === 'card' ? { ring: g(7), ringWidth: 1 } : { ringWidth: 2 }
}

// ─── Registry ─────────────────────────────────────────────────────────────────

export const VARIANT_RECIPES = {
  button,
  badge,
  avatar,
  code,
  checkbox,
  radio,
  switch: switchRecipe,
  progress,
  slider,
  card,
  checkboxCard,
  radioCard,
  textField,
  textArea,
  textFieldSlot,
  text,
  body,
  link,
  blockquote,
  dataListLabel,
  kbd,
  callout,
  segmented,
  tabList,
  table,
  dialog,
  popperPanel,
  tooltip,
  menuItem,
  menuChrome,
  selectTrigger,
  controlLabel,
  focusRing,
  themePanel,
  themePanelOption,
} as const

export type RecipeName = keyof typeof VARIANT_RECIPES
export type RecipeState<R extends RecipeName> = Parameters<(typeof VARIANT_RECIPES)[R]>[0]
type RecipePaints<R extends RecipeName> = ReturnType<(typeof VARIANT_RECIPES)[R]>

/** A recipe's output with every paint resolved to a color string. */
export type VariantColors<R extends RecipeName> = ResolvedParts<RecipePaints<R>>

type ResolvedParts<T> = {
  [K in keyof T]-?: Resolved<Exclude<T[K], undefined>, undefined extends T[K] ? true : false>
}

type Resolved<P, Optional extends boolean> =
  P extends number ? number | undefined
  : P extends true ? true | undefined
  : P extends ShadowPaint ? (Optional extends true ? Shadow | undefined : Shadow)
  : P extends Paint ? (Optional extends true ? string | undefined : string)
  // A surface of its own (a Slider's thumb): its parts, resolved the same way
  : (Optional extends true ? ResolvedParts<P> | undefined : ResolvedParts<P>)

// ─── Resolution ───────────────────────────────────────────────────────────────

export interface PaintContext {
  rc: ResolveColorFn
  /** What the `color` scale means for this component (`color ?? 'accent'`). */
  color: ColorName
  appearance: 'light' | 'dark'
}

function scaleColor(scale: PaintScale, color: ColorName): ColorName {
  if (scale === 'gray') return 'gray'
  if (scale === 'focus' && color === 'gray') return 'accent'
  return color
}

export function resolvePaint(paint: Paint, ctx: PaintContext): string {
  if ('raw' in paint) return paint.raw
  if ('scale' in paint) return ctx.rc(scaleColor(paint.scale, ctx.color), paint.step)
  if ('layers' in paint) return compositeLayers(paint.layers.map(p => resolvePaint(p, ctx)))
  if ('fade' in paint) return fadeColor(resolvePaint(paint.fade, ctx), paint.opacity)
  if ('mix' in paint) return mixOklab(resolvePaint(paint.mix[0], ctx), resolvePaint(paint.mix[1], ctx), paint.weight)
  return resolvePaint(paint[ctx.appearance], ctx)
}

export function getVariantPaints<R extends RecipeName>(name: R, state: RecipeState<R>): RecipePaints<R> {
  const recipe = VARIANT_RECIPES[name] as (s: RecipeState<R>) => RecipePaints<R>
  return recipe(state)
}

export function resolveVariantColors<R extends RecipeName>(
  name: R,
  state: RecipeState<R>,
  ctx: PaintContext,
): VariantColors<R> {
  return resolveParts(getVariantPaints(name, state) as Parts, ctx) as VariantColors<R>
}

type Part = Paint | ShadowPaint | Parts | number | true | undefined
interface Parts { [name: string]: Part }

const isPaint = (value: object): value is Paint =>
  'scale' in value || 'raw' in value || 'layers' in value || 'fade' in value || 'mix' in value || 'light' in value

function resolveParts(paints: Parts, ctx: PaintContext): Record<string, unknown> {
  const colors: Record<string, unknown> = {}
  for (const key of Object.keys(paints)) {
    const value = paints[key]
    if (value === undefined || typeof value === 'number' || value === true) colors[key] = value
    else if (isPaint(value)) colors[key] = resolvePaint(value, ctx)
    else if ('elevation' in value) colors[key] = { ...value, color: resolvePaint((value as ShadowPaint).color, ctx) }
    else colors[key] = resolveParts(value, ctx)
  }
  return colors
}
