import React from 'react'
import { StyleSheet, Text as RNText } from 'react-native'
import { act, renderHook, screen } from '@testing-library/react-native'
import { Theme, Spinner, Skeleton, Grid, Box, Flex, Progress, Text } from '../index'
import { useControllableState } from '../hooks/useControllableState'
import { renderWithTheme } from './helpers/render'

describe('loading toggles (rules of hooks)', () => {
  const themed = (ui: React.ReactElement) => <Theme appearance="light">{ui}</Theme>

  it('Spinner can switch loading on and off', () => {
    const { rerender } = renderWithTheme(<Spinner loading><RNText>done</RNText></Spinner>)
    expect(screen.getByLabelText('Loading')).toBeTruthy()
    expect(() => rerender(themed(<Spinner loading={false}><RNText>done</RNText></Spinner>))).not.toThrow()
    expect(screen.getByText('done')).toBeTruthy()
    expect(() => rerender(themed(<Spinner loading><RNText>done</RNText></Spinner>))).not.toThrow()
    expect(screen.getByLabelText('Loading')).toBeTruthy()
  })

  // spinner.tsx: children stay laid out (`visibility: hidden`, `aria-hidden`), the spinner centred over them
  it('Spinner keeps its children’s box while loading, hidden from screen readers too', () => {
    renderWithTheme(<Spinner loading testID="s"><RNText>done</RNText></Spinner>)
    expect(screen.queryByText('done')).toBeNull()
    const done = screen.getByText('done', { includeHiddenElements: true })
    let box = done.parent
    while (box && box.props.accessibilityElementsHidden !== true) box = box.parent
    expect(box!.props).toMatchObject({ importantForAccessibility: 'no-hide-descendants', pointerEvents: 'none' })
    expect(StyleSheet.flatten(box!.props.style).opacity).toBe(0)
    let overlay = screen.getByTestId('s').parent
    while (overlay && StyleSheet.flatten(overlay.props.style)?.position !== 'absolute') overlay = overlay.parent
    expect(StyleSheet.flatten(overlay!.props.style)).toMatchObject({ top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' })
  })

  it('Spinner alone is just the spinner', () => {
    renderWithTheme(<Spinner testID="s" />)
    expect(StyleSheet.flatten(screen.getByTestId('s').parent?.props.style)?.position).not.toBe('absolute')
  })

  it('Spinner takes children written as text', () => {
    expect(() => renderWithTheme(<Spinner loading>done</Spinner>)).not.toThrow()
  })

  it('Skeleton can switch loading on and off', () => {
    const { rerender } = renderWithTheme(<Skeleton loading><Text>content</Text></Skeleton>)
    expect(() => rerender(themed(<Skeleton loading={false}><Text>content</Text></Skeleton>))).not.toThrow()
    expect(() => rerender(themed(<Skeleton loading><Text>content</Text></Skeleton>))).not.toThrow()
  })
})

describe('Skeleton plain text', () => {
  // The hidden text sizes the placeholder, so it must render like the text it stands in for.
  const hidden = (text: string) => screen.getByText(text, { includeHiddenElements: true })
  const fontSize = (text: string) => StyleSheet.flatten(hidden(text).props.style)?.fontSize

  it('alone, it has the Text style of a standalone Text', () => {
    renderWithTheme(<><Skeleton>Lorem</Skeleton><Text>Ipsum</Text></>)
    expect(fontSize('Lorem')).toBeDefined()
    expect(fontSize('Lorem')).toBe(fontSize('Ipsum'))
  })

  // Radix: the skeleton's text inherits the surrounding font size
  it('inside a Text, it takes that Text\'s size', () => {
    renderWithTheme(<Text size={5}>Hi <Skeleton>Lorem</Skeleton></Text>)
    expect(fontSize('Lorem')).toBe(20)
  })

  it('it follows the Theme\'s Font scaling cap', () => {
    renderWithTheme(<Skeleton>Lorem</Skeleton>, { maxFontSizeMultiplier: 1.5 })
    expect(hidden('Lorem').props.maxFontSizeMultiplier).toBe(1.5)
  })
})

describe('Grid', () => {
  it('groups children into rows of `columns`, padding the last row', () => {
    renderWithTheme(
      <Grid columns={3} gap={2} testID="grid">
        {['a', 'b', 'c', 'd'].map(t => <RNText key={t}>{t}</RNText>)}
      </Grid>,
    )
    const rowOf = (label: string) => {
      let node = screen.getByText(label).parent
      while (node && StyleSheet.flatten(node.props.style)?.flexDirection !== 'row') node = node.parent
      return node!
    }
    expect(rowOf('a')).toBe(rowOf('c'))
    expect(rowOf('d')).not.toBe(rowOf('a'))
    // Last row: 1 item + 2 equal-width spacers keep cell widths identical
    const lastRowCells = rowOf('d').children.filter((c: unknown) => typeof c !== 'string')
    expect(lastRowCells).toHaveLength(3)
  })
})

describe('Grid alignment (grid.props.tsx)', () => {
  const cellOf = (label: string) => screen.getByText(label).parent!.parent!
  const rowStyle = (label: string) => {
    let node = cellOf(label).parent
    while (node && StyleSheet.flatten(node.props.style)?.flexDirection !== 'row') node = node.parent
    return StyleSheet.flatten(node!.props.style)
  }

  // `justify` is the grid's justify-content: equal 1fr columns fill it, so cells keep their children stretched
  it.each(['start', 'center', 'end', 'between'] as const)('justify="%s" leaves the cells alone', (justify) => {
    renderWithTheme(<Grid columns={2} justify={justify} testID="grid"><RNText>a</RNText><RNText>b</RNText></Grid>)
    expect(StyleSheet.flatten(cellOf('a').props.style)).toEqual({ flex: 1, minWidth: 0 })
    expect(screen.getByTestId('grid').props.justify).toBeUndefined()
  })

  it.each([['baseline', 'baseline'], ['center', 'center'], [undefined, 'stretch']] as const)('align=%s', (align, alignItems) => {
    renderWithTheme(<Grid columns={2} align={align}><RNText>a</RNText><RNText>b</RNText></Grid>)
    expect(rowStyle('a').alignItems).toBe(alignItems)
  })
})

describe('display (box / flex / grid .props.tsx)', () => {
  const display = (id: string) => StyleSheet.flatten(screen.getByTestId(id, { includeHiddenElements: true }).props.style).display

  it('"none" hides Box, Flex and Grid', () => {
    renderWithTheme(<><Box display="none" testID="box" /><Flex display="none" testID="flex" /><Grid display="none" testID="grid" /></>)
    expect([display('box'), display('flex'), display('grid')]).toEqual(['none', 'none', 'none'])
  })

  it('the default values leave the View as it is', () => {
    renderWithTheme(<><Box display="block" testID="box" /><Flex display="flex" testID="flex" /><Grid display="grid" testID="grid" /></>)
    expect([display('box'), display('flex'), display('grid')]).toEqual([undefined, undefined, undefined])
    expect(screen.getByTestId('box').props.display).toBeUndefined()
  })
})

describe('margins', () => {
  it("accepts 'auto' as a margin value", () => {
    renderWithTheme(<Box ml="auto" mt={2} testID="box" />)
    expect(StyleSheet.flatten(screen.getByTestId('box').props.style)).toMatchObject({
      marginLeft: 'auto',
      marginTop: 8,
    })
  })
})

describe('Progress', () => {
  it('reports its value and never produces NaN widths', () => {
    renderWithTheme(<Progress value={5} max={0} testID="p" />)
    const p = screen.getByTestId('p')
    expect(p.props.accessibilityValue).toEqual({ min: 0, max: 100, now: 0 })
    const indicator = (p.children[0] as unknown as { props: { style: unknown } })
    expect(JSON.stringify(StyleSheet.flatten(indicator.props.style as never))).not.toContain('NaN')
  })
})

describe('Progress accessibility value', () => {
  it.each([
    [150, 100, 100],
    [-5, 100, 0],
    [3, 4, 3],
  ])('value %s of %s reads %s', (value, max, now) => {
    renderWithTheme(<Progress value={value} max={max} testID="p" />)
    expect(screen.getByTestId('p').props.accessibilityValue).toEqual({ min: 0, max, now })
  })
})

describe('useControllableState', () => {
  it('applies functional updates against the latest value', () => {
    const onChange = jest.fn()
    const { result } = renderHook(() =>
      useControllableState<number>({ prop: undefined, defaultProp: 0, onChange }),
    )
    act(() => {
      result.current[1](v => v + 1)
      result.current[1](v => v + 1)
    })
    expect(result.current[0]).toBe(2)
    expect(onChange).toHaveBeenLastCalledWith(2)
  })

  it('does not call onChange when the value does not change', () => {
    const onChange = jest.fn()
    const { result } = renderHook(() =>
      useControllableState<string>({ prop: 'a', defaultProp: '', onChange }),
    )
    act(() => result.current[1]('a'))
    expect(onChange).not.toHaveBeenCalled()
  })
})
