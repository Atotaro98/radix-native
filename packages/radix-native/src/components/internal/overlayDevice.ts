import { createContext, useContext } from 'react'
import { Dimensions, Keyboard } from 'react-native'
import { isRTL } from '../../utils/rtl'
import type { Size } from '../../utils/popper'

/** What the device reports to an open Anchored overlay, apart from what is measured on views. */
export interface DeviceState {
  window: Size
  /** The keyboard's top edge in the window while it is up, else null. */
  keyboardTop: number | null
  /** Right-to-left layout direction. */
  rtl: boolean
}

/**
 * Internal: the device as an Anchored overlay sees it — a seam, so Placement
 * can be driven through a rotation or the keyboard in tests. React Native is
 * the adapter the library runs on (`nativeDevice`); tests provide their own.
 */
export interface OverlayDevice {
  read: () => DeviceState
  /**
   * `changed` runs after the window was resized or the keyboard moved, once the
   * views have their new layout (a rotated screen, a view the keyboard pushed
   * up): read and measure again then. Returns the unsubscribe.
   */
  subscribe: (changed: () => void) => () => void
}

// Where React Native has no `Keyboard.metrics`: the keyboard's top as the events reported it to the
// overlays open right now. Forgotten when the last one closes — a hide nobody heard must not linger.
let lastKeyboardTop: number | null = null
let watchers = 0

export const nativeDevice: OverlayDevice = {
  read() {
    const { width, height } = Dimensions.get('window')
    // `Keyboard.metrics` also knows a keyboard that was up before the overlay opened; undefined: it is down
    const keyboardTop = typeof Keyboard.metrics === 'function' ? Keyboard.metrics()?.screenY ?? null : lastKeyboardTop
    return { window: { width, height }, keyboardTop, rtl: isRTL() }
  },
  subscribe(changed) {
    // After the frame: the anchor has its new layout by then
    const later = () => { requestAnimationFrame(changed) }
    const subs = [
      Dimensions.addEventListener('change', later),
      Keyboard.addListener('keyboardDidShow', (e) => { lastKeyboardTop = e.endCoordinates.screenY; later() }),
      Keyboard.addListener('keyboardDidHide', () => { lastKeyboardTop = null; later() }),
    ]
    watchers++
    return () => {
      subs.forEach((s) => s.remove())
      if (--watchers === 0) lastKeyboardTop = null
    }
  },
}

/** Internal: the device adapter in use. Only tests provide another one. */
export const OverlayDeviceContext = createContext<OverlayDevice>(nativeDevice)

export const useOverlayDevice = (): OverlayDevice => useContext(OverlayDeviceContext)
