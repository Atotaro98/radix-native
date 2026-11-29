import React, { createContext, useContext, useMemo } from 'react'

/** Where a part sits among its siblings: CSS `:first-child`, `:last-child` and `:nth-child`. */
export interface Position {
  index: number
  count: number
  first: boolean
  last: boolean
}

/** Outside the compound's own list: no position. */
const NONE: Position = { index: 0, count: 0, first: false, last: false }

/**
 * `children` as the list of siblings a browser would see: fragments are read
 * through (`<>{rows}</>` is its rows, not one child), nothing and booleans are
 * no child. Every element has a stable key, its own when it was given one.
 */
export function siblingsOf(children: React.ReactNode): Exclude<React.ReactNode, null | undefined | boolean>[] {
  // `toArray` drops nothing / booleans and keys every element (its own key, or its index)
  return React.Children.toArray(children).flatMap((child) => {
    if (!React.isValidElement<{ children?: React.ReactNode }>(child) || child.type !== React.Fragment) return [child]
    return siblingsOf(child.props.children).map((inner) => (
      React.isValidElement(inner) ? React.cloneElement(inner, { key: `${child.key}/${inner.key}` }) : inner
    ))
  })
}

/** The key `siblingsOf` (or `React.Children.toArray`) gave `child`; text has none, so its index. */
export const siblingKey = (child: React.ReactNode, index: number): React.Key =>
  (React.isValidElement(child) && child.key != null ? child.key : index)

/**
 * Internal: one list of siblings in a compound component — a Table's sections,
 * a section's rows, a row's cells, a DataList's items, a SegmentedControl's
 * items. React Native has no `:first-child`, so the list tells each child its
 * Position: render the children through `Each`, read it with `usePosition`
 * in the part (or in anything inside it). One call per list, so a cell can
 * read its own position and its row's.
 *
 * The position is the child's place in `children`: a consumer's component
 * that renders several parts is one child, as it is one node here.
 */
export function createSiblings(name: string) {
  const PositionContext = createContext<Position>(NONE)

  function Place({ index, count, children }: { index: number; count: number; children: React.ReactNode }) {
    const position = useMemo<Position>(
      () => ({ index, count, first: index === 0, last: index === count - 1 }),
      [index, count],
    )
    return <PositionContext.Provider value={position}>{children}</PositionContext.Provider>
  }

  /** Renders `children`, each knowing its Position. */
  function Each({ children }: { children: React.ReactNode }) {
    const siblings = siblingsOf(children)
    return (
      <>
        {siblings.map((child, index) => (
          <Place key={siblingKey(child, index)} index={index} count={siblings.length}>{child}</Place>
        ))}
      </>
    )
  }
  Each.displayName = `${name}.Siblings`

  return { Each, usePosition: (): Position => useContext(PositionContext) }
}
