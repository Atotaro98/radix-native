import React, { useEffect, useMemo } from 'react'
import { View } from 'react-native'
import type { ViewStyle, StyleProp } from 'react-native'
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  cancelAnimation,
  Easing,
} from 'react-native-reanimated'
import { useMetrics } from '../../hooks/useMetrics'
import { useResolveColor } from '../../hooks/useResolveColor'
import { useMargins } from '../../hooks/useMargins'
import type { MarginProps } from '../../types/marginProps'
import type { NativeViewProps } from '../../types/nativeProps'
import type { ThemeColor } from '../../theme/theme.types'
import { renderContentText } from '../internal/contentText'
import { Text } from '../typography/Text'

// ─── Types ────────────────────────────────────────────────────────────────────

export type SpinnerSize = 1 | 2 | 3

export interface SpinnerProps extends NativeViewProps, MarginProps {
  /** Spinner size (1–3). Default: 2. */
  size?: SpinnerSize
  /**
   * When false, renders children instead of spinner. Default: true.
   * While loading, children keep their place (hidden) and the spinner is centred over them.
   */
  loading?: boolean
  /**
   * RN-only: leaf color — a theme token (`'accent-11'`) or any color string.
   * Radix web inherits `currentColor`; RN has no color cascade, so the default
   * is `gray-a11`.
   */
  color?: ThemeColor
  style?: StyleProp<ViewStyle>
}

// ─── Size mappings ────────────────────────────────────────────────────────────

// Radix .rt-Spinner:where(.rt-r-size-1/2/3) width/height:
// var(--space-3), var(--space-4), calc(1.25 * var(--space-4)) → 12 / 16 / 20px
const SIZE_PX: Record<SpinnerSize, number> = { 1: 12, 2: 16, 3: 20 }
const LEAF_COUNT = 8
const ANIMATION_DURATION = 800

const HOLDER: ViewStyle = { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }
const HIDDEN_CONTENT: ViewStyle = { ...HOLDER, opacity: 0 }
const OVERLAY: ViewStyle = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' }

// ─── SpinnerLeaf ──────────────────────────────────────────────────────────────

interface SpinnerLeafProps {
  delay: number
  rotation: number
  boxSize: number
  leafWidth: number
  leafHeight: number
  leafRadius: number
  leafColor: string
}

function SpinnerLeaf({
  delay,
  rotation,
  boxSize,
  leafWidth,
  leafHeight,
  leafRadius,
  leafColor,
}: SpinnerLeafProps) {
  const opacity = useSharedValue(1)

  useEffect(() => {
    const cycle = withRepeat(
      withSequence(
        withTiming(0.25, { duration: ANIMATION_DURATION, easing: Easing.linear }),
        withTiming(1, { duration: 0 }),
      ),
      -1,
    )
    if (delay <= 0) {
      opacity.value = 1
      opacity.value = cycle
    } else {
      // Radix uses negative animation delays: every leaf starts mid-cycle, where
      // it would be had the animation always been running
      opacity.value = 1 - 0.75 * ((ANIMATION_DURATION - delay) / ANIMATION_DURATION)
      opacity.value = withSequence(
        withTiming(0.25, { duration: delay, easing: Easing.linear }),
        withTiming(1, { duration: 0 }),
        cycle,
      )
    }
    return () => cancelAnimation(opacity)
  }, [delay, opacity])

  const animStyle = useAnimatedStyle(() => ({ opacity: opacity.value }))

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          top: 0,
          left: (boxSize - leafWidth) / 2,
          width: leafWidth,
          height: boxSize,
          transform: [{ rotate: `${rotation}deg` }],
          alignItems: 'center',
        },
        animStyle,
      ]}
    >
      <View
        style={{
          width: leafWidth,
          height: leafHeight,
          borderRadius: leafRadius,
          backgroundColor: leafColor,
        }}
      />
    </Animated.View>
  )
}

// ─── Component ────────────────────────────────────────────────────────────────

export function Spinner({
  size = 2,
  loading = true,
  color,
  m, mx, my, mt, mr, mb, ml,
  style,
  children,
  ...rest
}: SpinnerProps) {
  const rc = useResolveColor()
  const margins = useMargins({ m, mx, my, mt, mr, mb, ml })

  const { px, radius } = useMetrics()
  const boxSize = px(SIZE_PX[size])

  // Spinner uses currentColor on web — RN default is gray-a11
  const leafColor = color ? rc(color) : rc('gray', 'a11')

  // ─── Leaf dimensions ──────────────────────────────────────────────────
  const leafWidth = boxSize * 0.125
  const leafHeight = boxSize * 0.3
  // Radix .rt-SpinnerLeaf::before: border-radius: var(--radius-1)
  const leafRadius = radius(1)

  const containerStyle = useMemo<ViewStyle>(() => ({
    width: boxSize,
    height: boxSize,
    opacity: 0.65,
    ...margins,
  }), [boxSize, margins])

  // ─── If not loading, render children ──────────────────────────────────
  // (after all hooks — toggling `loading` must not change the hook order)
  if (!loading) {
    return <>{children}</>
  }

  const spinner = (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
      {...rest}
      accessibilityState={{ busy: true }}
      style={[containerStyle, style]}
    >
      {Array.from({ length: LEAF_COUNT }, (_, i) => (
        <SpinnerLeaf
          key={i}
          delay={(i / LEAF_COUNT) * ANIMATION_DURATION}
          rotation={(i * 360) / LEAF_COUNT}
          boxSize={boxSize}
          leafWidth={leafWidth}
          leafHeight={leafHeight}
          leafRadius={leafRadius}
          leafColor={leafColor}
        />
      ))}
    </View>
  )
  if (children === undefined) return spinner

  // spinner.tsx: the children keep their box (`visibility: hidden`, `aria-hidden`) in a centred
  // flex row, and the spinner is centred over it
  return (
    <View style={HOLDER}>
      <View style={HIDDEN_CONTENT} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {renderContentText(children, (value) => <Text>{value}</Text>)}
      </View>
      <View style={OVERLAY} pointerEvents="box-none">{spinner}</View>
    </View>
  )
}
Spinner.displayName = 'Spinner'
