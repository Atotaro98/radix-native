import React, { useEffect, useMemo } from 'react'
import { View } from 'react-native'
import Animated, { useSharedValue, useAnimatedStyle, useReducedMotion, withTiming, withRepeat, withSequence, withDelay, interpolate, interpolateColor, cancelAnimation, Easing } from 'react-native-reanimated'
import type { ViewStyle, StyleProp } from 'react-native'
import { useMetrics } from '../../hooks/useMetrics'
import { useVariantColors } from '../../hooks/useVariantColors'
import { useMargins } from '../../hooks/useMargins'
import type { RadiusToken } from '../../tokens/radius'
import type { AccentColor } from '../../tokens/colors/types'
import type { MarginProps } from '../../types/marginProps'
import type { NativeViewProps } from '../../types/nativeProps'
import type { SelectionVariant } from '../../utils/variantPalette'
import { paintSurface } from '../internal/surface'

// ─── Types ────────────────────────────────────────────────────────────────────

export type ProgressSize = 1 | 2 | 3
export type ProgressVariant = SelectionVariant

export interface ProgressProps extends NativeViewProps, MarginProps {
  /** Progress size (1–3). Default: 2. */
  size?: ProgressSize
  /** Visual variant. Default: 'surface'. */
  variant?: ProgressVariant
  /** Accent color. Default: theme accent. */
  color?: AccentColor
  /** Increases color contrast. */
  highContrast?: boolean
  /** Override the theme radius. */
  radius?: RadiusToken
  /** Current value (0–max). Omit for indeterminate. */
  value?: number
  /** Maximum value. Default: 100. */
  max?: number
  /** Indeterminate only: how long the indicator takes to grow, as a CSS time. Default: '5s'. */
  duration?: `${number}s` | `${number}ms`
  style?: StyleProp<ViewStyle>
}

// ─── Size mappings (Radix: space-1, space-2*0.75, space-2) ───────────────────

const SIZE_HEIGHT: Record<ProgressSize, number> = { 1: 4, 2: 6, 3: 8 }

// ─── Indeterminate (progress.css) ─────────────────────────────────────────────

/** `--progress-duration: 5s`. */
const DEFAULT_DURATION = 5000
/** @keyframes rt-progress-indicator-indeterminate-grow: [share of the duration, scaleX]. */
export const GROW_KEYFRAMES = [[0, 0.01], [0.2, 0.1], [0.3, 0.6], [0.4, 0.9], [0.5, 0.9], [1, 1]] as const
/** Once grown the indicator rests 5s, fades to its low color in 2.5s, then alternates every 5s. */
export const PULSE = { rest: 5000, fade: 2500, half: 5000 } as const
/** CSS `ease`, the default timing function of every keyframe interval. */
const EASE = Easing.bezier(0.25, 0.1, 0.25, 1)

/** A CSS time (`'5s'`, `'800ms'`) in milliseconds; Radix's 5s for anything else. */
export function parseDuration(duration: string | undefined): number {
  const match = /^(\d*\.?\d+)(ms|s)$/.exec(duration ?? '')
  if (!match) return DEFAULT_DURATION
  return Number(match[1]) * (match[2] === 's' ? 1000 : 1)
}

// ─── Component ────────────────────────────────────────────────────────────────

export function Progress({
  size = 2,
  variant = 'surface',
  color,
  highContrast,
  radius: radiusProp,
  value,
  max = 100,
  duration,
  m, mx, my, mt, mr, mb, ml,
  style,
  ...rest
}: ProgressProps) {
  const margins = useMargins({ m, mx, my, mt, mr, mb, ml })

  const { px, radiusFactor, radiusThumb } = useMetrics({ radius: radiusProp })
  const resolvedHeight = px(SIZE_HEIGHT[size])

  // Radix: border-radius: max(factor * height/3, factor * radius-thumb)
  // When radius="none", factor=0 → borderRadius=0 (square)
  const borderRadius = Math.max(
    radiusFactor * resolvedHeight / 3,
    radiusFactor * radiusThumb,
  )

  const isIndeterminate = value === undefined
  const progress = isIndeterminate || !(max > 0) ? 0 : Math.min(Math.max(value / max, 0), 1)

  // Screen readers get the clamped value, like the bar (value 150 of 100 reads 100)
  const valueMax = max > 0 ? max : 100

  // ─── Colors ─────────────────────────────────────────────────────────────
  const colors = useVariantColors('progress', { variant, color, highContrast })

  // ─── Indeterminate animation ────────────────────────────────────────────
  // The indicator grows once and stays full; then its color pulses for as long as it shows.
  // Under Reduce Motion it is full at once and does not pulse.
  const reducedMotion = useReducedMotion()
  const durationMs = parseDuration(duration)
  // Starts where the keyframes do, so the first frame is not a full bar
  const grow = useSharedValue(isIndeterminate && !reducedMotion ? GROW_KEYFRAMES[0][1] : 1)
  /** 0 = the indicator's color, 1 = its low pulse color, 2 = its high one. */
  const pulse = useSharedValue(0)

  useEffect(() => {
    if (!isIndeterminate || reducedMotion) {
      grow.value = 1
      pulse.value = 0
      return
    }

    grow.value = GROW_KEYFRAMES[0][1]
    grow.value = withSequence(
      ...GROW_KEYFRAMES.slice(1).map(([at, scale], i) =>
        withTiming(scale, { duration: (at - GROW_KEYFRAMES[i][0]) * durationMs, easing: EASE })),
    )
    pulse.value = 0
    pulse.value = withDelay(
      durationMs + PULSE.rest,
      withSequence(
        withTiming(1, { duration: PULSE.fade, easing: EASE }),
        withRepeat(withTiming(2, { duration: PULSE.half, easing: EASE }), -1, true),
      ),
    )

    return () => {
      cancelAnimation(grow)
      cancelAnimation(pulse)
    }
  }, [isIndeterminate, reducedMotion, durationMs, grow, pulse])

  const { indicator, pulseLow, pulseHigh, pulseOpacity } = colors
  const indicatorAnimStyle = useAnimatedStyle(() => ({
    width: `${grow.value * 100}%`,
    backgroundColor: interpolateColor(pulse.value, [0, 1, 2], [indicator, pulseLow, pulseHigh]),
    opacity: interpolate(pulse.value, [0, 1, 2], [1, pulseOpacity ?? 1, 1]),
  }))

  // ─── Styles ─────────────────────────────────────────────────────────────
  const trackStyle = useMemo<ViewStyle>(() => ({
    height: resolvedHeight,
    ...paintSurface(colors, borderRadius).style,
    overflow: 'hidden',
    ...margins,
  }), [resolvedHeight, borderRadius, colors, margins])

  // Radix .rt-ProgressIndicator has no radius: the root clips it (overflow: hidden).
  const indicatorBaseStyle: ViewStyle = {
    height: '100%',
    backgroundColor: indicator,
  }

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityState={isIndeterminate ? { busy: true } : undefined}
      accessibilityValue={{
        min: 0,
        max: valueMax,
        now: isIndeterminate ? undefined : Math.round(progress * valueMax),
      }}
      {...rest}
      style={[trackStyle, style]}
    >
      {isIndeterminate ? (
        <Animated.View style={[indicatorBaseStyle, indicatorAnimStyle]} />
      ) : (
        <View style={[indicatorBaseStyle, { width: `${progress * 100}%` }]} />
      )}
    </View>
  )
}
Progress.displayName = 'Progress'
