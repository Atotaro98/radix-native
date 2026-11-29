import React, { useImperativeHandle } from 'react'
import { I18nManager, Pressable, Text } from 'react-native'
import type { GestureResponderEvent } from 'react-native'
import { act, fireEvent, screen } from '@testing-library/react-native'
import type { DeviceState, OverlayDevice } from '../../components/internal/overlayDevice'

/** A window rect as `measureInWindow` reports it: x, y, width, height. */
export type WindowRect = readonly [x: number, y: number, width: number, height: number]

type Handlers = {
  onPress?: (e: GestureResponderEvent) => void
  onLongPress?: (e: GestureResponderEvent) => void
  onPressOut?: (e: GestureResponderEvent) => void
}

/**
 * A trigger (testID `trigger`) that reports a fixed window rect, as a host
 * component would: the anchor of an Anchored overlay under test.
 */
export function FakeAnchor({ rect, label = 'Trigger', ref, ...rest }: Handlers & {
  rect: WindowRect
  label?: string
  ref?: React.Ref<unknown>
  accessibilityHint?: string
}) {
  useImperativeHandle(ref, () => ({ measureInWindow: (cb: (...r: number[]) => void) => cb(...rect) }))
  return <Pressable testID="trigger" {...rest}><Text>{label}</Text></Pressable>
}

/** Makes the library's own pressable with this testID (a Select trigger) report `rect` as its window rect. */
export function measureAs(testID: string, rect: WindowRect) {
  type Measure = (cb: (...r: number[]) => void) => void
  type Up = { instance: { measureInWindow?: Measure } | null; parent: Up | null }
  // The mocked native View (a class instance) behind the host element
  let node: Up | null = screen.getByTestId(testID) as unknown as Up
  while (node && typeof node.instance?.measureInWindow !== 'function') node = node.parent
  if (!node?.instance) throw new Error(`no native View behind ${testID}`)
  node.instance.measureInWindow = (cb) => cb(...rect)
}

/** Reports the measured size of an overlay's content (hidden until then), so it gets placed. */
export const layout = (testID: string, width: number, height: number) => act(() => {
  fireEvent(screen.getByTestId(testID, { includeHiddenElements: true }), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width, height } } })
})

/** A touch at a window point as the portal host above `testID` sees it in the capture phase (outside-touch dismissal). */
export function touchWindow(testID: string, x: number, y: number) {
  let host = screen.getByTestId(testID).parent
  while (host && typeof host.props.onStartShouldSetResponderCapture !== 'function') host = host.parent
  if (!host) throw new Error('no portal host')
  const capture = host.props.onStartShouldSetResponderCapture as (e: unknown) => boolean
  act(() => { capture({ nativeEvent: { pageX: x, pageY: y } }) })
}

/** Switches the app's layout direction; call `setRTL(false)` in `afterEach`. */
export const setRTL = (rtl: boolean) => {
  Object.defineProperty(I18nManager, 'isRTL', { configurable: true, get: () => rtl })
  Object.defineProperty(I18nManager, 'doLeftAndRightSwapInRTL', { configurable: true, get: () => true })
}

/**
 * The device adapter for tests: provide it with `OverlayDeviceContext.Provider`
 * and drive it — `rotate`, `showKeyboard`, `hideKeyboard` tell the open
 * Anchored overlays the device changed, as React Native does after the frame.
 */
export function fakeDevice(initial: Partial<DeviceState> = {}) {
  let state: DeviceState = { window: { width: 400, height: 800 }, keyboardTop: null, rtl: false, ...initial }
  const listeners = new Set<() => void>()
  const change = (next: Partial<DeviceState>) => act(() => {
    state = { ...state, ...next }
    listeners.forEach((changed) => changed())
  })
  const device: OverlayDevice = {
    read: () => state,
    subscribe: (changed) => {
      listeners.add(changed)
      return () => { listeners.delete(changed) }
    },
  }
  return {
    device,
    rotate: (width: number, height: number) => change({ window: { width, height } }),
    showKeyboard: (top: number) => change({ keyboardTop: top }),
    hideKeyboard: () => change({ keyboardTop: null }),
    /** How many open overlays are listening. */
    watchers: () => listeners.size,
  }
}

/**
 * Call at the top of a suite that closes overlays: the exit animation of a
 * closed overlay ends on a timer, after the test's own `act`. This runs the
 * suite on fake timers and ends the pending exits inside `act` after each test.
 */
export function settleExits() {
  beforeEach(() => { jest.useFakeTimers() })
  afterEach(() => {
    act(() => { jest.runOnlyPendingTimers() })
    jest.useRealTimers()
  })
}
