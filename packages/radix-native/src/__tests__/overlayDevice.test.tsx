import React from 'react'
import { Keyboard, Modal, Pressable, Text } from 'react-native'
import { act, fireEvent, render, screen } from '@testing-library/react-native'
import { renderWithTheme } from './helpers/render'
import { flat } from './helpers/queries'
import { FakeAnchor, fakeDevice, layout, type WindowRect } from './helpers/overlay'
import { nativeDevice, OverlayDeviceContext } from '../components/internal/overlayDevice'
import { Popover } from '../components/overlays/Popover'
import { Dialog } from '../components/overlays/Dialog'
import { Theme } from '../theme/Theme'
import type { ThemeProps } from '../theme/theme.types'

type Fake = ReturnType<typeof fakeDevice>

/** A Popover (content 200 × 120) on an anchor whose window rect the test can move. */
function open(fake: Fake, rect: { current: WindowRect }, theme: Omit<ThemeProps, 'children'> = {}) {
  function Anchor(props: { ref?: React.Ref<unknown>; onPress?: () => void }) {
    React.useImperativeHandle(props.ref, () => ({ measureInWindow: (cb: (...r: number[]) => void) => cb(...rect.current) }))
    return <Pressable testID="trigger" onPress={props.onPress}><Text>Trigger</Text></Pressable>
  }
  // Around the Theme: the portal host that draws the content is the root Theme's
  render(
    <OverlayDeviceContext.Provider value={fake.device}>
      <Theme appearance="light" {...theme}>
        <Popover.Root>
          <Popover.Trigger><Anchor /></Popover.Trigger>
          <Popover.Content testID="content"><Text>Body</Text></Popover.Content>
        </Popover.Root>
      </Theme>
    </OverlayDeviceContext.Provider>,
  )
  fireEvent.press(screen.getByTestId('trigger'))
  layout('content', 200, 120)
}

const content = () => flat(screen.getByTestId('content', { includeHiddenElements: true }))

describe('an open Anchored overlay follows the device', () => {
  it('moves above its anchor when the keyboard covers the room below, and back when it hides', () => {
    const fake = fakeDevice()
    open(fake, { current: [40, 300, 90, 32] })
    expect(content().top).toBe(300 + 32 + 8)
    fake.showKeyboard(400)
    expect(content().top).toBe(300 - 8 - 120)
    fake.hideKeyboard()
    expect(content().top).toBe(300 + 32 + 8)
  })

  it('counts a keyboard that was already up when it opened', () => {
    const fake = fakeDevice({ keyboardTop: 400 })
    open(fake, { current: [40, 300, 90, 32] })
    expect(content().top).toBe(300 - 8 - 120)
  })

  it('measures its anchor again after a rotation and stays inside the new window', () => {
    const fake = fakeDevice()
    const rect = { current: [40, 300, 90, 32] as WindowRect }
    open(fake, rect)
    expect(content()).toMatchObject({ left: 40, top: 340 })
    // Landscape: the anchor moved toward the right edge, where 200px of content no longer fit
    rect.current = [700, 100, 90, 32]
    fake.rotate(800, 400)
    expect(content()).toMatchObject({ left: 800 - 10 - 200, top: 140 })
  })

  it("keeps clear of the Theme's safe area", () => {
    const fake = fakeDevice()
    open(fake, { current: [0, 300, 90, 32] }, { safeAreaInsets: { top: 0, right: 0, bottom: 0, left: 30 } })
    expect(content().left).toBe(30 + 10)
  })

  it('stops listening to the device once its exit has ended', () => {
    jest.useFakeTimers()
    const fake = fakeDevice()
    open(fake, { current: [40, 300, 90, 32] })
    expect(fake.watchers()).toBe(1)
    fireEvent(screen.getByTestId('content'), 'accessibilityEscape')
    act(() => { jest.advanceTimersByTime(500) })
    expect(fake.watchers()).toBe(0)
    jest.useRealTimers()
  })
})

describe('layers across portal hosts', () => {
  it('the back button closes a Popover open inside a Dialog first, then the Dialog', () => {
    const popover = jest.fn()
    const dialog = jest.fn()
    renderWithTheme(
      <Dialog.Root defaultOpen onOpenChange={dialog}>
        <Dialog.Content>
          <Popover.Root onOpenChange={popover}>
            <Popover.Trigger><FakeAnchor rect={[40, 100, 90, 32]} /></Popover.Trigger>
            <Popover.Content testID="content"><Text>Body</Text></Popover.Content>
          </Popover.Root>
        </Dialog.Content>
      </Dialog.Root>,
    )
    fireEvent.press(screen.getByTestId('trigger'))
    layout('content', 200, 120)
    const back = () => fireEvent(screen.UNSAFE_getByType(Modal), 'requestClose')

    back()
    expect(popover).toHaveBeenLastCalledWith(false)
    expect(dialog).not.toHaveBeenCalled()
    back()
    expect(dialog).toHaveBeenLastCalledWith(false)
  })
})

describe('nativeDevice (the React Native adapter)', () => {
  // React Native's own emitter: what the native side reports through
  const emitter = (Keyboard as unknown as { _emitter: { emit: (event: string, e: object) => void } })._emitter
  const emit = (event: string, screenY = 0) => act(() => {
    emitter.emit(event, { endCoordinates: { screenX: 0, screenY, width: 400, height: 300 } })
  })

  it('reads the keyboard as it is now, not as the last open overlay left it', () => {
    const stop = nativeDevice.subscribe(() => {})
    emit('keyboardDidShow', 400)
    expect(nativeDevice.read().keyboardTop).toBe(400)
    stop()
    // Hidden while no overlay was listening
    emit('keyboardDidHide')
    expect(nativeDevice.read().keyboardTop).toBeNull()
  })
})
