import React, { useState } from 'react'
import { Text, View } from 'react-native'
import { fireEvent, screen } from '@testing-library/react-native'
import { renderWithTheme } from './helpers/render'
import { flat, type TestNode } from './helpers/queries'
import { FakeAnchor, layout, measureAs, settleExits } from './helpers/overlay'
import { red, slate } from '../tokens/colors'
import { DropdownMenu } from '../components/overlays/DropdownMenu'
import { ContextMenu } from '../components/overlays/ContextMenu'
import { AccessibleIcon } from '../components/utilities/AccessibleIcon'

const RECT = [20, 100, 80, 32] as const

function Example({ onEdit, onOpenChange }: { onEdit?: () => void; onOpenChange?: (o: boolean) => void }) {
  const [bookmarks, setBookmarks] = useState(true)
  const [person, setPerson] = useState('pedro')
  return (
    <DropdownMenu.Root onOpenChange={onOpenChange}>
      <DropdownMenu.Trigger><FakeAnchor rect={RECT} /></DropdownMenu.Trigger>
      <DropdownMenu.Content testID="content">
        <DropdownMenu.Item shortcut="⌘ E" onSelect={onEdit} testID="edit">Edit</DropdownMenu.Item>
        <DropdownMenu.Item onSelect={(e) => e.preventDefault()} testID="keep">Keep open</DropdownMenu.Item>
        <DropdownMenu.Item disabled testID="disabled">Disabled</DropdownMenu.Item>
        <DropdownMenu.Separator />
        <DropdownMenu.CheckboxItem checked={bookmarks} onCheckedChange={setBookmarks} testID="bookmarks">Show bookmarks</DropdownMenu.CheckboxItem>
        <DropdownMenu.Label>People</DropdownMenu.Label>
        <DropdownMenu.RadioGroup value={person} onValueChange={setPerson}>
          <DropdownMenu.RadioItem value="pedro" testID="pedro">Pedro</DropdownMenu.RadioItem>
          <DropdownMenu.RadioItem value="colm" testID="colm">Colm</DropdownMenu.RadioItem>
        </DropdownMenu.RadioGroup>
        <DropdownMenu.Sub>
          <DropdownMenu.SubTrigger testID="more">More</DropdownMenu.SubTrigger>
          <DropdownMenu.SubContent testID="sub">
            <DropdownMenu.Item testID="archive">Archive</DropdownMenu.Item>
          </DropdownMenu.SubContent>
        </DropdownMenu.Sub>
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  )
}

const open = () => {
  fireEvent.press(screen.getByTestId('trigger'))
  layout('content', 220, 300)
}
const row = (id: string) => screen.getByTestId(id, { includeHiddenElements: true })

settleExits()

describe('DropdownMenu (base-menu.css)', () => {
  it('opens below the trigger, aligned to its start, 4px away', () => {
    renderWithTheme(<Example />)
    open()
    expect(flat(screen.getByTestId('content'))).toMatchObject({ left: 20, top: 100 + 32 + 4 })
  })

  it('selecting an item calls onSelect and closes the menu', () => {
    const onEdit = jest.fn()
    const onOpenChange = jest.fn()
    renderWithTheme(<Example onEdit={onEdit} onOpenChange={onOpenChange} />)
    open()
    fireEvent.press(row('edit'))
    expect(onEdit).toHaveBeenCalled()
    expect(onOpenChange).toHaveBeenLastCalledWith(false)
  })

  it('preventDefault keeps the menu open', () => {
    const onOpenChange = jest.fn()
    renderWithTheme(<Example onOpenChange={onOpenChange} />)
    open()
    fireEvent.press(row('keep'))
    expect(onOpenChange).toHaveBeenLastCalledWith(true)
  })

  it('every row reserves the indicator gutter when the content has checkbox / radio items (size 2: 24px)', () => {
    renderWithTheme(<Example />)
    open()
    expect(flat(row('edit')).paddingLeft).toBe(24)
    expect(row('bookmarks').props.accessibilityState).toMatchObject({ checked: true })
    expect(row('pedro').props.accessibilityState).toMatchObject({ checked: true })
  })

  it('checkbox and radio items update their values (and close)', () => {
    renderWithTheme(<Example />)
    open()
    fireEvent.press(row('colm'))
    open()
    expect(row('colm').props.accessibilityState).toMatchObject({ checked: true })
    fireEvent.press(row('bookmarks'))
    open()
    expect(row('bookmarks').props.accessibilityState).toMatchObject({ checked: false })
  })

  it('size 2 rows are 32px tall; size 1 rows 24px with an 8px left padding when there is no gutter', () => {
    renderWithTheme(
      <DropdownMenu.Root defaultOpen>
        <DropdownMenu.Trigger><FakeAnchor rect={RECT} /></DropdownMenu.Trigger>
        <DropdownMenu.Content size={1}><DropdownMenu.Item testID="a">A</DropdownMenu.Item></DropdownMenu.Content>
      </DropdownMenu.Root>,
    )
    expect(flat(row('a'))).toMatchObject({ height: 24, paddingLeft: 8 })
  })

  it('a label directly after an item sits space-2 below it; after anything else, or first in its group, it does not', () => {
    renderWithTheme(
      <DropdownMenu.Root defaultOpen>
        <DropdownMenu.Trigger><FakeAnchor rect={RECT} /></DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item>A</DropdownMenu.Item>
          <DropdownMenu.Label>After an item</DropdownMenu.Label>
          <DropdownMenu.Separator />
          <DropdownMenu.Label>After a separator</DropdownMenu.Label>
          <DropdownMenu.Item>B</DropdownMenu.Item>
          <DropdownMenu.Group>
            <DropdownMenu.Label>First in its group</DropdownMenu.Label>
            <>
              <DropdownMenu.Item>C</DropdownMenu.Item>
              <DropdownMenu.Label>After an item in a fragment</DropdownMenu.Label>
            </>
          </DropdownMenu.Group>
        </DropdownMenu.Content>
      </DropdownMenu.Root>,
    )
    const marginTop = (text: string) => {
      let node = screen.getByText(text, { includeHiddenElements: true }).parent
      while (node && flat(node).height === undefined) node = node.parent
      return flat(node!).marginTop
    }
    expect(marginTop('After an item')).toBe(8)
    expect(marginTop('After a separator')).toBe(0)
    expect(marginTop('First in its group')).toBe(0)
    expect(marginTop('After an item in a fragment')).toBe(8)
  })

  it('a SubTrigger opens its sub-menu without closing the menu', () => {
    const onOpenChange = jest.fn()
    renderWithTheme(<Example onOpenChange={onOpenChange} />)
    open()
    fireEvent.press(row('more'))
    expect(onOpenChange).toHaveBeenLastCalledWith(true)
    expect(row('archive')).toBeTruthy()
    expect(row('more').props.accessibilityState).toMatchObject({ expanded: true })
  })

  it('radio items in a sub-menu keep their RadioGroup: its context crosses the portal', () => {
    function Nested() {
      const [person, setPerson] = useState('pedro')
      return (
        <DropdownMenu.Root>
          <DropdownMenu.Trigger><FakeAnchor rect={RECT} /></DropdownMenu.Trigger>
          <DropdownMenu.Content testID="content">
            <DropdownMenu.RadioGroup value={person} onValueChange={setPerson}>
              <DropdownMenu.Sub defaultOpen>
                <DropdownMenu.SubTrigger testID="more">People</DropdownMenu.SubTrigger>
                <DropdownMenu.SubContent testID="sub">
                  <DropdownMenu.RadioItem value="pedro" testID="pedro">Pedro</DropdownMenu.RadioItem>
                  <DropdownMenu.RadioItem value="colm" testID="colm">Colm</DropdownMenu.RadioItem>
                </DropdownMenu.SubContent>
              </DropdownMenu.Sub>
            </DropdownMenu.RadioGroup>
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      )
    }
    renderWithTheme(<Nested />)
    open()
    expect(row('pedro').props.accessibilityState).toMatchObject({ checked: true })
    fireEvent.press(row('colm'))
    open()
    expect(row('colm').props.accessibilityState).toMatchObject({ checked: true })
    expect(row('pedro').props.accessibilityState).toMatchObject({ checked: false })
  })

  it('a row is named by its AccessibleIcon label and reads adjacent text as one label', () => {
    renderWithTheme(
      <DropdownMenu.Root defaultOpen>
        <DropdownMenu.Trigger><FakeAnchor rect={RECT} /></DropdownMenu.Trigger>
        <DropdownMenu.Content testID="content">
          <DropdownMenu.Item testID="share">Share <AccessibleIcon label="by email"><View /></AccessibleIcon></DropdownMenu.Item>
          <DropdownMenu.Item testID="greet">Hello {'Ana'}</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Root>,
    )
    expect(row('share').props.accessibilityLabel).toBe('Share by email')
    expect(screen.getByText('Hello Ana', { includeHiddenElements: true })).toBeTruthy()
  })

  it('reserves the indicator gutter when the checkbox item sits in a component of its own', () => {
    function Bookmarks() {
      return <DropdownMenu.CheckboxItem checked testID="bookmarks">Show bookmarks</DropdownMenu.CheckboxItem>
    }
    renderWithTheme(
      <DropdownMenu.Root>
        <DropdownMenu.Trigger><FakeAnchor rect={RECT} /></DropdownMenu.Trigger>
        <DropdownMenu.Content testID="content">
          <DropdownMenu.Item testID="edit">Edit</DropdownMenu.Item>
          <Bookmarks />
        </DropdownMenu.Content>
      </DropdownMenu.Root>,
    )
    open()
    // size 2: the 24px gutter instead of the 12px padding-x, on every row
    expect(flat(row('edit')).paddingLeft).toBe(24)
    expect(flat(row('bookmarks')).paddingLeft).toBe(24)
  })

  it('a Trigger outside its Root names its own component', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => renderWithTheme(<DropdownMenu.Trigger><FakeAnchor rect={RECT} /></DropdownMenu.Trigger>))
      .toThrow('DropdownMenu.Trigger must be used within DropdownMenu.Root')
    expect(() => renderWithTheme(<ContextMenu.Trigger><Text>Area</Text></ContextMenu.Trigger>))
      .toThrow('ContextMenu.Trigger must be used within ContextMenu.Root')
    jest.restoreAllMocks()
  })

  it('while closing, the menu no longer takes touches (no backdrop, pointerEvents none)', () => {
    renderWithTheme(<Example />)
    open()
    fireEvent.press(row('edit'))
    const content = screen.queryByTestId('content', { includeHiddenElements: true })
    expect(screen.queryByTestId('content-backdrop', { includeHiddenElements: true })).toBeNull()
    // still mounted for its exit animation
    expect(content).not.toBeNull()
    let layer = content!.parent
    while (layer && layer.props.pointerEvents === undefined) layer = layer.parent
    expect(layer?.props.pointerEvents).toBe('none')
  })

  describe('color (.rt-BaseMenuItem[data-accent-color])', () => {
    const Colored = ({ highContrast }: { highContrast?: boolean }) => (
      <DropdownMenu.Root defaultOpen>
        <DropdownMenu.Trigger><FakeAnchor rect={RECT} /></DropdownMenu.Trigger>
        <DropdownMenu.Content testID="content" color="red" highContrast={highContrast}>
          <DropdownMenu.Item testID="plain">Plain</DropdownMenu.Item>
          <DropdownMenu.Item testID="own" color="red">Own</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Root>
    )
    const textColor = (label: string) => flat(screen.getByText(label, { includeHiddenElements: true })).color

    it('a Content color leaves the items gray-12; only an item with its own color is accent-a11', () => {
      renderWithTheme(<Colored />)
      expect(textColor('Plain')).toBe(slate.light[12])
      expect(textColor('Own')).toBe(red.light.a11)
    })

    it('the Content color is the accent of the highlight', () => {
      renderWithTheme(<Colored />)
      fireEvent(row('plain'), 'pressIn')
      expect(flat(row('plain')).backgroundColor).toBe(red.light[9])
    })

    it('high contrast highlights with accent-12 / accent-1, except an item with its own color (accent-9)', () => {
      renderWithTheme(<Colored highContrast />)
      fireEvent(row('plain'), 'pressIn')
      fireEvent(row('own'), 'pressIn')
      expect(flat(row('plain')).backgroundColor).toBe(red.light[12])
      expect(textColor('Plain')).toBe(red.light[1])
      expect(flat(row('own')).backgroundColor).toBe(red.light[9])
    })
  })

  describe('SubTrigger', () => {
    const WithSub = ({ disabled }: { disabled?: boolean }) => (
      <DropdownMenu.Root defaultOpen>
        <DropdownMenu.Trigger><FakeAnchor rect={RECT} /></DropdownMenu.Trigger>
        <DropdownMenu.Content testID="content">
          <DropdownMenu.Sub>
            <DropdownMenu.SubTrigger testID="more" disabled={disabled}>More</DropdownMenu.SubTrigger>
            <DropdownMenu.SubContent testID="sub"><DropdownMenu.Item>Archive</DropdownMenu.Item></DropdownMenu.SubContent>
          </DropdownMenu.Sub>
        </DropdownMenu.Content>
      </DropdownMenu.Root>
    )

    it('its chevron stays gray-12 when disabled (.rt-BaseMenuSubTriggerIcon), the text gray-a8', () => {
      renderWithTheme(<WithSub disabled />)
      const chevron = (row('more') as unknown as TestNode).findAll((n) => typeof n.type === 'string' && flat(n).borderTopWidth !== undefined)[0]
      expect(flat(chevron).borderColor).toBe(slate.light[12])
      expect(flat(screen.getByText('More', { includeHiddenElements: true })).color).toBe(slate.light.a8)
    })

    it('the sub-menu sits 1px to its right, −4 × size above it whatever the scaling', () => {
      renderWithTheme(<WithSub />, { scaling: '110%' })
      measureAs('more', [40, 200, 180, 35])
      fireEvent.press(row('more'))
      layout('sub', 160, 100)
      expect(flat(screen.getByTestId('sub', { includeHiddenElements: true }))).toMatchObject({ left: 40 + 180 + 1, top: 200 - 8 })
    })
  })

  it('a disabled item does nothing', () => {
    const onOpenChange = jest.fn()
    renderWithTheme(<Example onOpenChange={onOpenChange} />)
    open()
    fireEvent.press(row('disabled'))
    expect(onOpenChange).toHaveBeenLastCalledWith(true)
  })
})

describe('ContextMenu', () => {
  it('a long-press opens it at the touch point, to the right, first item at the finger', () => {
    renderWithTheme(
      <ContextMenu.Root>
        <ContextMenu.Trigger testID="area"><Text>Right-click here</Text></ContextMenu.Trigger>
        <ContextMenu.Content testID="content"><ContextMenu.Item>Edit</ContextMenu.Item></ContextMenu.Content>
      </ContextMenu.Root>,
    )
    fireEvent(screen.getByTestId('area'), 'longPress', { nativeEvent: { pageX: 120, pageY: 200 } })
    layout('content', 160, 100)
    // right / start / sideOffset 2 / alignOffset −4·2
    expect(flat(screen.getByTestId('content'))).toMatchObject({ left: 122, top: 192 })
  })
})
