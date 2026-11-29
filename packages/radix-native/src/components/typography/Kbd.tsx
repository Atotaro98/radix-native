import React from 'react'
import { View, Text as RNText } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'
import { paintSurface } from '../internal/surface'
import { useVariantColors } from '../../hooks/useVariantColors'
import { useMargins } from '../../hooks/useMargins'
import { useTextStyle } from '../../hooks/useTextStyle'
import type { FontSizeToken } from '../../tokens/typography'
import type { MarginProps } from '../../types/marginProps'
import type { NativeViewProps } from '../../types/nativeProps'

// ─── Types ────────────────────────────────────────────────────────────────────

import type { KbdVariant } from '../../utils/variantPalette'
export type { KbdVariant }

export interface KbdProps extends NativeViewProps, MarginProps {
  /**
   * Text size token (1–9).
   *
   * Radix: with a size, the Kbd font is `font-size-N × 0.8`; without one it is
   * `0.75em` of the surrounding text (inside a Text), or of body text (size 3) standalone.
   */
  size?: FontSizeToken
  /** Visual variant. Default: `'classic'`. */
  variant?: KbdVariant
  /** Specifies the largest possible scale a font can reach. */
  maxFontSizeMultiplier?: number
  style?: StyleProp<ViewStyle>
  children?: React.ReactNode
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Keyboard key indicator — styled to look like a physical key.
 *
 * Follows the Radix Themes Kbd API:
 * - `size` 1-9 (default: 0.75em of the text around)
 * - `variant` 'classic' (raised key with shadow) | 'soft' (flat tinted bg)
 * - Margin props: m, mx, my, mt, mr, mb, ml
 *
 * When nested inline inside `<Text>`, RN places the View's bottom at the
 * text baseline. We use `transform: translateY` to shift it into alignment
 * (marginBottom is ignored for inline Views in Text).
 */
export function Kbd({
  size,
  variant = 'classic',
  maxFontSizeMultiplier,
  m, mx, my, mt, mr, mb, ml,
  style,
  children,
  ...rest
}: KbdProps) {
  const colors = useVariantColors('kbd', { variant })
  const margins = useMargins({ m, mx, my, mt, mr, mb, ml })

  // Radix .rt-Kbd: 0.75em of the surrounding text, default (body) font — not
  // monospace. .rt-Kbd.rt-r-size-N: calc(var(--font-size-N) * 0.8).
  const text = useTextStyle({
    inline: true,
    size,
    // Standalone it is 0.75em of the body size, `.radix-themes { font-size: var(--default-font-size) }`
    defaultSize: 3,
    sizeAdjust: size !== undefined ? 0.8 : 0.75,
    weight: 'regular',
    lineHeight: 'none',
    color: colors.text,
    compact: true,
    maxFontSizeMultiplier,
  })
  // Radix: border-radius calc(var(--radius-factor) * 0.35em), min-width 1.75em,
  // line-height 1.7em, padding 0.5em horizontal and 0.05em bottom.
  const borderR = text.radius(0.35)
  const minW = text.em(1.75)
  const kbdHeight = text.em(1.7)
  const ph = text.em(0.5)
  const pb = text.em(0.05)

  // Inline alignment: shift down so Kbd centers with surrounding text.
  // In RN, inline View bottom = text baseline. Kbd sticks above by
  // (kbdHeight - ascender). We shift it down by that amount.
  const parentFontSize = Math.round(text.baseFontSize)
  const ascender = Math.round(parentFontSize * 0.82)
  const translateY = Math.round((kbdHeight - ascender) * 0.5)

  const isClassic = variant === 'classic'
  const containerStyle: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: kbdHeight,
    minWidth: minW,
    paddingHorizontal: ph,
    paddingBottom: pb,
    // Fill, the 1px edge and the outer drop shadow of --kbd-box-shadow
    ...paintSurface(colors, borderR).style,
    // Classic: the bottom edge is darker and 2px, standing in for the bottom shadow
    ...(isClassic ? { borderBottomWidth: 2, borderBottomColor: colors.bottomEdge } : {}),
    transform: [{ translateY }],
    ...margins,
  }

  // Classic: the inset top highlight of --kbd-box-shadow. It fills the box inside the ring and
  // draws only its top border, so the line bends with the corners like an inset shadow does
  // (a straight 1px line stuck out past the rounded corners at large sizes)
  const highlightStyle: ViewStyle | null = isClassic
    ? {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        borderTopWidth: 1,
        borderTopColor: colors.highlight,
        borderRadius: Math.max(0, borderR - 1),
      }
    : null

  return (
    <View {...rest} style={[containerStyle, style]}>
      {highlightStyle && <View pointerEvents="none" style={highlightStyle} />}
      {text.provide(<RNText {...text.textProps} style={text.style}>{children}</RNText>)}
    </View>
  )
}
Kbd.displayName = 'Kbd'
