/**
 * Variant recipes vs Radix Themes CSS. Each case names the Radix selector it
 * mirrors; expectations are paints (tokens), so no theme is needed.
 */
import {
  getVariantPaints, resolvePaint, c, g, f, raw, layers, fade, byMode, mix, blackA, whiteA, TRANSPARENT, WHITE, SHADOW_1_RING,
} from '../utils/variantPalette'
import type { RecipeName, RecipeState } from '../utils/variantPalette'

const light = { appearance: 'light' as const }

function paints<R extends RecipeName>(name: R, state: Omit<RecipeState<R>, 'appearance'>) {
  return getVariantPaints(name, { ...light, ...state } as RecipeState<R>)
}

describe('buttons (base-button.css)', () => {
  it.each([
    ['.rt-variant-solid', { variant: 'solid' }, { bg: c(9), text: c('contrast') }],
    ['.rt-variant-solid:active ≈ hover step 10', { variant: 'solid', pressed: true }, { bg: c(10) }],
    ['.rt-variant-solid.rt-high-contrast:active → opacity (no darker step)', { variant: 'solid', highContrast: true, pressed: true }, { bg: c(12), opacity: 0.88 }],
    ['.rt-variant-solid.rt-high-contrast', { variant: 'solid', highContrast: true }, { bg: c(12), text: g(1) }],
    ['.rt-variant-classic:active stays accent-9', { variant: 'classic', pressed: true }, { bg: c(9) }],
    ['.rt-variant-soft', { variant: 'soft' }, { bg: c('a3'), text: c('a11') }],
    ['.rt-variant-soft:active', { variant: 'soft', pressed: true }, { bg: c('a5') }],
    ['.rt-variant-surface', { variant: 'surface' }, { bg: c('surface'), border: c('a7') }],
    ['.rt-variant-outline', { variant: 'outline' }, { bg: TRANSPARENT, border: c('a8') }],
    ['.rt-variant-outline.rt-high-contrast', { variant: 'outline', highContrast: true }, { border: g('a11'), text: c(12) }],
    ['.rt-variant-ghost', { variant: 'ghost' }, { bg: TRANSPARENT }],
    ['.rt-variant-ghost:active', { variant: 'ghost', pressed: true }, { bg: c('a4') }],
    ['[data-disabled] ignores the press', { variant: 'ghost', disabled: true, pressed: true }, { bg: TRANSPARENT }],
    ['[data-disabled] solid', { variant: 'solid', disabled: true }, { bg: g('a3'), text: g('a8') }],
    // --base-button-classic-disabled-box-shadow: gray-a4 ring (light); gray-a5 over gray-a2 rings (dark)
    ['.rt-variant-classic[data-disabled]', { variant: 'classic', disabled: true },
      { bg: g(2), text: g('a8'), border: byMode(g('a4'), layers(g('a5'), g('a2'))) }],
  ] as const)('%s', (_selector, state, expected) => {
    expect(paints('button', state)).toMatchObject(expected)
  })
})

describe('chips (badge.css, avatar.css, code.css)', () => {
  it.each([
    ['badge .rt-variant-solid.rt-high-contrast', 'badge', { variant: 'solid', highContrast: true }, { bg: c(12), text: c(1) }],
    ['badge .rt-variant-surface', 'badge', { variant: 'surface' }, { bg: c('surface'), border: c('a6'), text: c('a11') }],
    ['badge .rt-variant-outline', 'badge', { variant: 'outline' }, { border: c('a8') }],
    ['badge .rt-variant-outline.rt-high-contrast', 'badge', { variant: 'outline', highContrast: true }, { border: g('a11'), text: c(12) }],
    ['avatar .rt-variant-soft', 'avatar', { variant: 'soft' }, { bg: c('a3'), text: c('a11') }],
    ['badge .rt-variant-solid', 'badge', { variant: 'solid' }, { bg: c(9), text: c('contrast') }],
    ['code .rt-variant-solid', 'code', { variant: 'solid' }, { bg: c('a9'), text: c('contrast') }],
    ['code .rt-variant-solid.rt-high-contrast', 'code', { variant: 'solid', highContrast: true }, { bg: c(12), text: c(1) }],
    ['code .rt-variant-outline.rt-high-contrast', 'code', { variant: 'outline', highContrast: true }, { border: g('a11') }],
    ['code .rt-variant-ghost[data-accent-color]', 'code', { variant: 'ghost', hasColor: true }, { text: c('a11') }],
  ] as const)('%s', (_selector, name, state, expected) => {
    expect(paints(name, state)).toMatchObject(expected)
  })

  it('code ghost without color inherits the text color', () => {
    expect(paints('code', { variant: 'ghost' }).text).toBeUndefined()
  })
})

describe('selection controls (base-checkbox.css, base-radio.css)', () => {
  it.each([
    ['checkbox surface unchecked', 'checkbox', { variant: 'surface' }, { bg: g('surface'), border: g('a7') }],
    ['checkbox classic unchecked: gray-a3 + shadow-1', 'checkbox', { variant: 'classic' }, { bg: g('surface'), border: layers(g('a3'), SHADOW_1_RING) }],
    ['checkbox checked → accent-indicator', 'checkbox', { variant: 'surface', checked: true }, { bg: c('indicator'), indicator: c('contrast') }],
    ['checkbox checked high contrast', 'checkbox', { variant: 'classic', checked: true, highContrast: true }, { bg: c(12), indicator: c(1) }],
    ['checkbox soft → accent-a5', 'checkbox', { variant: 'soft', checked: true }, { bg: c('a5'), indicator: c('a11') }],
    ['checkbox surface :disabled', 'checkbox', { variant: 'surface', disabled: true, checked: true }, { bg: g('a3'), border: g('a6'), indicator: g('a8') }],
    ['checkbox classic :disabled → shadow-1', 'checkbox', { variant: 'classic', disabled: true }, { bg: g('a3'), border: SHADOW_1_RING }],
    // base-checkbox.css alone (no checkbox.css gray-a3 fill): the Checkbox of a CheckboxCards item
    ['card checkbox :disabled → transparent + gray-a6 ring', 'checkbox', { variant: 'surface', disabled: true, checked: true, card: true },
      { bg: TRANSPARENT, border: g('a6'), indicator: g('a8') }],
    ['card checkbox enabled is a surface checkbox', 'checkbox', { variant: 'surface', card: true }, { bg: g('surface'), border: g('a7') }],
    ['radio classic unchecked: gray-7 + shadow-1', 'radio', { variant: 'classic' }, { border: layers(g(7), SHADOW_1_RING) }],
    ['radio soft → accent-a4', 'radio', { variant: 'soft', checked: true }, { bg: c('a4'), indicator: c('a11') }],
    ['radio classic :disabled → shadow-1', 'radio', { variant: 'classic', disabled: true }, { bg: g('a3'), border: SHADOW_1_RING }],
  ] as const)('%s', (_selector, name, state, expected) => {
    expect(paints(name, state)).toMatchObject(expected)
  })

  it('soft disabled has no ring', () => {
    expect(paints('checkbox', { variant: 'soft', disabled: true }).border).toBeUndefined()
    expect(paints('radio', { variant: 'soft', disabled: true }).border).toBeUndefined()
  })
})

describe('tracks (switch.css, progress.css)', () => {
  it.each([
    ['switch surface unchecked', 'switch', { variant: 'surface' }, { bg: g('a3'), ring: g('a5'), thumb: { bg: WHITE } }],
    ['switch surface checked → accent-track', 'switch', { variant: 'surface', checked: true }, { bg: c('track'), ring: g('a5') }],
    ['switch high contrast → black-a8 overlay (light only)', 'switch', { variant: 'surface', checked: true, highContrast: true },
      { bg: layers(byMode(blackA(8), TRANSPARENT), c('track')) }],
    ['switch surface [data-disabled]', 'switch', { variant: 'surface', disabled: true }, { bg: g('a3'), ring: g('a3'), thumb: { bg: g(2) } }],
    ['switch classic unchecked → gray-a4 + shadow-1', 'switch', { variant: 'classic' }, { bg: g('a4'), ring: SHADOW_1_RING }],
    ['switch classic [data-disabled] at 0.5', 'switch', { variant: 'classic', disabled: true },
      { bg: fade(g('a5'), 0.5), ring: fade(SHADOW_1_RING, 0.5) }],
    ['switch soft thumb stays white', 'switch', { variant: 'soft', checked: true },
      { bg: layers(c('a4'), c('a4'), c('a4'), g('a2')), thumb: { bg: WHITE } }],
    ['switch soft unchecked', 'switch', { variant: 'soft' }, { bg: layers(whiteA(1), g('a3'), g('a3')) }],
    ['switch surface :active → gray-a4', 'switch', { variant: 'surface', pressed: true }, { bg: g('a4'), ring: g('a5') }],
    ['switch surface checked :active keeps accent-track', 'switch', { variant: 'surface', checked: true, pressed: true }, { bg: c('track') }],
    ['switch classic unchecked :active → gray-a5', 'switch', { variant: 'classic', pressed: true }, { bg: g('a5'), ring: SHADOW_1_RING }],
    ['switch soft :active → gray-a4 under the gradients', 'switch', { variant: 'soft', pressed: true }, { bg: layers(whiteA(1), g('a3'), g('a4')) }],
    ['switch soft checked :active', 'switch', { variant: 'soft', checked: true, pressed: true },
      { bg: layers(c('a4'), c('a4'), c('a4'), g('a2'), g('a4')) }],
    // .rt-variant-classic.rt-high-contrast::before: gray-a3 + black-a2, whatever the state
    ['switch classic high contrast unchecked ring', 'switch', { variant: 'classic', highContrast: true }, { bg: g('a4'), ring: layers(g('a3'), blackA(2)) }],
    ['switch classic high contrast checked ring', 'switch', { variant: 'classic', highContrast: true, checked: true }, { ring: layers(g('a3'), blackA(2)) }],
    ['switch classic high contrast [data-disabled] keeps shadow-1', 'switch', { variant: 'classic', highContrast: true, disabled: true },
      { ring: fade(SHADOW_1_RING, 0.5) }],
    // rt-progress-indicator-*-indeterminate-fade / -pulse
    ['progress surface pulse: accent-7 ↔ accent-track', 'progress', { variant: 'surface' }, { pulseLow: c(7), pulseHigh: c('track'), pulseOpacity: 1 }],
    ['progress classic pulse', 'progress', { variant: 'classic' }, { pulseLow: c(7), pulseHigh: c('track'), pulseOpacity: 1 }],
    ['progress soft pulse: accent-5 ↔ accent-7 under accent-a5', 'progress', { variant: 'soft' },
      { pulseLow: layers(c('a5'), c(5)), pulseHigh: layers(c('a5'), c(7)), pulseOpacity: 1 }],
    ['progress high contrast pulse: opacity 0.8 ↔ 1', 'progress', { variant: 'surface', highContrast: true },
      { pulseLow: c(12), pulseHigh: c(12), pulseOpacity: 0.8 }],
    ['progress soft high contrast pulse', 'progress', { variant: 'soft', highContrast: true },
      { indicator: layers(c('a5'), c(12)), pulseLow: layers(c('a5'), c(12)), pulseOpacity: 0.8 }],
    ['progress surface', 'progress', { variant: 'surface' }, { bg: g('a3'), border: g('a4'), indicator: c('track') }],
    ['progress classic → shadow-1', 'progress', { variant: 'classic' }, { border: SHADOW_1_RING }],
    ['progress soft', 'progress', { variant: 'soft' }, { bg: layers(whiteA(1), g('a4')), indicator: layers(c('a5'), c(8)) }],
    ['progress high contrast', 'progress', { variant: 'surface', highContrast: true }, { indicator: c(12) }],
  ] as const)('%s', (_selector, name, state, expected) => {
    expect(paints(name, state)).toMatchObject(expected)
  })
})

describe('cards (base-card.css, card.css, checkbox-cards.css, radio-cards.css)', () => {
  const classicBorder = byMode(g('a3'), g('a6'))
  const surface = layers(g('surface'), byMode(WHITE, g(1)))
  it.each([
    ['card surface → color-panel + gray-a5', 'card', { variant: 'surface' }, { bg: g('panel'), ring: g('a5') }],
    // @media (pointer: coarse) :active::before → gray-a4 over the fill
    ['card surface :active → gray-a6 ring, gray-a4 over the panel', 'card', { variant: 'surface', pressed: true }, { bg: layers(g('a4'), g('panel')), ring: g('a6') }],
    ['card classic :active → gray-a4 over the panel', 'card', { variant: 'classic', pressed: true }, { bg: layers(g('a4'), g('panel')) }],
    ['checkbox card :active → gray-a4 over the surface', 'checkboxCard', { variant: 'surface', pressed: true }, { bg: layers(g('a4'), surface), ring: g('a5') }],
    ['checkbox card classic :active', 'checkboxCard', { variant: 'classic', pressed: true }, { bg: layers(g('a4'), surface) }],
    ['checkbox card :disabled ignores the press', 'checkboxCard', { variant: 'surface', disabled: true, pressed: true }, { bg: layers(g('a2'), surface) }],
    ['card classic → color-panel + classic border', 'card', { variant: 'classic' }, { bg: g('panel'), ring: classicBorder }],
    ['card classic :active', 'card', { variant: 'classic', pressed: true }, { ring: byMode(g('a4'), g('a6')) }],
    ['card ghost :active', 'card', { variant: 'ghost', pressed: true }, { bg: g('a4') }],
    ['checkbox card surface → color-surface', 'checkboxCard', { variant: 'surface' }, { bg: surface, ring: g('a5'), text: g(12) }],
    ['checkbox card classic', 'checkboxCard', { variant: 'classic' }, { bg: surface, ring: classicBorder }],
    ['checkbox card checked keeps its 1px ring', 'checkboxCard', { variant: 'surface', checked: true }, { ring: g('a5') }],
    ['radio card unchecked → 1px ring', 'radioCard', { variant: 'surface' }, { ring: g('a5') }],
    ['card item :disabled', 'checkboxCard', { variant: 'surface', disabled: true }, { bg: layers(g('a2'), surface), text: g('a9') }],
    ['radio card checked → accent-indicator outline', 'radioCard', { variant: 'surface', checked: true }, { ring: c('indicator'), ringWidth: 2 }],
    ['radio card checked high contrast', 'radioCard', { variant: 'surface', checked: true, highContrast: true }, { ring: c(12), ringWidth: 2 }],
    ['radio card checked :disabled → gray-8', 'radioCard', { variant: 'classic', checked: true, disabled: true }, { ring: g(8), ringWidth: 2 }],
  ] as const)('%s', (_selector, name, state, expected) => {
    expect(paints(name, state)).toMatchObject(expected)
  })
  it('only a checked radio card thickens its ring', () => {
    expect(paints('checkboxCard', { variant: 'surface', checked: true })).not.toHaveProperty('ringWidth')
    expect(paints('radioCard', { variant: 'surface' })).not.toHaveProperty('ringWidth')
  })
  it('card ghost at rest has no fill or ring', () => {
    expect(paints('card', { variant: 'ghost' })).toEqual({})
  })
})

describe('text inputs (text-field.css, text-area.css)', () => {
  it.each([
    ['text field surface', 'textField', { variant: 'surface' }, { bg: g('surface'), border: g('a7'), text: g(12), placeholder: g('a10') }],
    ['text field classic → shadow-1', 'textField', { variant: 'classic' }, { border: SHADOW_1_RING }],
    ['classic :focus-within → focus-8 ring', 'textField', { variant: 'classic', focused: true }, { border: f(8) }],
    ['surface :focus-within → focus-8 ring', 'textArea', { variant: 'surface', focused: true }, { border: f(8) }],
    ['.rt-variant-soft :focus-within → accent-8 ring (gray stays gray)', 'textField', { variant: 'soft', focused: true }, { border: c(8) }],
    ['.rt-TextFieldSlot → gray-a11', 'textFieldSlot', { variant: 'surface' }, { text: g('a11') }],
    ['.rt-variant-soft .rt-TextFieldSlot → accent-12', 'textFieldSlot', { variant: 'soft' }, { text: c(12) }],
    ['.rt-TextFieldSlot[data-accent-color] → accent-a11', 'textFieldSlot', { variant: 'soft', own: true }, { text: c('a11') }],
    ['text field soft placeholder 0.6', 'textField', { variant: 'soft' }, { bg: c('a3'), text: c(12), placeholder: fade(c(12), 0.6) }],
    ['text area soft placeholder 0.65', 'textArea', { variant: 'soft' }, { placeholder: fade(c(12), 0.65) }],
    // --text-field-border-width / --text-area-border-width: 0px
    ['soft has no border', 'textField', { variant: 'soft' }, { border: undefined }],
    ['soft :disabled has no border', 'textArea', { variant: 'soft', disabled: true }, { border: undefined }],
    ['surface :disabled', 'textField', { variant: 'surface', disabled: true },
      { bg: layers(g('a2'), g('surface')), border: g('a6'), text: g('a11'), placeholder: fade(g('a10'), 0.5) }],
    ['classic :disabled keeps shadow-1', 'textField', { variant: 'classic', disabled: true }, { border: SHADOW_1_RING }],
    [':read-only:focus → gray-8 ring', 'textField', { variant: 'surface', disabled: true, focused: true }, { border: g(8) }],
    ['soft :read-only:focus → gray-8 ring', 'textArea', { variant: 'soft', disabled: true, focused: true }, { border: g(8) }],
    ['soft :disabled keeps the accent placeholder', 'textField', { variant: 'soft', disabled: true },
      { bg: g('a3'), text: g('a11'), placeholder: fade(c(12), 0.3) }],
  ] as const)('%s', (_selector, name, state, expected) => {
    expect(paints(name, state)).toMatchObject(expected)
  })
})

describe('text (text.css, heading.css, link.css, blockquote.css)', () => {
  it('no color → none of its own (inherits / body text); [data-accent-color] → accent-a11; high contrast → accent-12', () => {
    expect(paints('text', {}).text).toBeUndefined()
    expect(paints('body', {}).text).toEqual(g(12))
    expect(paints('text', { hasColor: true }).text).toEqual(c('a11'))
    expect(paints('text', { hasColor: true, highContrast: true }).text).toEqual(c(12))
  })

  it('links are always colored; underline accent-a5, high contrast accent-a6', () => {
    expect(paints('link', {})).toEqual({ text: c('a11'), decoration: c('a5') })
    expect(paints('link', { highContrast: true })).toEqual({ text: c(12), decoration: c('a6') })
  })

  it('blockquote border is accent-a6', () => {
    expect(paints('blockquote', {}).decoration).toEqual(c('a6'))
  })
})

describe('kbd (kbd.css)', () => {
  it('.rt-variant-soft → gray-a3, gray-12 text, no bevel', () => {
    expect(paints('kbd', { variant: 'soft' })).toEqual({ bg: g('a3'), text: g(12) })
  })

  it('.rt-variant-classic → gray-1 with the per-mode --kbd-box-shadow colors', () => {
    // the drop shadow is checked under 'shadows and bevel'
    expect(paints('kbd', { variant: 'classic' })).toMatchObject({
      bg: g(1),
      text: g(12),
      border: byMode(g('a5'), g('a7')),
      bottomEdge: byMode(g('a7'), blackA(11)),
      highlight: byMode(g('a3'), g('a11')),
    })
  })
})

describe('control label (checkbox-group.css, radio-group.css)', () => {
  it('gray-12, gray-a8 when disabled', () => {
    expect(paints('controlLabel', {})).toEqual({ text: g(12) })
    expect(paints('controlLabel', { disabled: true })).toEqual({ text: g('a8') })
  })
})

describe('focus ring (color.css --focus-*)', () => {
  it(':focus-visible → outline focus-8', () => {
    expect(paints('focusRing', {})).toEqual({ ring: f(8) })
  })

  const rc = (color: string, step: unknown) => `${color}-${String(step)}`
  const resolve = (paint: Parameters<typeof resolvePaint>[0], color: Parameters<typeof resolvePaint>[1]['color']) =>
    resolvePaint(paint, { rc: rc as Parameters<typeof resolvePaint>[1]['rc'], color, appearance: 'light' })

  it.each([
    ['.radix-themes → accent', 'accent', 'accent-8'],
    ["[data-accent-color]:not([data-accent-color='gray']) → own color", 'crimson', 'crimson-8'],
    ["[data-accent-color='gray'] → inherited accent", 'gray', 'accent-8'],
  ] as const)('%s', (_selector, color, expected) => {
    expect(resolve(f(8), color)).toBe(expected)
  })

  it('accent-* paints still follow a gray color', () => {
    expect(resolve(c(8), 'gray')).toBe('gray-8')
  })
})

describe('shadows and bevel (classic look)', () => {
  // The drop shadow that stands in for the raised classic look (Radix draws Button's with insets).
  const lift = (opacity: number) => ({ color: raw('#000000'), opacity, offsetY: 1, radius: 2, elevation: 2 })
  const dark = { appearance: 'dark' as const }

  it.each([
    // .rt-variant-classic: bevel gradient (background-image + ::after) at rest and while pressed
    ['button classic at rest → lift + bevel', 'button', { variant: 'classic' }, { shadow: lift(0.15), bevel: true }],
    ['button classic :active → bevel, no lift', 'button', { variant: 'classic', pressed: true }, { shadow: undefined, bevel: true }],
    // [data-disabled] (loading sets it too): background-image none
    ['button classic [data-disabled] / loading → flat', 'button', { variant: 'classic', disabled: true }, { shadow: undefined, bevel: undefined }],
    ['button solid → flat', 'button', { variant: 'solid' }, { shadow: undefined, bevel: undefined }],
    // --base-card-classic-box-shadow-outer; :active keeps it (--base-card-classic-active-*)
    ['card classic → lift', 'card', { variant: 'classic' }, { shadow: lift(0.15) }],
    ['card classic :active → keeps the lift', 'card', { variant: 'classic', pressed: true }, { shadow: lift(0.15) }],
    ['card surface → no shadow', 'card', { variant: 'surface' }, { shadow: undefined }],
    // checkbox-cards / radio-cards classic: outer shadow kept on :disabled
    ['checkbox card classic → lift', 'checkboxCard', { variant: 'classic' }, { shadow: lift(0.15) }],
    ['checkbox card classic :disabled → keeps the lift', 'checkboxCard', { variant: 'classic', disabled: true }, { shadow: lift(0.15) }],
    ['radio card classic :disabled → keeps the lift', 'radioCard', { variant: 'classic', disabled: true }, { shadow: lift(0.15) }],
    ['checkbox card surface → no shadow', 'checkboxCard', { variant: 'surface' }, { shadow: undefined }],
    // checkbox / radio classic [data-state=checked]: bevel gradient, inset only (no drop shadow)
    ['checkbox classic checked → bevel', 'checkbox', { variant: 'classic', checked: true }, { bevel: true, shadow: undefined }],
    ['checkbox classic unchecked → none', 'checkbox', { variant: 'classic' }, { bevel: undefined }],
    ['checkbox classic checked :disabled → none', 'checkbox', { variant: 'classic', checked: true, disabled: true }, { bevel: undefined }],
    ['checkbox surface checked → none', 'checkbox', { variant: 'surface', checked: true }, { bevel: undefined }],
    ['radio classic checked → bevel', 'radio', { variant: 'classic', checked: true }, { bevel: true }],
    ['radio classic checked :disabled → none', 'radio', { variant: 'classic', checked: true, disabled: true }, { bevel: undefined }],
  ] as const)('%s', (_selector, name, state, expected) => {
    const actual = new Map(Object.entries(paints(name, state)))
    expect(Object.fromEntries(Object.keys(expected).map(key => [key, actual.get(key)]))).toEqual(expected)
  })

  it('the classic lift is darker in dark mode', () => {
    expect(getVariantPaints('button', { ...dark, variant: 'classic' }).shadow).toEqual(lift(0.3))
    expect(getVariantPaints('card', { ...dark, variant: 'classic' }).shadow).toEqual(lift(0.3))
  })

  // .rt-SwitchThumb: a drop shadow in every variant; [data-disabled] 0 1px 3px black-a1
  it.each(['classic', 'surface', 'soft'] as const)('switch %s thumb shadow, lighter when disabled', variant => {
    const thumb = { color: raw('#000000'), offsetY: 1, radius: 1.5 }
    expect(paints('switch', { variant }).thumb.shadow).toEqual({ ...thumb, opacity: 0.15, elevation: 1 })
    expect(paints('switch', { variant, disabled: true }).thumb.shadow).toEqual({ ...thumb, opacity: 0.05, elevation: 0 })
  })

  // --kbd-box-shadow outer drop shadow: 0 0.08em 0.17em gray-a7 (dark black-a12)
  it('kbd classic drop shadow; soft has none', () => {
    const shadow = { color: byMode(g(12), raw('#000000')), offsetY: 1, radius: 1, elevation: 1 }
    expect(paints('kbd', { variant: 'classic' }).shadow).toEqual({ ...shadow, opacity: 0.12 })
    expect(getVariantPaints('kbd', { ...dark, variant: 'classic' }).shadow).toEqual({ ...shadow, opacity: 0.95 })
    expect(paints('kbd', { variant: 'soft' }).shadow).toBeUndefined()
  })
})

describe('callouts (callout.css)', () => {
  it.each([
    ['.rt-variant-soft', { variant: 'soft' }, { bg: c('a3'), text: c('a11') }],
    ['.rt-variant-surface', { variant: 'surface' }, { bg: c('a2'), ring: c('a6'), text: c('a11') }],
    ['.rt-variant-outline', { variant: 'outline' }, { bg: TRANSPARENT, ring: c('a7'), text: c('a11') }],
    ['.rt-high-contrast (text only)', { variant: 'surface', highContrast: true }, { bg: c('a2'), ring: c('a6'), text: c(12) }],
  ] as const)('%s', (_selector, state, expected) => {
    expect(paints('callout', state)).toMatchObject(expected)
  })
  it('soft has no ring', () => {
    expect(paints('callout', { variant: 'soft' })).not.toHaveProperty('ring')
  })
})

describe('DataList label (data-list.css)', () => {
  it.each([
    ['.rt-DataListLabel', {}, { text: g('a11') }],
    ['.rt-DataListLabel.rt-high-contrast', { highContrast: true }, { text: g(12) }],
    ['.rt-DataListLabel[data-accent-color]', { hasColor: true }, { text: c('a11') }],
    ['.rt-DataListLabel[data-accent-color].rt-high-contrast', { hasColor: true, highContrast: true }, { text: c(12) }],
  ] as const)('%s', (_selector, state, expected) => {
    expect(paints('dataListLabel', state)).toMatchObject(expected)
  })
})

describe('segmented (segmented-control.css)', () => {
  it.each([
    ['.rt-SegmentedControlRoot', { variant: 'surface' }, { bg: layers(g('a3'), g('surface')), text: g(12), indicator: { bg: byMode(WHITE, g('a3')), border: g('a4') }, separator: g('a4') }],
    ['.rt-variant-classic indicator --shadow-2', { variant: 'classic' }, { indicator: { border: g('a3') } }],
    ['[data-disabled]', { variant: 'surface', disabled: true }, { bg: layers(g('a3'), g(3)), text: g('a8'), indicator: { bg: g('a3') } }],
  ] as const)('%s', (_selector, state, expected) => {
    expect(paints('segmented', state)).toMatchObject(expected)
  })
  it('classic adds a drop shadow; disabled drops ring and shadow', () => {
    expect(paints('segmented', { variant: 'classic' }).indicator.shadow).toBeDefined()
    expect(paints('segmented', { variant: 'surface' }).indicator.shadow).toBeUndefined()
    expect(paints('segmented', { variant: 'classic', disabled: true }).indicator).toEqual({ bg: g('a3') })
  })
})

describe('tab list (base-tab-list.css)', () => {
  it.each([
    ['.rt-BaseTabListTrigger', {}, { text: g('a11'), indicator: c('indicator'), rule: g('a5') }],
    ["[data-state='active']", { active: true }, { text: g(12) }],
    ['.rt-high-contrast ::before', { highContrast: true }, { indicator: c(12) }],
  ] as const)('%s', (_selector, state, expected) => {
    expect(paints('tabList', state)).toMatchObject(expected)
  })
})

describe('theme panel (theme-panel.css)', () => {
  it('the panel is gray-2 with a gray-6 border', () => {
    expect(paints('themePanel', {})).toEqual({ bg: g(2), border: g(6) })
  })
  it.each([
    ['.rt-ThemePanelRadioCard', { kind: 'card' }, { ring: g(7), ringWidth: 1 }],
    ['.rt-ThemePanelRadioCard checked: a 2px gray-12 outline', { kind: 'card', checked: true }, { ring: g(12), ringWidth: 2 }],
    ['a swatch has no ring', { kind: 'swatch' }, { ringWidth: 2 }],
    ['a checked swatch', { kind: 'swatch', checked: true }, { ring: g(12), ringWidth: 2 }],
  ] as const)('%s', (_selector, state, expected) => {
    expect(paints('themePanelOption', state)).toEqual(expected)
  })
})

describe('slider (slider.css)', () => {
  it.each([
    ['.rt-variant-surface', { variant: 'surface' }, { track: { bg: g('a3'), ring: g('a5') }, range: { bg: c('track'), ring: g('a5') }, thumb: { bg: WHITE, border: blackA(4) } }],
    ['.rt-variant-classic', { variant: 'classic' }, { track: { bg: g('a3'), ring: SHADOW_1_RING }, range: { bg: c('track') }, thumb: { border: blackA(3) } }],
    ['.rt-variant-soft', { variant: 'soft' }, { track: { bg: layers(whiteA(1), g('a4')) }, range: { bg: layers(c('a5'), c(6)) } }],
    ['.rt-high-contrast range (light only black-a8)', { variant: 'surface', highContrast: true }, { range: { bg: layers(byMode(blackA(8), TRANSPARENT), c('track')) } }],
    // background-image: accent-a5, then the high-contrast layer, over background-color accent-6
    ['.rt-variant-soft.rt-high-contrast range: accent-a5 on top', { variant: 'soft', highContrast: true },
      { range: { bg: layers(c('a5'), layers(byMode(blackA(8), TRANSPARENT), c(6))) } }],
    ['[data-disabled] surface', { variant: 'surface', disabled: true }, { range: { bg: TRANSPARENT }, thumb: { bg: g(1), border: g(6) }, track: { ring: g('a4') } }],
    ['[data-disabled] soft', { variant: 'soft', disabled: true }, { range: { bg: TRANSPARENT }, thumb: { border: g(5) } }],
  ] as const)('%s', (_selector, state, expected) => {
    expect(paints('slider', state)).toMatchObject(expected)
  })
})

describe('table (table.css)', () => {
  it.each([
    ['.rt-variant-ghost', { variant: 'ghost' }, { text: g(12), divider: g('a5') }],
    ['.rt-variant-surface', { variant: 'surface' }, { bg: g('panel'), border: mix(g('a5'), g(6)), headerBg: g('a2') }],
  ] as const)('%s', (_selector, state, expected) => {
    expect(paints('table', state)).toMatchObject(expected)
  })
  it('ghost has no border or background', () => {
    expect(paints('table', { variant: 'ghost' })).not.toHaveProperty('bg')
  })
})

describe('dialog (base-dialog.css)', () => {
  it('backdrop --color-overlay, solid panel, --shadow-6 ring', () => {
    expect(paints('dialog', {})).toMatchObject({
      overlay: byMode(blackA(6), blackA(8)),
      bg: byMode(WHITE, g(2)),
      ring: byMode(mix(g('a3'), g(3), 0.25), mix(g('a6'), g(6), 0.25)),
    })
  })
})

describe('popper panel (popover.css, hover-card.css, shadow.css)', () => {
  it.each([
    ['--shadow-5 (Popover, menus, Select)', 'light', undefined, { opacity: 0.12, offsetY: 8, radius: 20 }],
    ['--shadow-4 (HoverCard)', 'light', 4, { opacity: 0.05, offsetY: 5, radius: 13 }],
    ['dark --shadow-5', 'dark', undefined, { opacity: 0.4, offsetY: 8, radius: 20 }],
    ['dark --shadow-4', 'dark', 4, { opacity: 0.22, offsetY: 5, radius: 13 }],
  ] as const)('%s', (_token, appearance, level, shadow) => {
    expect(getVariantPaints('popperPanel', { appearance, level })).toMatchObject({ bg: byMode(WHITE, g(2)), shadow })
  })
})

describe('tooltip (tooltip.css)', () => {
  it('gray-12 background, gray-1 text (inverted by the scale in dark mode)', () => {
    expect(paints('tooltip', {})).toEqual({ bg: g(12), text: g(1) })
  })
})

describe('menus (base-menu.css)', () => {
  it.each([
    ['.rt-BaseMenuItem', { variant: 'solid' }, { text: g(12), shortcut: g('a11') }],
    ['solid [data-highlighted]', { variant: 'solid', highlighted: true }, { bg: c(9), text: c('contrast') }],
    ['solid .rt-high-contrast [data-highlighted]', { variant: 'solid', highlighted: true, highContrast: true }, { bg: c(12), text: c(1) }],
    ['high contrast keeps accent-9 on an item with its own color', { variant: 'solid', highlighted: true, highContrast: true, own: true }, { bg: c(9), text: c('contrast') }],
    ['soft [data-highlighted]', { variant: 'soft', highlighted: true }, { bg: c('a4'), text: g(12) }],
    ['.rt-BaseMenuItem[data-accent-color] (its own color)', { variant: 'solid', own: true }, { text: c('a11') }],
    // hasColor is the Content's color too: it only re-points the accent
    ['a Content color leaves the text gray-12', { variant: 'solid', hasColor: true }, { text: g(12) }],
    ['a Content color keeps the high-contrast highlight', { variant: 'solid', highlighted: true, highContrast: true, hasColor: true }, { bg: c(12), text: c(1) }],
    ['[data-disabled]', { variant: 'solid', disabled: true, highlighted: true }, { text: g('a8') }],
    ['.rt-BaseMenuSubTriggerIcon', { variant: 'solid' }, { chevron: g(12) }],
    ['.rt-BaseMenuSubTriggerIcon [data-disabled]', { variant: 'solid', disabled: true }, { chevron: g(12) }],
    ['.rt-BaseMenuSubTriggerIcon soft [data-highlighted]', { variant: 'soft', highlighted: true }, { chevron: g(12) }],
    ['.rt-BaseMenuSubTriggerIcon solid [data-highlighted]', { variant: 'solid', highlighted: true }, { chevron: c('contrast') }],
    ['.rt-BaseMenuSubTriggerIcon solid .rt-high-contrast [data-highlighted]', { variant: 'solid', highlighted: true, highContrast: true }, { chevron: c(1) }],
    ['solid SubTrigger [data-state=open]', { variant: 'solid', subOpen: true }, { bg: g('a3') }],
    ['soft SubTrigger [data-state=open]', { variant: 'soft', subOpen: true }, { bg: c('a3') }],
  ] as const)('%s', (_selector, state, expected) => {
    expect(paints('menuItem', state)).toMatchObject(expected)
  })
  it('disabled items never highlight', () => {
    expect(paints('menuItem', { variant: 'solid', disabled: true, highlighted: true })).not.toHaveProperty('bg')
  })
  it('label gray-a10, separator gray-a6', () => {
    expect(paints('menuChrome', {})).toEqual({ label: g('a10'), separator: g('a6') })
  })
})

describe('select trigger (select.css)', () => {
  it.each([
    ['.rt-variant-surface', { variant: 'surface' }, { bg: g('surface'), ring: g('a7'), text: g(12), placeholder: g('a10') }],
    ["surface [data-state='open']", { variant: 'surface', open: true }, { ring: g('a8') }],
    ['.rt-variant-soft', { variant: 'soft' }, { bg: c('a3'), text: c(12), placeholder: fade(c(12), 0.6) }],
    ["soft [data-state='open']", { variant: 'soft', open: true }, { bg: c('a4') }],
    ["ghost [data-state='open']", { variant: 'ghost', open: true }, { bg: c('a3') }],
    ['surface :disabled', { variant: 'surface', disabled: true }, { bg: g('a2'), ring: g('a6'), text: g('a11'), icon: g('a9') }],
    ['soft :disabled', { variant: 'soft', disabled: true }, { bg: g('a3'), text: g('a11') }],
    ['surface :disabled [data-placeholder]', { variant: 'surface', disabled: true }, { placeholder: g('a10') }],
    ['classic :disabled [data-placeholder]', { variant: 'classic', disabled: true }, { placeholder: g('a10') }],
    ['soft :disabled [data-placeholder]', { variant: 'soft', disabled: true }, { placeholder: fade(c(12), 0.6) }],
    ['ghost :disabled [data-placeholder]', { variant: 'ghost', disabled: true }, { placeholder: fade(c(12), 0.6) }],
    ['.rt-variant-classic', { variant: 'classic' }, { ring: byMode(g('a5'), whiteA(4)) }],
    ["classic [data-state='open']", { variant: 'classic', open: true }, { ring: layers(g('a3'), byMode(g('a5'), whiteA(4))) }],
  ] as const)('%s', (_selector, state, expected) => {
    expect(paints('selectTrigger', state)).toMatchObject(expected)
  })
})
