import React from 'react'
import { View } from 'react-native'
import { useLayoutStyle } from '../../hooks/useLayoutStyle'
import type { LayoutProps } from '../../types/layoutProps'
import type { NativeViewProps } from '../../types/nativeProps'

export interface BoxProps extends NativeViewProps, LayoutProps {
  /** `'none'` hides the box. Radix's inline values have no React Native equivalent. */
  display?: 'none' | 'block'
}

const HIDDEN = { display: 'none' } as const

/** Fundamental layout primitive backed by a View. */
export function Box(props: BoxProps) {
  const { style: layoutStyle, rest: { display, style, ...rest } } = useLayoutStyle(props)
  return <View style={[layoutStyle, display === 'none' && HIDDEN, style]} {...rest} />
}
Box.displayName = 'Box'
