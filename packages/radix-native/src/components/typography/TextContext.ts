import React from 'react'
import type { TextRole } from '../../utils/textStyle'
import type { AccentColor } from '../../tokens/colors/types'

export interface TextContextValue {
  /** Resolved font size (px) of the closest typography ancestor. */
  fontSize: number
  /** Text role of that ancestor (the same role nested in itself keeps its size). */
  role?: TextRole
  /** Radix `--letter-spacing` nested text inherits, in em. */
  letterSpacingEm?: number
  /** `color` of the closest ancestor that sets one (Radix `[data-accent-color]`). */
  color?: AccentColor
  /** Whether an ancestor sets a `color` without `highContrast` (link.css reads it). */
  plainColor?: boolean
}

/**
 * Set by Text-like components so nested typography can inherit like it does
 * on the web: `<Text size={1}>See <Link>more</Link></Text>` renders the link
 * at size 1 instead of resetting to the default size.
 *
 * `null` means "not nested inside a radix-native text component".
 */
export const TextContext = React.createContext<TextContextValue | null>(null)

export function useParentText(): TextContextValue | null {
  return React.useContext(TextContext)
}

/**
 * The color of the text around: on the web a text without `color` still works in the accent of
 * its closest `[data-accent-color]` ancestor (the `--accent-*` variables cascade). `plain` is
 * whether one such ancestor is not high contrast.
 */
export function useSurroundingColor(): { color?: AccentColor; plain: boolean } {
  const parent = React.useContext(TextContext)
  return { color: parent?.color, plain: parent?.plainColor === true }
}
