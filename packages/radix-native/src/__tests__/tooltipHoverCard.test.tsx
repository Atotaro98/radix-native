import React from 'react'
import { Text } from 'react-native'
import { fireEvent, screen } from '@testing-library/react-native'
import { renderWithTheme } from './helpers/render'
import { flat, type TestNode } from './helpers/queries'
import { FakeAnchor, layout } from './helpers/overlay'
import { Tooltip, clampArrow } from '../components/overlays/Tooltip'
import { HoverCard } from '../components/overlays/HoverCard'
import { Popover } from '../components/overlays/Popover'

const RECT = [150, 300, 100, 32] as const

describe('Tooltip (tooltip.css)', () => {
  it('long-press shows it above the trigger, centred, 4px + arrow away; lifting the finger hides it', () => {
    const onPress = jest.fn()
    renderWithTheme(<Tooltip content="Add to library" testID="tip"><FakeAnchor rect={RECT} onPress={onPress} /></Tooltip>)
    fireEvent(screen.getByTestId('trigger'), 'longPress')
    layout('tip', 120, 24)
    // top: 300 − 24 − (4 + 5); centred: 150 + 50 − 60
    expect(flat(screen.getByTestId('tip'))).toMatchObject({ top: 300 - 24 - 9, left: 140 })
    fireEvent(screen.getByTestId('trigger'), 'pressOut')
    expect(screen.queryByText('Add to library')).toBeNull()
  })

  it('a tap still presses the trigger and shows nothing', () => {
    const onPress = jest.fn()
    renderWithTheme(<Tooltip content="Add to library"><FakeAnchor rect={RECT} onPress={onPress} /></Tooltip>)
    fireEvent.press(screen.getByTestId('trigger'))
    expect(onPress).toHaveBeenCalled()
    expect(screen.queryByText('Add to library')).toBeNull()
  })

  it('a string content is the trigger accessibility hint', () => {
    renderWithTheme(<Tooltip content="Add to library"><FakeAnchor rect={RECT} /></Tooltip>)
    expect(screen.getByTestId('trigger').props.accessibilityHint).toBe('Add to library')
  })

  it('text is size 1 (12px) on gray-12', () => {
    renderWithTheme(<Tooltip content="Hi" defaultOpen testID="tip"><FakeAnchor rect={RECT} /></Tooltip>)
    expect(flat(screen.getByText('Hi', { includeHiddenElements: true })).fontSize).toBe(12)
  })
})

describe('HoverCard', () => {
  it('long-press opens it below the trigger, aligned to its start, 8px away', () => {
    renderWithTheme(
      <HoverCard.Root>
        <HoverCard.Trigger><FakeAnchor rect={RECT} /></HoverCard.Trigger>
        <HoverCard.Content testID="card"><Text>Preview</Text></HoverCard.Content>
      </HoverCard.Root>,
    )
    expect(screen.queryByText('Preview')).toBeNull()
    fireEvent(screen.getByTestId('trigger'), 'longPress')
    layout('card', 200, 100)
    expect(flat(screen.getByTestId('card'))).toMatchObject({ left: 150, top: 340 })
  })

  it('its shadow is --shadow-4, lighter than a Popover\'s --shadow-5', () => {
    const panelShadow = (id: string) => {
      const node = screen.getByTestId(id, { includeHiddenElements: true }) as unknown as TestNode
      const { shadowOpacity, shadowRadius, shadowOffset } = flat(node.findAll((n) => typeof n.type === 'string' && flat(n).shadowOpacity !== undefined)[0])
      return { shadowOpacity, shadowRadius, shadowOffset }
    }
    renderWithTheme(
      <>
        <HoverCard.Root defaultOpen>
          <HoverCard.Trigger><FakeAnchor rect={RECT} /></HoverCard.Trigger>
          <HoverCard.Content testID="card"><Text>Preview</Text></HoverCard.Content>
        </HoverCard.Root>
        <Popover.Root defaultOpen>
          <Popover.Trigger><FakeAnchor rect={RECT} /></Popover.Trigger>
          <Popover.Content testID="popover"><Text>Popover</Text></Popover.Content>
        </Popover.Root>
      </>,
    )
    expect(panelShadow('card')).toEqual({ shadowOpacity: 0.05, shadowRadius: 13, shadowOffset: { width: 0, height: 5 } })
    expect(panelShadow('popover')).toEqual({ shadowOpacity: 0.12, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } })
  })
})

describe('Tooltip arrow', () => {
  // edge 120, radius 4: the arrow's centre stays within [4 + 5, 120 − 4 − 5]
  it.each([[60, 60], [-30, 9], [200, 111]])('points at %p → drawn at %p', (at, expected) => {
    expect(clampArrow(at, 120, 4)).toBe(expected)
  })
  it('sits in the middle of an edge too short for it', () => {
    expect(clampArrow(3, 12, 4)).toBe(6)
  })
})
