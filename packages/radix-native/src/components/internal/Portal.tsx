import React, { createContext, useCallback, useContext, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { BackHandler, StyleSheet, View } from 'react-native'
import type { GestureResponderEvent } from 'react-native'
import { createLayerStack, type Layer } from '../../utils/overlayLayers'
import { useBridgedContexts } from './portalContext'

export type { Layer }

interface PortalHostValue {
  mount: (key: number, node: React.ReactNode) => void
  unmount: (key: number) => void
  addLayer: (layer: Layer) => () => void
  /** Where the host starts in the window: overlays are placed in window coordinates but drawn inside the host. */
  measureOrigin: (cb: (x: number, y: number) => void) => void
}

const PortalHostContext = createContext<PortalHostValue | null>(null)

export interface PortalHostHandle {
  /** Dismisses the top layer; false when there is none. A Modal overlay asks before closing itself. */
  dismissTop: () => boolean
}

/**
 * Internal: where portalled overlays draw — above `children`, filling the host.
 * The root Theme mounts one; every Modal overlay (Dialog, AlertDialog) mounts
 * its own inside its native window, so an Anchored overlay opened from a
 * Dialog draws above that Dialog.
 *
 * It also keeps the open layers (`utils/overlayLayers` has their rules): a
 * touch anywhere is seen in the capture phase and let through, like Radix's
 * pointer-down-outside; the root host gives the Android back button (Radix:
 * Escape) to the top layer.
 */
export const PortalHost = React.forwardRef<PortalHostHandle, { children?: React.ReactNode; handlesBack?: boolean }>(
  function PortalHost({ children, handlesBack = false }, ref) {
    const [nodes, setNodes] = useState<Map<number, React.ReactNode>>(() => new Map())
    const [layers] = useState(createLayerStack)

    const mount = useCallback((key: number, node: React.ReactNode) => {
      setNodes((prev) => new Map(prev).set(key, node))
    }, [])
    const unmount = useCallback((key: number) => {
      setNodes((prev) => {
        if (!prev.has(key)) return prev
        const next = new Map(prev)
        next.delete(key)
        return next
      })
    }, [])
    const addLayer = layers.add

    const root = useRef<React.ComponentRef<typeof View>>(null)
    const measureOrigin = useCallback((cb: (x: number, y: number) => void) => {
      const node = root.current
      if (node && typeof node.measureInWindow === 'function') node.measureInWindow((x, y) => cb(x || 0, y || 0))
    }, [])

    const dismissTop = layers.dismissTop
    useImperativeHandle(ref, () => ({ dismissTop }), [dismissTop])

    useEffect(() => {
      if (!handlesBack) return
      const sub = BackHandler.addEventListener('hardwareBackPress', dismissTop)
      return () => sub.remove()
    }, [handlesBack, dismissTop])

    // Capture phase: the layers see the touch; the host never claims it
    const onCapture = useCallback((e: GestureResponderEvent) => {
      layers.touch(e.nativeEvent.pageX, e.nativeEvent.pageY)
      return false
    }, [layers])

    const value = useMemo(() => ({ mount, unmount, addLayer, measureOrigin }), [mount, unmount, addLayer, measureOrigin])

    return (
      <PortalHostContext.Provider value={value}>
        <View ref={root} collapsable={false} style={{ flex: 1 }} onStartShouldSetResponderCapture={onCapture}>
          {children}
          {nodes.size > 0 ? (
            <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
              {Array.from(nodes.entries()).map(([key, node]) => (
                <React.Fragment key={key}>{node}</React.Fragment>
              ))}
            </View>
          ) : null}
        </View>
      </PortalHostContext.Provider>
    )
  },
)

export function usePortalHost(): PortalHostValue | null {
  return useContext(PortalHostContext)
}

let nextKey = 0

/**
 * Internal: renders `children` in the nearest PortalHost. The content keeps
 * the bridged contexts where the Portal sits in the tree, not the host's: the
 * Theme (Radix Themes' `Portal → Theme asChild`) and the state of the
 * components around it (see `portalContext`), as `createPortal` does on the web.
 */
export function Portal({ children }: { children?: React.ReactNode }) {
  const host = useContext(PortalHostContext)
  const bridge = useBridgedContexts()
  const key = useRef(nextKey++).current
  const node = bridge(children)

  useLayoutEffect(() => {
    if (!host) return
    host.mount(key, node)
  }, [host, key, node])
  useLayoutEffect(() => () => host?.unmount(key), [host, key])

  // No host (outside a Theme): render in place
  return host ? null : <>{children}</>
}
