import React, { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { ScrollView, View } from 'react-native'
import type { LayoutChangeEvent, ViewStyle } from 'react-native'
import { useMargins } from '../../hooks/useMargins'
import { naturalWidthStyle, useMeasuredCell, useMeasuredCells, type MeasuredCells } from '../../hooks/useWidest'
import { useMetrics } from '../../hooks/useMetrics'
import { useTextStyle } from '../../hooks/useTextStyle'
import { useVariantColors } from '../../hooks/useVariantColors'
import { renderInlineText } from '../internal/inlineText'
import { createSiblings } from '../internal/siblings'
import { paintSurface } from '../internal/surface'
import { useInsetContext } from '../layout/InsetContext'
import { resolveTableWidths, type TableCellSize, type TableLength } from '../../utils/tableLayout'
import type { SpaceToken } from '../../tokens/spacing'
import type { RadiusLevel } from '../../tokens/radius'
import type { TextSize } from '../typography/Text'
import type { MarginProps } from '../../types/marginProps'
import type { NativeViewProps } from '../../types/nativeProps'
import type { PaddingProps } from '../../types/layoutProps'
import type { TableVariant } from '../../utils/variantPalette'

// ─── Types ────────────────────────────────────────────────────────────────────

export type TableSize = 1 | 2 | 3
export type { TableVariant, TableLength }
export type TableLayout = 'auto' | 'fixed'
export type TableRowAlign = 'start' | 'center' | 'end' | 'baseline'
export type TableCellJustify = 'start' | 'center' | 'end'

export interface TableRootProps extends NativeViewProps, MarginProps {
  /** Default: 2. */
  size?: TableSize
  /** Default: 'ghost'. */
  variant?: TableVariant
  /** Default: 'auto' (columns sized by content), like the browser. */
  layout?: TableLayout
}

export type TableSectionProps = NativeViewProps

export interface TableRowProps extends NativeViewProps {
  /** Vertical alignment of the cells. Default: start (top). */
  align?: TableRowAlign
}

export interface TableCellProps extends NativeViewProps, PaddingProps {
  justify?: TableCellJustify
  /** Number, `'Npx'` or `'N%'` of the table's width. Any cell's width sizes its column. */
  width?: TableLength
  minWidth?: TableLength
  maxWidth?: TableLength
}

// ─── Size mappings (table.css .rt-TableRoot:where(.rt-r-size-N)) ──────────────

interface SizeConfig {
  radius: RadiusLevel
  paddingY: SpaceToken
  paddingX: SpaceToken
  /** --table-cell-min-height, unscaled px. */
  minHeight: number
  fontSize: TextSize
}

const SIZES: Record<TableSize, SizeConfig> = {
  1: { radius: 3, paddingY: 2, paddingX: 2, minHeight: 36, fontSize: 2 },
  2: { radius: 4, paddingY: 3, paddingX: 3, minHeight: 44, fontSize: 2 },
  3: { radius: 4, paddingY: 3, paddingX: 4, minHeight: 48, fontSize: 3 },
}

const ALIGN: Record<TableRowAlign, ViewStyle['alignItems']> = { start: 'flex-start', center: 'center', end: 'flex-end', baseline: 'baseline' }
const JUSTIFY: Record<TableCellJustify, ViewStyle['alignItems']> = { start: 'flex-start', center: 'center', end: 'flex-end' }

// ─── Contexts ─────────────────────────────────────────────────────────────────

interface TableContextValue {
  size: TableSize
  variant: TableVariant
  layout: TableLayout
  colors: { text: string; divider: string; headerBg?: string }
  widths: number[] | null
  cells: Pick<MeasuredCells<CellMeta>, 'register' | 'update' | 'report'>
}

/** What a column needs to know about a cell besides its measured width. */
type CellMeta = Omit<TableCellSize, 'natural'>

const TableContext = createContext<TableContextValue | null>(null)
/** Whether the rows are a header's. */
const HeaderContext = createContext(false)
// The table's three lists of siblings: a cell reads its column, its row's place and its section's
const Sections = createSiblings('Table.Root')
const Rows = createSiblings('Table.Section')
const Cells = createSiblings('Table.Row')

function useTable(part: string): TableContextValue {
  const ctx = useContext(TableContext)
  if (!ctx) throw new Error(`Table.${part} must be used within Table.Root`)
  return ctx
}

// ─── Root ─────────────────────────────────────────────────────────────────────

/**
 * Semantic table presentation, like Radix Themes `Table`. RN has no table
 * layout: every cell reports its natural width, each column takes its widest
 * cell (auto) or the first row's widths (fixed), and the table stays hidden
 * until that is known. A table wider than its container scrolls sideways.
 */
function TableRoot({
  size = 2,
  variant = 'ghost',
  layout = 'auto',
  m, mx, my, mt, mr, mb, ml,
  style,
  children,
  ...rest
}: TableRootProps) {
  const margins = useMargins({ m, mx, my, mt, mr, mb, ml })
  const metrics = useMetrics()
  const colors = useVariantColors('table', { variant })
  const borderRadius = metrics.radius(SIZES[size].radius)
  // surface: the root's fill and border; ghost: the recipe has none, so nothing is drawn
  const surface = paintSurface(colors, borderRadius)
  const { borderWidth } = surface

  const measured = useMeasuredCells<CellMeta>()
  const [available, setAvailable] = useState(0)

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    // The border is drawn inside the root
    setAvailable(e.nativeEvent.layout.width - borderWidth * 2)
  }, [borderWidth])

  const widths = useMemo(() => resolveTableWidths(measured.cells, available, layout), [measured.cells, available, layout])
  const { register, update, report } = measured
  const cells = useMemo(() => ({ register, update, report }), [register, update, report])

  const ctx = useMemo<TableContextValue>(() => ({
    size, variant, layout,
    colors: { text: colors.text, divider: colors.divider, headerBg: colors.headerBg },
    widths, cells,
  }), [size, variant, layout, colors.text, colors.divider, colors.headerBg, widths, cells])

  const tableWidth = widths ? widths.reduce((a, b) => a + b, 0) : undefined

  return (
    <View
      onLayout={onLayout}
      style={[
        // Its rows are clipped to the rounded border
        surface.style, borderWidth ? { overflow: 'hidden' } : null,
        { opacity: widths ? undefined : 0 },
        margins,
        style,
      ]}
      {...rest}
    >
      <ScrollView horizontal showsHorizontalScrollIndicator={false} scrollEnabled={!!tableWidth && tableWidth > available}>
        <View style={{ width: tableWidth }}>
          <TableContext.Provider value={ctx}>
            <Sections.Each>{children}</Sections.Each>
          </TableContext.Provider>
        </View>
      </ScrollView>
    </View>
  )
}
TableRoot.displayName = 'Table.Root'

// ─── Sections ─────────────────────────────────────────────────────────────────

function makeSection(header: boolean, name: string) {
  function Section({ style, children, ...rest }: TableSectionProps) {
    useTable(name)
    return (
      <View style={style} {...rest}>
        <HeaderContext.Provider value={header}>
          <Rows.Each>{children}</Rows.Each>
        </HeaderContext.Provider>
      </View>
    )
  }
  Section.displayName = `Table.${name}`
  return Section
}

const TableHeader = makeSection(true, 'Header')
const TableBody = makeSection(false, 'Body')

// ─── Row ──────────────────────────────────────────────────────────────────────

function TableRow({ align = 'start', style, children, ...rest }: TableRowProps) {
  const table = useTable('Row')
  const header = useContext(HeaderContext)
  const position = Rows.usePosition()
  // surface: the last body row has no divider
  const divider = !(table.variant === 'surface' && !header && position.last)
  return (
    <View
      style={[{
        flexDirection: 'row',
        alignItems: ALIGN[align],
        backgroundColor: header ? table.colors.headerBg : undefined,
      }, style]}
      {...rest}
    >
      {/* --table-row-box-shadow: inset 0 -1px, drawn inside the cells' height (no layout border) */}
      {divider ? (
        <View
          pointerEvents="none"
          testID={rest.testID ? `${rest.testID}-divider` : undefined}
          style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 1, backgroundColor: table.colors.divider }}
        />
      ) : null}
      <Cells.Each>{children}</Cells.Each>
    </View>
  )
}
TableRow.displayName = 'Table.Row'

// ─── Cells ────────────────────────────────────────────────────────────────────

function makeCell(kind: 'cell' | 'column' | 'row', name: string) {
  function Cell({
    justify = 'start', width, minWidth, maxWidth,
    p, px, py, pt, pr, pb, pl,
    style, children, ...rest
  }: TableCellProps) {
    const table = useTable(name)
    const cell = Cells.usePosition()
    const col = cell.index
    // The first row of the first section drives a fixed layout
    const section = Sections.usePosition()
    const row = Rows.usePosition()
    const first = section.first && row.first
    const inset = useInsetContext()
    const metrics = useMetrics()
    const cfg = SIZES[table.size]
    // ColumnHeaderCell is bold (700, not medium); RowHeaderCell normal
    const text = useTextStyle({ size: cfg.fontSize, weight: kind === 'column' ? 'bold' : 'regular' })
    const meta = useMemo<CellMeta>(() => ({ col, width, minWidth, maxWidth, firstRow: first }), [col, width, minWidth, maxWidth, first])
    const onLayout = useMeasuredCell(table.cells, { meta })

    const sp = (token: SpaceToken | undefined) => (token === undefined ? undefined : metrics.space(token))
    const padding: ViewStyle = {
      paddingTop: sp(pt ?? py ?? p) ?? metrics.space(cfg.paddingY),
      paddingBottom: sp(pb ?? py ?? p) ?? metrics.space(cfg.paddingY),
      // .rt-Inset :where(.rt-TableCell:first-child / :last-child): the container's inset padding
      paddingLeft: sp(pl ?? px ?? p) ?? (inset.insideInset && col === 0 ? inset.padding.left : metrics.space(cfg.paddingX)),
      paddingRight: sp(pr ?? px ?? p) ?? (inset.insideInset && cell.last ? inset.padding.right : metrics.space(cfg.paddingX)),
    }

    return (
      <View
        accessibilityRole={kind === 'column' ? 'header' : undefined}
        style={[{
          width: table.widths?.[col],
          minHeight: metrics.px(cfg.minHeight),
          alignItems: JUSTIFY[justify],
          alignSelf: 'stretch',
        }, style]}
        {...rest}
      >
        {/* The cell's natural (max-content) width, padding included */}
        <View
          onLayout={table.layout === 'auto' ? onLayout : undefined}
          style={[padding, naturalWidthStyle(width !== undefined || maxWidth !== undefined)]}
        >
          {renderInlineText(children, { textStyle: [text.style, { textAlign: justify === 'start' ? 'left' : justify === 'end' ? 'right' : 'center' }], textProps: text.textProps, provide: text.provide }, table.colors.text)}
        </View>
      </View>
    )
  }
  Cell.displayName = `Table.${name}`
  return Cell
}

const TableCell = makeCell('cell', 'Cell')
const TableColumnHeaderCell = makeCell('column', 'ColumnHeaderCell')
const TableRowHeaderCell = makeCell('row', 'RowHeaderCell')

export const Table = Object.assign(TableRoot, {
  Root: TableRoot,
  Header: TableHeader,
  Body: TableBody,
  Row: TableRow,
  Cell: TableCell,
  ColumnHeaderCell: TableColumnHeaderCell,
  RowHeaderCell: TableRowHeaderCell,
})
