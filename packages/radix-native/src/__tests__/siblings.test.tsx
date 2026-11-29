import React from 'react'
import { Text, View } from 'react-native'
import { render, screen } from '@testing-library/react-native'
import { createSiblings, siblingsOf } from '../components/internal/siblings'
import { renderWithTheme } from './helpers/render'
import { flat } from './helpers/queries'
import { Table } from '../components/display/Table'
import { DataList } from '../components/display/DataList'
import { SegmentedControl } from '../components/actions/SegmentedControl'

const Rows = createSiblings('Rows')
const Cells = createSiblings('Cells')

function Cell({ name }: { name: string }) {
  const row = Rows.usePosition()
  const cell = Cells.usePosition()
  const edge = (p: { first: boolean; last: boolean }) => (p.first ? 'first' : '') + (p.last ? 'last' : '')
  return <Text>{`${name}: row ${row.index}/${row.count} ${edge(row)}, cell ${cell.index}/${cell.count} ${edge(cell)}`}</Text>
}
const Row = ({ children }: { children: React.ReactNode }) => <View><Cells.Each>{children}</Cells.Each></View>

describe('siblings', () => {
  it('tells each child its position, per list', () => {
    render(
      <Rows.Each>
        <Row><Cell name="a" /><Cell name="b" /><Cell name="c" /></Row>
        <Row><Cell name="d" /></Row>
      </Rows.Each>,
    )
    expect(screen.getByText('a: row 0/2 first, cell 0/3 first')).toBeTruthy()
    expect(screen.getByText('b: row 0/2 first, cell 1/3 ')).toBeTruthy()
    expect(screen.getByText('c: row 0/2 first, cell 2/3 last')).toBeTruthy()
    expect(screen.getByText('d: row 1/2 last, cell 0/1 firstlast')).toBeTruthy()
  })

  it('reads through fragments; nothing and booleans are no child', () => {
    const more = ['c', 'd']
    render(
      <Cells.Each>
        <Cell name="a" />
        {null}
        {false}
        <><Cell name="b" />{more.map((name) => <Cell key={name} name={name} />)}</>
      </Cells.Each>,
    )
    expect(screen.getByText(/^a: .* cell 0\/4 first$/)).toBeTruthy()
    expect(screen.getByText(/^d: .* cell 3\/4 last$/)).toBeTruthy()
  })

  it('a part inside its own wrapper still reads its position', () => {
    const Wrapped = () => <View><Cell name="w" /></View>
    render(<Cells.Each><Cell name="a" /><Wrapped /></Cells.Each>)
    expect(screen.getByText(/^w: .* cell 1\/2 last$/)).toBeTruthy()
  })

  it('outside a list there is no position', () => {
    render(<Cell name="x" />)
    expect(screen.getByText('x: row 0/0 , cell 0/0 ')).toBeTruthy()
  })

  it('keeps the keys the children were given, also inside fragments, and keys the rest', () => {
    const keys = siblingsOf([<View key="a" />, <React.Fragment key="f"><View key="b" /><View /></React.Fragment>, 'text'])
      .map((child) => (React.isValidElement(child) ? child.key : child))
    expect(new Set(keys).size).toBe(4)
    expect(keys[0]).toContain('a')
    expect(keys[1]).toContain('b')
    expect(keys[3]).toBe('text')
  })
})

describe('compounds read positions through fragments', () => {
  it('Table: the last body row of a surface table has no divider when rows come in a fragment', () => {
    renderWithTheme(
      <Table.Root variant="surface">
        <Table.Body>
          <>
            <Table.Row testID="r1"><Table.Cell>a</Table.Cell></Table.Row>
            <Table.Row testID="r2"><Table.Cell>b</Table.Cell></Table.Row>
          </>
        </Table.Body>
      </Table.Root>,
    )
    const divider = (id: string) => screen.queryByTestId(`${id}-divider`, { includeHiddenElements: true }) !== null
    expect([divider('r1'), divider('r2')]).toEqual([true, false])
  })

  it('DataList: trim reaches the first and last items of a fragment', () => {
    renderWithTheme(
      <DataList.Root orientation="vertical" trim="both">
        <>
          <DataList.Item testID="i1"><DataList.Label>a</DataList.Label></DataList.Item>
          <DataList.Item testID="i2"><DataList.Label>b</DataList.Label></DataList.Item>
        </>
      </DataList.Root>,
    )
    expect(flat(screen.getByTestId('i1')).marginTop).toBeLessThan(0)
    expect(flat(screen.getByTestId('i1')).marginBottom).toBeUndefined()
    expect(flat(screen.getByTestId('i2')).marginBottom).toBeLessThan(0)
  })

  it('SegmentedControl: the ends of the row get its corners, the checked item is the radio that is checked', () => {
    renderWithTheme(
      <SegmentedControl.Root defaultValue="b">
        <SegmentedControl.Item value="a" testID="a">A</SegmentedControl.Item>
        <><SegmentedControl.Item value="b" testID="b">B</SegmentedControl.Item><SegmentedControl.Item value="c" testID="c">C</SegmentedControl.Item></>
      </SegmentedControl.Root>,
    )
    const item = (id: string) => screen.getByTestId(id, { includeHiddenElements: true })
    expect(flat(item('a')).borderTopLeftRadius).toBeGreaterThan(0)
    expect(flat(item('b')).borderTopLeftRadius).toBe(0)
    expect(flat(item('c')).borderTopRightRadius).toBeGreaterThan(0)
    expect(['a', 'b', 'c'].map((id) => item(id).props.accessibilityState.checked)).toEqual([false, true, false])
  })
})
