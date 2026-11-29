# Grid

> Responsive grid layout with columns and gap.

## Import
```tsx
import { Grid } from 'radix-native'
```

## Props
| Prop | Type | Default |
|------|------|---------|
| columns | `number` | `1` |
| gap, gapX, gapY | `SpaceToken` | — |
| align | `'start' \| 'center' \| 'end' \| 'baseline' \| 'stretch'` | — |
| justify | `'start' \| 'center' \| 'end' \| 'between'` | — |
| display | `'none' \| 'grid'` | `'grid'` |
| width, height, p, px, py | `SpaceToken` | — |
| m, mx, my, mt, mr, mb, ml | `MarginToken` | — |

## Examples
```tsx
<Grid columns={2} gap={3}>
  <Card><Text>Item 1</Text></Card>
  <Card><Text>Item 2</Text></Card>
  <Card><Text>Item 3</Text></Card>
  <Card><Text>Item 4</Text></Card>
</Grid>

<Grid columns={3} gap={4} gapY={2}>
  {items.map(item => <Card key={item.id}>...</Card>)}
</Grid>
```

Children are grouped into rows of `columns` equal-width cells (`flex: 1`), so the layout is exact from the first frame (no `onLayout` measurement). The last row is padded with empty cells to keep widths equal. `justify` is the grid's justify-content: with equal columns it has no effect.
