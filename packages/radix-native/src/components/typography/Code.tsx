import React from 'react'
import { Text as RNText } from 'react-native'
import type { StyleProp, TextStyle } from 'react-native'
import { useVariantColors } from '../../hooks/useVariantColors'
import { useMargins } from '../../hooks/useMargins'
import { useTextStyle } from '../../hooks/useTextStyle'
import type { FontSizeToken } from '../../tokens/typography'
import type { AccentColor } from '../../tokens/colors/types'
import type { TextWeight, TextWrap } from './Text'
import type { NativeTextProps } from '../../types/nativeProps'
import type { MarginProps } from '../../types/marginProps'
import type { CodeVariant } from '../../utils/variantPalette'
import { paintSurface } from '../internal/surface'
import { useSurroundingColor } from './TextContext'

// ─── Types ────────────────────────────────────────────────────────────────────

export type { CodeVariant }

export interface CodeProps extends NativeTextProps, MarginProps {
  /** Text size token (1–9). Default: inherits context — set to 3 (16px) if no parent. */
  size?: FontSizeToken
  /**
   * Visual style.
   * 'soft'    → light accent background, accent-a11 text (default)
   * 'solid'   → filled accent-a9 background, contrast text
   * 'outline' → transparent background with accent border
   * 'ghost'   → no background, no border
   */
  variant?: CodeVariant
  weight?: TextWeight
  /** Accent color. Default: theme accent. */
  color?: AccentColor
  /** Increases color contrast (a11 → 12 for text in soft/outline/ghost). */
  highContrast?: boolean
  /** Truncates text with an ellipsis when it overflows. */
  truncate?: boolean
  /** Controls text wrapping. 'pretty'/'balance' are not supported in React Native, no-op. */
  wrap?: TextWrap
  style?: StyleProp<TextStyle>
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Inline code. Can be nested inside `<Text>` for inline use.
 *
 * Note: In RN, `backgroundColor` on inline Text fills the tight text bounds
 * without padding/borderRadius support when nested. For block-level code with
 * full visual fidelity, wrap in a `<Box>` with explicit styling.
 */
export function Code({
  size,
  variant = 'soft',
  weight,
  color,
  highContrast,
  truncate,
  wrap,
  maxFontSizeMultiplier,
  m, mx, my, mt, mr, mb, ml,
  style,
  ...rest
}: CodeProps) {
  const margins = useMargins({ m, mx, my, mt, mr, mb, ml })

  // ─── Colors ─────────────────────────────────────────────────────────────────
  // A Code without `color` works in the surrounding text's accent (the `--accent-*` variables cascade).
  // Ghost without one has no color of its own (it inherits from the parent text, else body text),
  // except in high contrast: `:where([data-accent-color]:not(.radix-themes)) &:where(.rt-high-contrast)`
  const isGhost = variant === 'ghost'
  const around = useSurroundingColor()
  const accentColor = color ?? (!isGhost || highContrast ? around.color : undefined)
  const colors = useVariantColors('code', { variant, color: accentColor, highContrast })

  // ─── Text style ──────────────────────────────────────────────────────────────
  // Radix `--code-*`: 0.95em of the surrounding text (or of the size token when
  // set / standalone), monospace face (`fonts.code`, else system monospace).
  // code.css `--code-variant-font-size-adjust`: every variant but ghost takes 0.95 of that again
  const text = useTextStyle({
    inline: true,
    role: 'code',
    accentColor: color,
    highContrast,
    size,
    sizeAdjustScale: isGhost ? undefined : 0.95,
    weight,
    lineHeight: 'none',
    color: colors.text,
    maxFontSizeMultiplier,
    truncate,
    wrap,
    margins,
  })
  // ─── Padding — Radix: 0.1em vertical, 0.25em horizontal. Ghost: no padding.
  const paddingVertical   = isGhost ? 0 : text.em(0.1)
  const paddingHorizontal = isGhost ? 0 : text.em(0.25)

  // ─── Style ──────────────────────────────────────────────────────────────────
  const codeStyle: TextStyle = {
    ...text.style,
    // Radix .rt-Code: border-radius: calc((0.5px + 0.2em) * var(--radius-factor))
    ...paintSurface(colors, text.radius(0.2, 0.5)).style,
    paddingVertical,
    paddingHorizontal,
  }

  return text.provide(
    <RNText
      {...text.textProps}
      {...rest}
      style={[codeStyle, style]}
    />,
  )
}
Code.displayName = 'Code'
