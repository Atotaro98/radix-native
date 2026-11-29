# Differences from Radix Themes (web)

This document lists every known difference between `radix-native` and `@radix-ui/themes` (web). Organized by category: API changes, visual differences, and RN platform limitations.

---

## API differences

These are intentional changes to adapt the Radix API to React Native.

| Radix web | radix-native | Reason |
|-----------|-------------|--------|
| CSS variables (`var(--accent-9)`) | `rc('accent', 9)` hook | RN has no CSS cascade |
| `className` prop | `style` prop | RN styling model |
| `asChild` + Slot composition | Not yet supported | RN has no DOM Slot semantics |
| Responsive props (`{ initial: '1', md: '3' }`) | Fixed values only | RN has no media queries |
| `<Avatar.Root>` + `<Avatar.Image>` + `<Avatar.Fallback>` | `<Avatar src={} fallback={} />` | Single-component API for RN |
| `<TextField.Root>` + `<TextField.Slot>` | `<TextField>` (also `TextField.Root`) + `<TextField.Slot>` | Same parts; icons in a slot without a `color` are tinted (no `currentColor`; radix-native's own components are left alone), and a press on a slot focuses the input |
| `extractProps(props, marginPropDefs)` | `useMargins({ m, mx, my, ... })` hook | JS-based prop extraction |
| `extractProps(props, layoutPropDefs, marginPropDefs)` (Box / Flex / Grid) | internal `useLayoutStyle(props)` → `{ style, rest }` | Space tokens only for padding; no `inset` / grid-child props |
| `data-accent-color`, `data-radius` attributes | Props resolved via hooks | No HTML data attributes in RN |
| CSS `:hover` states | No hover (touch-only) | Mobile interaction model |
| CSS `:active` states | `Pressable` `pressed` state | RN touch feedback |
| `box-shadow` for borders | `borderWidth` + `borderColor`, taken out of the padding so the outer size and text position equal Radix | RN shadow model differs |
| No press animation on web | `scale(0.97)` on press via `usePressScale` + `AnimatedPressable` (Reanimated, UI thread) | Native mobile UX enhancement — additive to color changes |
| `<Flex>` defaults to `row` | `<Flex>` defaults to `column` | Mobile-first: vertical stacking is the natural default for mobile UIs |
| No `maxFontSizeMultiplier` | All text components accept `maxFontSizeMultiplier` prop | RN accessibility font scaling can break fixed layouts |
| No global font scaling config | `<Theme maxFontSizeMultiplier={N}>` | Global cap for all text, overridable per-component |
| Button/Badge use `height` | Button/Badge/Kbd use `minHeight` | Allows container to grow with accessibility font scaling |

---

## Visual differences (platform limitations)

These are places where RN cannot replicate the exact Radix web visual, and we use the closest approximation.

### Global

| Feature | Radix web | radix-native | Impact |
|---------|-----------|-------------|--------|
| **CSS filters** | `brightness()`, `saturate()`, `contrast()` on press/hover | Not available — use color step changes | Pressed state slightly differs |
| **Double borders** | `box-shadow: inset 0 0 0 1px A, inset 0 0 0 1px B` | Single `borderWidth: 1` | Outline hc variant has simpler border |
| **Backdrop filter** | `backdrop-filter: blur()` | Not supported | Card/panel backgrounds differ |
| **Mix blend mode** | `mix-blend-mode: multiply/screen` for disabled | Not supported — use alpha colors | Disabled state slightly differs |
| **Linear gradients** | `background-image: linear-gradient(...)` | Not available on Views | Classic variant bevel is approximated with overlay Views |
| **Multi-layer shadows** | Complex `box-shadow` stacks | Platform-specific: iOS `shadow*`, Android `elevation` | Less depth in shadows |
| **Color-mix** | `color-mix(in oklab, ...)` | Not available | Border colors are simpler approximations |
| **Outline** | `outline: 2px solid color; outline-offset: -1px` | Absolutely positioned `FocusRing` view (`focus-8`) | Shown on keyboard / TV / web focus for every pressable; inputs use border color + 1px inner ring. The checked RadioCards item ring is an absolute 2px overlay too, so it never moves the content; like every base-card border (Card, card items) it is drawn over the content and takes no layout space |
| **Separator thickness** | `height: 1px` (CSS pixel) | `StyleSheet.hairlineWidth` (1 physical pixel) | Separator may appear thinner on retina |
| **Android text clipping (React Native bug)** | — | Seen on React Native 0.88 (Fabric, Android): a one-line text sized to its content sometimes draws without its last word (`A fancy link` → `A fancy`), and other texts with the same string and style then clip too. It reproduces with a plain React Native `Text` (`fontSize: 16, lineHeight: 24`), depends on the exact string width and is not caused by radix-native; no library-side workaround yet | Occasional clipped word on Android |

### Per component

| Component | Difference | Detail |
|-----------|-----------|--------|
| **Button** solid pressed | Web: `accent-10` + `brightness(0.92)` filter | RN: just `accent-10` bg change |
| **Button / Badge / Code** outline hc border | Web: double shadow `accent-a7 + gray-a11` | RN: single `gray-a11` border |
| **Button** surface pressed border | Web: border changes from `a7` to `a8` | RN: border stays `a7` |
| **Switch** track | Web: gradient transition between checked/unchecked halves | RN: solid color swap; each state flattens its half of Radix's gradient stack into one color |
| **Switch** thumb | Web: white with a multi-layer drop shadow in every variant; soft adds `saturate(0.45)` | RN: one platform drop shadow (lighter when disabled; gray-2 thumb), no saturate; the track has no shadow |
| **Switch** checked pressed | Web: `brightness()` filter | RN: no filter; the pressed track fill is Radix's (surface unchecked / soft `gray-a4`, classic unchecked `gray-a5`) |
| **Checkbox** indicator | Web: SVG paths (ThickCheckIcon) | RN: View borders rotated -45deg |
| **shadow-1** (classic Checkbox, Radio, Switch, Progress, TextField / TextArea; disabled classic controls) | Web: inset ring + inner top shadow | RN: the ring only, as the border color (`gray-a5`; dark mode `gray-a3` over `gray-a4`), composited with any ring drawn on top |
| **Classic raised effect** | Web: bevel gradient + highlight on checked / solid parts | RN: `ClassicOverlay` where Radix has the bevel. Button stands in for its inset raised look with a drop shadow, dropped while pressed; a disabled or loading Button is flat. Card and card items have Radix's outer shadow as one platform shadow, kept while pressed (Card) and when disabled (items). Checked Checkbox / Radio get no drop shadow (Radix's bevel there is inset only) |
| **Card** surface/classic border | Web: `color-mix()` enhanced shadows | RN: a 1px ring drawn over the content (like Radix's `::after`, so it takes no layout space) with the un-mixed token (`gray-a5`, classic `gray-a3` / dark `gray-a6`) |
| **Card** pressed | Web: `:active` ring color change | RN: same ring change, gray-a4 over the fill (Radix `pointer: coarse`), plus the press scale |
| **CheckboxGroup / RadioGroup** disabled label | Web: unchanged text, `cursor: not-allowed` | RN: label turns `gray-a8` — there is no cursor to signal it |
| **CheckboxCards / RadioCards** disabled custom children | Web: `color: gray-a9` inherited by all content | RN: applied to plain-string children only; custom children set their own color |
| **Card** ghost hover | Web: `gray-a3` background on hover | RN: no hover background |
| **AspectRatio** | Web: an outer div with the padding-bottom trick, props on an inner absolutely-filled div | RN: one View with the `aspectRatio` style; `style` lands on it. No `asChild` |
| **Container / Section** `display` | Web: `'initial'` = `flex` (Container) / `block` (Section) | RN: `'initial'` = `flex` for both (RN has no block) |
| **Section** | Web: a `<section>` element | RN: a plain View — no landmark role on iOS / Android |
| **VisuallyHidden** | Web: `clip: rect(0,0,0,0)` hides the 1px box | RN: no `clip`; `opacity: 0` instead. No `asChild` |
| **AccessibleIcon** | Web: clones the icon with `aria-hidden` and appends a visually hidden label as a sibling | RN: wraps the icon in one View carrying the label (role `image` standalone; inside a button or pressable Card only the label, read as part of the control's name) |
| **Control names** | Web: the browser computes a button's name from its text, `aria-hidden` excluded, visually hidden text included | RN: Button, IconButton, a pressable Card and card items compute it from their content (text, AccessibleIcon labels, VisuallyHidden text) and pass it as `accessibilityLabel` when part of it is hidden or the label is invisible (`loading`) — Android does not read hidden content into a control's name. Custom components are read through their `children` only; an explicit `accessibilityLabel` always wins |
| **Skeleton** text | Web: one bar per line (line-height 0, `box-decoration-break: clone`) | RN: one block over all lines |
| **Skeleton** element child | Web: the child itself becomes the skeleton (Slot); its own radius wins | RN: a wrapping View; the child reports its radius through context (outermost wins), and its margins sit inside the placeholder |
| **Callout** layout | Web: a grid where the icon takes an implicit auto column | RN: two columns (icons, then the rest), built by sorting the children; same gaps |
| **Callout** icons | Web: icons inherit `currentColor` | RN: Callout.Icon passes the callout's color to icons that set no `color` |
| **DataList** label column | Web: CSS subgrid makes every label as wide as the widest | RN: labels report their width and all take the widest; the list is hidden for the first frame while measuring |
| **DataList** text | Web: the `dl` carries the font, every descendant inherits it | RN: runs of text and text components (Text, Link, Code, Em, Strong, Quote, Kbd) are merged into one Text at the list's size; other elements keep their own size. No `overflow-wrap: anywhere` on iOS |
| **SegmentedControl** widths | Web: grid `1fr` with `min-width: max-content` | RN: items report their width and all take the widest; hidden for the first frame while measuring |
| **SegmentedControl** / **Switch** motion | Web: always animates | RN: the indicator, the fades and the Switch thumb jump under Reduce Motion |
| **Text** / **Heading** `trim` | Web: `::before` / `::after` with negative margins (leading-trim) | RN: the same lengths as negative `marginTop` / `marginBottom`, added to the text's `m*` margins (a margin set through `style` replaces it; an `auto` margin is kept untrimmed); ignored on nested text |
| **Tabs** activation | Web: a trigger activates on mousedown, or on keyboard focus (`activationMode="automatic"`) | RN: on press; `activationMode` only matters for hardware-keyboard focus |
| **TabNav** | Web: links with `href` / `asChild` for router links, `aria-current="page"`, `aria-label="Main"` | RN: `active` + `onPress`; announced as selected; pass your own `accessibilityLabel` |
| **Slider** thumb | Web: ring and shadows as box-shadow outside the disc; a 3× invisible hit area | RN: the 1px ring is a border inside the disc; the root's hit area is padded to 44pt |
| **Slider** disabled | Web: root `mix-blend-mode: multiply` / `screen` | RN: no blending; range invisible and thumb gray-1 as in Radix |
| **Slider** input | Web: pointer capture and keyboard (arrows, Page, Home / End) | RN: the Responder system (a drag inside a ScrollView keeps the touch) and accessibility increment / decrement |
| **ScrollArea** | Web: a drawn scrollbar (size, radius, gray-a3 track, gray-a8 thumb), `type` hover / scroll / auto / always, scrollHideDelay | RN: native ScrollViews and indicators; `size` / `radius` have no effect; `always` keeps indicators only on Android; `hover` behaves like `scroll`; `both` nests a horizontal ScrollView in a vertical one |
| **Table** layout | Web: the browser's table algorithm (auto wraps text toward min-content before overflowing) | RN: cells report their natural width; auto columns take their widest cell and grow in proportion, never shrink below it (a wide table scrolls sideways); hidden for the first frame while measuring |
| **Table** surface | Web: `backdrop-filter`, divider as a per-cell inset shadow | RN: no backdrop filter; one 1px divider per row, drawn inside the row's height (no added height). Inside an Inset the first and last cell take the container's inset padding, as in Radix |
| **Dialog / AlertDialog** | Web: a portal in `body`, Escape, focus trap, scroll lock, `role="dialog"` / `"alertdialog"`; Trigger / Close are `asChild` | RN: a native `Modal` (its own window, screen readers stay inside); the Android back button is Escape; AlertDialog announced as `alert`; Trigger / Close / Action / Cancel compose their single child's `onPress`; `safeAreaInsets` padding; `KeyboardAvoidingView` (padding on both platforms: the Modal is edge-to-edge on Android, `statusBarTranslucent` + `navigationBarTranslucent`, so the overlay covers both system bars and the window is not resized for the keyboard) |
| **Dialog** shadow | Web: `--shadow-6`, four layers | RN: the ring as a 1px border over the content and one platform shadow |
| **Anchored overlays** (Popover…) | Web: Floating UI repositions on every scroll / resize; portal keeps all React context | RN: placed on open, on content layout and on rotation (an outside touch closes non-modal overlays first, so the page never scrolls under them); rendered in a portal host, so app contexts above the overlay don't reach its content; Android back = Escape |
| **Popover / HoverCard** shadow | Web: --shadow-5 / --shadow-4 | RN: the 1px ring over the content and one platform shadow (HoverCard's lighter) |
| **Popover / HoverCard** height | Web: no max-height | RN: capped to the space left on the placed side and scrolls |
| **Tooltip / HoverCard** | Web: hover and keyboard focus (touch ignored); `delayDuration` / `openDelay` / `closeDelay` | RN: a long-press opens them (Tooltip until the finger lifts, HoverCard until an outside touch); the delays are accepted but unused; Tooltip's string content is also the trigger's accessibility hint |
| **DropdownMenu / ContextMenu** | Web: highlight follows pointer hover / keyboard focus; sub-menus open on hover; typeahead; ContextMenu on right click | RN: the pressed item is highlighted; sub-menus open on press; no typeahead (`textValue` accepted); ContextMenu on a 700ms long-press; a sub-menu that fits on neither side stays on screen over its trigger |
| **Select** | Web: the trigger mirrors the selected item's text; typeahead on the closed trigger and in the list; classic trigger gradients; a hidden native `<select>` for forms | RN: content rows register while closed (so items may be in components of their own); no typeahead; the classic trigger is flat gray-2, and the classic open trigger adds only the gray-a3 ring (no gradient change); at open no item is highlighted (Radix highlights the focused selected item; on touch only the pressed item is); no form integration |
| **Inset** | Web: reads the parent's `--inset-*` CSS variables | RN: reads an Inset context that Card provides with the same values; a padding the consumer sets on the Card through `style` is not seen by the Inset. No `asChild` |
| **TextField/TextArea** focus | Web: 2px outline with offset | RN: 1px border color change + 1px inner ring; soft has no border until focused; the padding gives up the 1px, so text does not move |
| **Code** inline sizing | Web: 0.9025em of the parent (0.95 × 0.95), ghost 0.95em | RN: the same factors × parent size when nested (via TextContext); × token size when standalone |
| **Code** nested in text | Web: padding and radius around the inline box | RN (iOS): a nested Text's background covers the full line height, with no padding or radius |
| Inline elements in a column container | Web: Code, Badge, Button, Kbd… are inline and hug their content inside a block | RN: a child of a column View stretches to its width, so put it in a row or give it `alignSelf: 'flex-start'` |
| Surrounding color | Web: any [data-accent-color] ancestor (Callout, Badge…) | RN: only text ancestors (Text, Heading, Link, Code, Blockquote) |
| **Box / Flex / Grid** display | Web: also inline / inline-flex / inline-grid / contents | RN: 'none' plus the default value only |
| **Grid** justify | Web: justify-content of the grid | RN: accepted, no effect (columns are always equal 1fr and fill the grid) |
| **Spinner** with children | Web: visibility hidden + aria-hidden | RN: opacity 0, no touches, hidden from screen readers; spinner centred over them |
| **Button** icons | Web: `svg { opacity: 0.9 }` | RN: every non-text child that is not a radix-native component is wrapped in a 0.9-opacity View |
| **IconButton** ghost | Web: the icon plus `--icon-button-ghost-padding` | RN: same box; touch target computed for a 16px icon (real size is the icon's) |
| **Progress** indeterminate | Web: `scaleX` + shine | RN: width %, no shine; full and static under Reduce Motion |
| **Skeleton** plain text | Web: inline, inherits every font property of the surrounding text | RN: a View, so its hidden text gets the Text style of a Text in the same spot; inside a Text it takes the surrounding size, not the parent's face or line height |
| **Em/Quote** font | Web: serif font (`Times New Roman`) at 118% | RN: same — system serif (`Times New Roman` on iOS, `serif` on Android) at 1.18 × the surrounding size, −0.025em tracking. Custom faces via `fonts.em` / `fonts.quote` |
| **Custom fonts** | Web: one CSS family per role, the browser picks the weight / italic face | RN: one font file per face — `ThemeFonts` maps each weight (and the heading / code / strong / em / quote roles) to a face. A face's weight and style are baked in, so `fontWeight` / `fontStyle` are not set with it. A weight with no configured face renders with `fonts.regular` and warns in development |
| **Kbd** classic shadow | Web: elaborate multi-layer box-shadow | RN: simple border + platform shadow, with the per-mode colors of `--kbd-box-shadow`: ring `gray-a5` / dark `gray-a7`, bottom edge `gray-a7` / dark `black-a11`, top highlight `gray-a3` / dark `gray-a11`, drop shadow `gray-12` / dark black |
| **Button / IconButton** classic disabled | Web: `--base-button-classic-disabled-box-shadow` (inset rings + inner shadows) | RN: the outer ring only, as the border color (`gray-a4`; dark mode `gray-a5` over `gray-a2`) |
| **TextField / TextArea** text state | Web: the browser repaints typed text when `color` changes | RN: the input always receives `value` (internal state when uncontrolled). iOS repaints only text it gets from React: a multiline input kept typed text in the old color after an appearance switch, and an uncontrolled one snapped back to `defaultValue` |
| **TextField / TextArea** `color-scheme` | Web: `color-scheme: dark` in dark mode themes native widgets | RN: `keyboardAppearance` follows the Theme appearance (consumers can override it) |

---

## Color token differences

These are the EXACT token mappings that intentionally differ between Radix web and our implementation due to RN constraints.

| Context | Radix web token | Our token | Reason |
|---------|----------------|-----------|--------|
| Badge/Avatar solid hc text | `accent-1` | `accent-1` | Matches (was `gray-1` bug, now fixed) |
| Button/IconButton solid hc text | `gray-1` | `gray-1` | Matches (Button differs from Badge/Avatar in Radix) |
| Badge surface border | `accent-a6` | `accent-a6` | Matches (was `a7` bug, now fixed) |
| `color-surface` (Checkbox, Radio, Switch… unchecked; TextField / TextArea; card items) | `rgba(255,255,255,0.85)` / `rgba(0,0,0,0.25)` | `gray-surface` | Close approximation — RN has no page-level surface token. In dark mode Radix darkens below the page (`rgba(0,0,0,0.25)`) while `gray-surface` (`#21212180`) lightens slightly above it |
| `color-panel` (Card) | `--color-panel-solid` / translucent panel | `gray-panel` (white / dark `gray-2`) | The translucent panel over the page background resolves to the same color |
| `accent-indicator` / `accent-track` | `--{color}-indicator` / `--{color}-track`: step 9; light yellow step 10; dark amber / lime / mint / sky / yellow track `color-mix(in oklab, 8, 9 65%)` (amber 75%) | `accent-indicator` / `accent-track` | Matches — same derivations (`tokens/derivedSteps`, mixed in OKLab), so overrides of steps 8 / 9 / 10 carry over |
| Stacked backgrounds (Switch, Progress soft, disabled inputs and card items) | several layered colors / gradients | one composited color | RN has one background per view |

---

## Features not yet implemented

| Feature | Radix web | Status |
|---------|-----------|--------|
| Progress shine overlay | Indeterminate gradient sweep effect | Not implemented (requires LinearGradient); the grow and the pulse follow Radix |
| Spinner `currentColor` | Inherits CSS text color | Uses `gray-a11`, or the RN-only `color` prop (no CSS cascade in RN) |
| `asChild` / Slot composition | Supported | Planned |
| Haptic feedback | N/A (web) | Planned |
| Responsive props | `{ initial, sm, md, lg, xl }` | Not planned (use `useWindowDimensions`) |

## Accessibility additions (RN-only)

| Area | Behavior |
|------|----------|
| Touch targets | Checkbox, Radio, Switch, IconButton and small Buttons get a default `hitSlop` that grows the touch area to 44×44pt (override with `hitSlop`). Ghost Button / IconButton compute it from their fit-content box (padding + one line of the label, or a 16px icon). Labelled `CheckboxGroup` / `RadioGroup` rows grow to 44pt vertically, from the taller of the Indicator and one line of the label; with Radix's `space-1` gap the touch areas of neighbouring rows may overlap, as they already do for bare Toggles in a group. |
| Group rows | A labelled `CheckboxGroup` / `RadioGroup` row press-scales as a whole, and its focus ring surrounds the Indicator, not the row (Radix focuses the checkbox / radio button, not its label). |
| Focus | Every pressable shows a 2px `focus-8` focus ring (the component's color; a gray component keeps the theme accent, as in Radix) on keyboard / switch-control / TV / web focus. |
| Groups | `RadioGroup` / `RadioCards` roots expose `accessibilityRole="radiogroup"`; all group roots accept `accessibilityLabel`. Group items with a label are announced as one control named by the label. |
| Consumer props | `onPressIn` / `onPressOut` / `onFocus` / `onBlur` / `accessibilityState` are composed with the internal ones (never override them). |
| IconButton | Logs a dev warning when rendered without `accessibilityLabel`. |
| Link `underline="auto"` | Underlined when nested inside running text (WCAG 1.4.1 — color alone must not be the only cue); standalone links behave as before. |
| Radio | Like a native radio input, pressing a checked `Radio` does not uncheck it. |
| Contrast | Radix scales are tuned with APCA. Text on solid step 9 (`contrast` color, used by `solid` variants) is ~3:1 for some hues (orange, cyan, teal, grass…): fine for large text and UI parts, below WCAG AA for body text. Use `highContrast` where AA is required. Covered by `src/__tests__/contrast.test.ts`. |

## Text nesting

Typography components publish their resolved font size through `TextContext`. When `Text`, `Link`, `Code`, `Kbd`, `Strong`, `Em` or `Quote` are nested inside another text component **without** an explicit `size` (and `Text` without `color` / `weight`), they inherit from the parent instead of resetting to their standalone defaults — matching how Radix behaves on the web. Every text component (including `Em`, `Strong`, `Quote` and `Kbd`) passes its own size on, so `<Em><Code/></Em>` is 0.9025 × the Em size (ghost 0.95); the same role nested in itself (`Code` in `Code`, `Em` in `Em`) keeps the outer size. Nested text never takes layout props (`flexShrink`, margins). The context also carries the size's letter spacing (Radix `--letter-spacing`, added to a nested Code / Em / Quote / Kbd's own) and the closest `color` (a Link without `color` inside colored text that is not high contrast is that color at step 12, underlined; `highContrast` text without `color` is its step 12; a Code without `color` uses it, ghost only with `highContrast`).
