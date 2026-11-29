# Code

> Inline code with variants and accent colors.

## Import
```tsx
import { Code } from 'radix-native'
```

## Props
| Prop | Type | Default |
|------|------|---------|
| size | `1-9` | 0.9025 (0.95 × 0.95; ghost 0.95) × parent text size when nested; 3 when standalone |
| variant | `'solid' \| 'soft' \| 'outline' \| 'ghost'` | `'soft'` |
| weight | `'light' \| 'regular' \| 'medium' \| 'bold'` | `'regular'` |
| color, highContrast | `AccentColor`, `boolean` | — |
| maxFontSizeMultiplier | `number` | — |
| allowFontScaling | `boolean` | `true` |

## Examples
```tsx
<Text>Run <Code>npm install</Code> to start</Text>
<Code variant="outline" color="red">error</Code>
```

Uses the `code` font from ThemeFonts (monospace).

## Variant details

- **solid**: bg `accent-a9`, text `accent-contrast`. HighContrast: bg `accent-12`, text `accent-1`.
- **soft**: bg `accent-a3`, text `accent-a11`. HighContrast: text `accent-12`.
- **outline**: border `accent-a8`, text `accent-a11`. No background.
- **ghost**: no bg, no border, no padding. Text `accent-a11`.

Font-size is 0.9025 (0.95 × 0.95; ghost 0.95) × the size token. Ghost variant has zero padding; others have 0.1em vertical, 0.25em horizontal.

## Known RN limitations

- **Inline sizing**: Radix Code is `0.95em` of the parent, × 0.95 again for every variant but ghost. RN has no `em` units — we multiply the parent size (nested) or the size token (standalone) by 0.9025 (0.95 × 0.95; ghost 0.95).
- **Nested in text (iOS)**: a nested Text's background covers the full line height, with no padding or radius. Standalone Code keeps both.
- **Column containers**: Radix Code is inline and hugs its content; as the child of a column View it stretches to the full width — put it in a row or give it `alignSelf: 'flex-start'`.
- **Color**: a Code without `color` uses the surrounding text's `color` (ghost only with `highContrast`).
- **Outline border**: Radix uses `box-shadow: inset 0 0 0 max(1px, 0.033em)`. We use `borderWidth: 1`.
- **Hover states**: Radix changes background on hover for soft/outline. No hover in touch UIs.
