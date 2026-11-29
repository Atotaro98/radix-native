import React from 'react'
import { act, fireEvent, screen } from '@testing-library/react-native'
import { renderWithTheme } from './helpers/render'
import { flat } from './helpers/queries'
import { Table } from '../components/display/Table'
import { slate } from '../tokens/colors'
import { resolveColumnWidths, resolveLength, resolveTableWidths } from '../utils/tableLayout'

type Node = { type: unknown; props: { style?: unknown; onLayout?: unknown; testID?: string }; parent: Node | null; findAll: (m: (n: Node) => boolean) => Node[] }
describe('table layout', () => {
  it('has no widths until the container is measured, there are cells, and (auto) every cell reported', () => {
    const cells = [{ col: 0, natural: 100, firstRow: true }, { col: 1, firstRow: true }]
    expect(resolveTableWidths(cells, 0, 'auto')).toBeNull()
    expect(resolveTableWidths([], 300, 'auto')).toBeNull()
    expect(resolveTableWidths(cells, 300, 'auto')).toBeNull()
    expect(resolveTableWidths([cells[0], { ...cells[1], natural: 50 }], 300, 'auto')).toEqual([200, 100])
  })

  it('fixed layout does not wait for measurements; the column count is the highest column used', () => {
    expect(resolveTableWidths([{ col: 0, width: 100, firstRow: true }, { col: 2, firstRow: true }], 300, 'fixed')).toEqual([100, 100, 100])
  })

  it('resolves numbers, px and % lengths', () => {
    expect([resolveLength(120, 400), resolveLength('120px', 400), resolveLength('25%', 400), resolveLength(undefined, 400)]).toEqual([120, 120, 100, undefined])
  })

  it('auto: each column is its widest cell, a width replaces the natural width, min / max clamp', () => {
    const widths = resolveColumnWidths([
      { col: 0, natural: 80, firstRow: true },
      { col: 0, natural: 120, firstRow: false },
      { col: 1, natural: 300, maxWidth: 200, firstRow: true },
      { col: 2, natural: 10, minWidth: 50, firstRow: true },
      { col: 2, natural: 400, width: 60, firstRow: false },
    ], 3, 300, 'auto')
    expect(widths).toEqual([120, 200, 60])
  })

  it('auto: a narrower table grows every column in proportion to fill the width', () => {
    expect(resolveColumnWidths([
      { col: 0, natural: 100, firstRow: true },
      { col: 1, natural: 50, firstRow: true },
    ], 2, 300, 'auto')).toEqual([200, 100])
  })

  it('fixed: first-row widths are kept, the rest share what is left', () => {
    expect(resolveColumnWidths([
      { col: 0, width: '50%', firstRow: true },
      { col: 1, firstRow: true },
      { col: 2, firstRow: true },
      { col: 1, width: 999, firstRow: false },
    ], 3, 400, 'fixed')).toEqual([200, 100, 100])
  })
})

function Example(props: React.ComponentProps<typeof Table.Root>) {
  return (
    <Table.Root testID="root" {...props}>
      <Table.Header>
        <Table.Row>
          <Table.ColumnHeaderCell testID="h0">Full name</Table.ColumnHeaderCell>
          <Table.ColumnHeaderCell testID="h1">Email</Table.ColumnHeaderCell>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        <Table.Row>
          <Table.RowHeaderCell testID="r0">Danilo Sousa</Table.RowHeaderCell>
          <Table.Cell>danilo@example.com</Table.Cell>
        </Table.Row>
        <Table.Row testID="last">
          <Table.RowHeaderCell>Zahra Ambessa</Table.RowHeaderCell>
          <Table.Cell>zahra@example.com</Table.Cell>
        </Table.Row>
      </Table.Body>
    </Table.Root>
  )
}

function layoutAll(rootWidth: number, naturals: number[]) {
  const root = screen.getByTestId('root', { includeHiddenElements: true }) as unknown as Node
  act(() => { fireEvent(root as never, 'layout', { nativeEvent: { layout: { width: rootWidth, height: 200, x: 0, y: 0 } } }) })
  const cells = root.findAll((n) => typeof n.type === 'string' && typeof n.props.onLayout === 'function' && n.props.testID !== 'root')
  cells.forEach((cell, i) => {
    act(() => { fireEvent(cell as never, 'layout', { nativeEvent: { layout: { width: naturals[i % naturals.length], height: 20, x: 0, y: 0 } } }) })
  })
}

describe('Table (table.css)', () => {
  it('stays hidden until every cell is measured, then aligns columns across rows', () => {
    renderWithTheme(<Example />)
    expect(flat(screen.getByTestId('root', { includeHiddenElements: true })).opacity).toBe(0)
    layoutAll(300, [100, 50])
    expect(flat(screen.getByTestId('root')).opacity).toBeUndefined()
    const a = screen.getByTestId('r0')
    const b = screen.getByTestId('h0')
    expect(flat(a).width).toBe(flat(b).width)
    expect(flat(a).width).toBe(200)
  })

  it('column header cells are bold; row header cells normal', () => {
    renderWithTheme(<Example />)
    expect(flat(screen.getByText('Full name', { includeHiddenElements: true })).fontWeight).toBe('700')
    expect(flat(screen.getByText('Danilo Sousa', { includeHiddenElements: true })).fontWeight).toBe('400')
  })

  it.each([[1, 36], [2, 44], [3, 48]] as const)('size %i cells are at least %ipx tall', (size, minHeight) => {
    renderWithTheme(<Example size={size} />)
    expect(flat(screen.getByTestId('h1', { includeHiddenElements: true })).minHeight).toBe(minHeight)
  })

  it('surface: bordered panel, header row background, no divider under the last row', () => {
    renderWithTheme(<Example variant="surface" />)
    expect(flat(screen.getByTestId('root', { includeHiddenElements: true }))).toMatchObject({ borderWidth: 1, overflow: 'hidden' })
    expect(screen.queryByTestId('last-divider', { includeHiddenElements: true })).toBeNull()
  })

  it('ghost keeps the divider under the last row', () => {
    renderWithTheme(<Example />)
    expect(screen.getByTestId('last-divider', { includeHiddenElements: true })).toBeTruthy()
  })

  it('the divider is drawn inside the row (inset 0 -1px gray-a5): it adds no height', () => {
    renderWithTheme(<Example />)
    const row = flat(screen.getByTestId('last', { includeHiddenElements: true }))
    expect(row.borderBottomWidth).toBeUndefined()
    expect(row.borderWidth).toBeUndefined()
    expect(flat(screen.getByTestId('last-divider', { includeHiddenElements: true })))
      .toEqual({ position: 'absolute', left: 0, right: 0, bottom: 0, height: 1, backgroundColor: slate.light.a5 })
  })
})

describe('Table inside an Inset', () => {
  it("outer cells take the container's inset padding", () => {
    const { Card } = jest.requireActual('../components/layout/Card') as typeof import('../components/layout/Card')
    const { Inset } = jest.requireActual('../components/layout/Inset') as typeof import('../components/layout/Inset')
    renderWithTheme(
      <Card size={3}>
        <Inset side="x">
          <Table.Root>
            <Table.Body>
              <Table.Row>
                <Table.Cell testID="a">A</Table.Cell>
                <Table.Cell testID="b">B</Table.Cell>
                <Table.Cell testID="c">C</Table.Cell>
              </Table.Row>
            </Table.Body>
          </Table.Root>
        </Inset>
      </Card>,
    )
    const pad = (id: string) => flat((screen.getByTestId(id, { includeHiddenElements: true }) as unknown as Node).findAll((n) => typeof n.type === 'string' && n.props.style !== undefined)[1])
    // Card size 3: padding 24, inset padding 24 − 1
    expect(pad('a').paddingLeft).toBe(23)
    expect(pad('b').paddingLeft).toBe(12)
    expect(pad('c').paddingRight).toBe(23)
  })
})
