import { useCallback, useEffect, useMemo, useState } from 'react'
import type { LayoutChangeEvent } from 'react-native'
import { useThemeContext } from '../../hooks/useThemeContext'
import { placeAnchored, placementBoundary, type AnchoredPlacement, type AnchoredPlacementOptions } from '../../utils/anchoredPlacement'
import type { Rect, Size } from '../../utils/popper'
import type { Anchor, Measurable } from './overlayRoot'
import { useOverlayDevice, type DeviceState } from './overlayDevice'
import { usePortalHost } from './Portal'

const isRect = (a: Measurable | Rect): a is Rect => 'x' in a && 'width' in a

export interface AnchoredPlacementState {
  /** Null until both the anchor and the content have been measured. */
  placement: AnchoredPlacement | null
  /** The anchor's window rect. */
  anchorRect: Rect | null
  /** The content's measured size. */
  size: Size | null
  /** The widest the content may be. */
  maxWidth: number
  /** For the content's own view: its size is what gets placed. */
  onLayout: (e: LayoutChangeEvent) => void
}

/**
 * Internal: where an open Anchored overlay's content goes. Measures the
 * anchor's window rect and the portal host's origin, reads the Theme's safe
 * area and the device (`overlayDevice`: window, keyboard, direction), and does
 * both again when the device says it changed; the rules are the pure
 * `placeAnchored`.
 */
export function useAnchoredPlacement(anchor: Anchor, options: AnchoredPlacementOptions): AnchoredPlacementState {
  const host = usePortalHost()
  const { safeAreaInsets: insets } = useThemeContext()
  const device = useOverlayDevice()
  const [state, setState] = useState(device.read)
  const [anchorRect, setAnchorRect] = useState<Rect | null>(null)
  const [size, setSize] = useState<Size | null>(null)
  const [origin, setOrigin] = useState({ x: 0, y: 0 })

  // Measured on open and on rotation / keyboard (the backdrop or outside dismissal stops scrolling)
  useEffect(() => {
    const measure = () => {
      setState((prev) => sameState(prev, device.read()))
      const a = anchor.current
      if (a) {
        if (isRect(a)) setAnchorRect(a)
        else a.measureInWindow((x, y, width, height) => setAnchorRect({ x, y, width, height }))
      }
      host?.measureOrigin((x, y) => setOrigin((prev) => (prev.x === x && prev.y === y ? prev : { x, y })))
    }
    measure()
    return device.subscribe(measure)
  }, [anchor, host, device])

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout
    setSize((prev) => (prev && prev.width === width && prev.height === height ? prev : { width, height }))
  }, [])

  const env = useMemo(() => ({ ...state, insets, origin }), [state, insets, origin])
  const placement = useMemo(
    () => (anchorRect && size ? placeAnchored(anchorRect, size, options, env) : null),
    [anchorRect, size, options, env],
  )
  return { placement, anchorRect, size, maxWidth: placementBoundary(env).width - 20, onLayout }
}

/** `next`, or `prev` itself when nothing in it changed (no re-render). */
function sameState(prev: DeviceState, next: DeviceState): DeviceState {
  return prev.window.width === next.window.width && prev.window.height === next.window.height
    && prev.keyboardTop === next.keyboardTop && prev.rtl === next.rtl ? prev : next
}
