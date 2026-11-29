import React from 'react'
import { Text } from 'react-native'
import { fireEvent, screen } from '@testing-library/react-native'
import { renderWithTheme } from './helpers/render'
import { flat, type TestNode } from './helpers/queries'
import { layout, measureAs, settleExits } from './helpers/overlay'
import { Select } from '../components/forms/Select'
import { Theme } from '../theme/Theme'
import { slate } from '../tokens/colors'
import { AccessibleIcon } from '../components/utilities/AccessibleIcon'

/** Items inside a component of their own, like Radix's playground SelectItemsDemo. */
function Fruits() {
  return (
    <Select.Group>
      <Select.Label>Fruits</Select.Label>
      <Select.Item value="apple" testID="apple">Apple</Select.Item>
      <Select.Item value="orange" testID="orange">Orange</Select.Item>
      <Select.Item value="grape" disabled testID="grape">Grape</Select.Item>
    </Select.Group>
  )
}

function Example(props: Partial<React.ComponentProps<typeof Select.Root>> & { position?: 'item-aligned' | 'popper'; variant?: 'surface' | 'classic' | 'soft' | 'ghost' }) {
  const { position, variant, ...root } = props
  return (
    <Select.Root {...root}>
      <Select.Trigger testID="trigger" variant={variant} placeholder="Pick a fruit" />
      <Select.Content testID="content" position={position}>
        <Fruits />
      </Select.Content>
    </Select.Root>
  )
}

settleExits()

describe('Select (select.css)', () => {
  it('shows the placeholder, then the selected item text before the list ever opened (items in a component of their own)', () => {
    const { unmount } = renderWithTheme(<Example />)
    expect(screen.getByText('Pick a fruit')).toBeTruthy()
    unmount()
    renderWithTheme(<Example defaultValue="orange" />)
    expect(screen.getByTestId('trigger').props.accessibilityValue).toEqual({ text: 'Orange' })
  })

  it.each([[1, 24], [2, 32], [3, 40]] as const)('size %i trigger is %ipx tall', (size, height) => {
    renderWithTheme(<Example size={size} />)
    expect(flat(screen.getByTestId('trigger')).height).toBe(height)
  })

  it('opens from the trigger, selects an item, closes', () => {
    const onValueChange = jest.fn()
    renderWithTheme(<Example onValueChange={onValueChange} />)
    fireEvent.press(screen.getByTestId('trigger'))
    expect(screen.getByTestId('trigger').props.accessibilityState).toMatchObject({ expanded: true })
    fireEvent.press(screen.getByTestId('orange', { includeHiddenElements: true }))
    expect(onValueChange).toHaveBeenCalledWith('orange')
    expect(screen.getByTestId('trigger').props.accessibilityState).toMatchObject({ expanded: false })
  })

  it('a disabled item cannot be chosen', () => {
    const onValueChange = jest.fn()
    renderWithTheme(<Example defaultOpen onValueChange={onValueChange} />)
    fireEvent.press(screen.getByTestId('grape', { includeHiddenElements: true }))
    expect(onValueChange).not.toHaveBeenCalled()
  })

  it('every item reserves the gutter on both sides (size 2: 24px) and the selected one is marked', () => {
    renderWithTheme(<Example defaultOpen defaultValue="apple" />)
    expect(flat(screen.getByTestId('orange', { includeHiddenElements: true }))).toMatchObject({ paddingLeft: 24, paddingRight: 24, height: 32 })
    expect(screen.getByTestId('apple', { includeHiddenElements: true }).props.accessibilityState).toMatchObject({ selected: true })
  })

  it('ghost trigger: no fixed height, padding offset by negative margins', () => {
    renderWithTheme(<Example variant="ghost" />)
    expect(flat(screen.getByTestId('trigger'))).toMatchObject({ paddingVertical: 4, marginVertical: -4, marginHorizontal: -8 })
    expect(flat(screen.getByTestId('trigger')).height).toBeUndefined()
  })

  it.each([[1, 9], [2, 9], [3, 11]] as const)('size %i chevron is %ipx, not scaled (.rt-SelectIcon)', (size, icon) => {
    renderWithTheme(<Example size={size} />, { scaling: '110%' })
    const trigger = screen.getByTestId('trigger') as unknown as TestNode
    // The chevron's box is the trigger's only square View
    const squares = trigger.findAll((n) => typeof n.type === 'string' && n !== trigger && flat(n).width !== undefined && flat(n).width === flat(n).height)
    expect(flat(squares[0]).width).toBe(icon)
  })

  it('a disabled trigger keeps the placeholder color (gray-a10)', () => {
    renderWithTheme(<Example disabled />)
    expect(flat(screen.getByText('Pick a fruit')).color).toBe(slate.light.a10)
  })

  it('item-aligned content has no animation: hidden until placed, gone as soon as it closes', () => {
    renderWithTheme(<Example defaultValue="apple" />)
    measureTrigger()
    fireEvent.press(screen.getByTestId('trigger'))
    expect(flat(screen.getByTestId('content', { includeHiddenElements: true })).opacity).toBe(0)
    layoutContent(200, 140)
    fireEvent.press(screen.getByTestId('orange', { includeHiddenElements: true }))
    expect(screen.queryByTestId('content', { includeHiddenElements: true })).toBeNull()
  })

  it('popper content keeps the .rt-PopperContent animation: still mounted while it exits', () => {
    renderWithTheme(<Example defaultValue="apple" position="popper" />)
    measureTrigger()
    fireEvent.press(screen.getByTestId('trigger'))
    layoutContent(200, 140)
    fireEvent.press(screen.getByTestId('orange', { includeHiddenElements: true }))
    expect(screen.queryByTestId('content', { includeHiddenElements: true })).not.toBeNull()
  })

  it('stays hidden until the trigger has been measured', () => {
    renderWithTheme(<Example defaultOpen position="popper" />)
    layoutContent(120, 140)
    expect(flat(screen.getByTestId('content', { includeHiddenElements: true })).opacity).toBe(0)
  })

  it('item-aligned: the selected item sits over the trigger, counting the label and separator above it', () => {
    renderWithTheme(
      <Select.Root defaultValue="b">
        <Select.Trigger testID="trigger" />
        <Select.Content testID="content">
          <Select.Label>Group</Select.Label>
          <Select.Item value="a">A</Select.Item>
          <Select.Separator />
          <Select.Item value="b">B</Select.Item>
        </Select.Content>
      </Select.Root>,
    )
    measureTrigger()
    fireEvent.press(screen.getByTestId('trigger'))
    layoutContent(200, 200)
    // y: trigger centre (416) − (padding 8 + label 32 + separator 1 + 2 × 8 + item 32 + half an item 16)
    expect(flat(screen.getByTestId('content'))).toMatchObject({ top: 416 - (8 + 32 + 17 + 32 + 16) })
    // x: trigger x + its padding-x − content padding − gutter
    expect(flat(screen.getByTestId('content')).left).toBe(40 + 12 - 8 - 24)
  })

  it('item-aligned counts the space-2 above a label that directly follows an item, not above a group\'s first label', () => {
    renderWithTheme(
      <Select.Root defaultValue="c">
        <Select.Trigger testID="trigger" />
        <Select.Content testID="content">
          <Select.Item value="a">A</Select.Item>
          <Select.Label>After an item</Select.Label>
          <Select.Item value="b">B</Select.Item>
          <Select.Group>
            <Select.Label>First in its group</Select.Label>
            <Select.Item value="c">C</Select.Item>
          </Select.Group>
        </Select.Content>
      </Select.Root>,
    )
    measureTrigger()
    fireEvent.press(screen.getByTestId('trigger'))
    layoutContent(200, 300)
    // padding 8 + item 32 + (space-2 8 + label 32) + item 32 + label 32 + half an item 16
    expect(flat(screen.getByTestId('content'))).toMatchObject({ top: 416 - (8 + 32 + 40 + 32 + 32 + 16) })
  })

  it('item-aligned counts a row that appeared later where it sits, above the selected item', () => {
    const tree = (more: boolean) => (
      <Select.Root defaultValue="b">
        <Select.Trigger testID="trigger" />
        <Select.Content testID="content">
          {more ? <Select.Item value="a">A</Select.Item> : null}
          <Select.Item value="b">B</Select.Item>
        </Select.Content>
      </Select.Root>
    )
    const { rerender } = renderWithTheme(tree(false))
    rerender(<Theme appearance="light">{tree(true)}</Theme>)
    measureTrigger()
    fireEvent.press(screen.getByTestId('trigger'))
    layoutContent(200, 200)
    // The new first row pushes the selected one down by an item: padding 8 + item 32 + half an item 16
    expect(flat(screen.getByTestId('content'))).toMatchObject({ top: 416 - (8 + 32 + 16) })
  })

  it('item-aligned keeps a per-side collisionPadding', () => {
    renderWithTheme(
      <Select.Root defaultValue="a">
        <Select.Trigger testID="trigger" />
        <Select.Content testID="content" collisionPadding={{ left: 60 }}>
          <Select.Item value="a">A</Select.Item>
        </Select.Content>
      </Select.Root>,
    )
    measureTrigger()
    fireEvent.press(screen.getByTestId('trigger'))
    layoutContent(200, 100)
    expect(flat(screen.getByTestId('content')).left).toBe(60)
  })

  it('shows the selected item text when it is written in several pieces (`Option {name}`)', () => {
    const name = 'B'
    renderWithTheme(
      <Select.Root defaultValue="b">
        <Select.Trigger testID="trigger" />
        <Select.Content>
          <Select.Item value="a">Option A</Select.Item>
          <Select.Item value="b">Option {name}</Select.Item>
        </Select.Content>
      </Select.Root>,
    )
    // One text, not loose strings inside the trigger (React Native throws on those)
    expect(screen.getByText('Option B')).toBeTruthy()
    expect(screen.getByTestId('trigger').props.accessibilityValue).toEqual({ text: 'Option B' })
  })

  it('an item is named by its AccessibleIcon label', () => {
    renderWithTheme(
      <Select.Root defaultOpen>
        <Select.Trigger testID="trigger" />
        <Select.Content testID="content">
          <Select.Item value="a" testID="a"><AccessibleIcon label="Apple"><Text>🍎</Text></AccessibleIcon></Select.Item>
        </Select.Content>
      </Select.Root>,
    )
    expect(screen.getByTestId('a', { includeHiddenElements: true }).props.accessibilityLabel).toBe('Apple')
  })
})

/** The trigger's window rect: x 40, y 400, 160 × 32. */
const measureTrigger = () => measureAs('trigger', [40, 400, 160, 32])
const layoutContent = (width: number, height: number) => layout('content', width, height)
