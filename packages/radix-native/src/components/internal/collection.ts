import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'

/**
 * Internal: the parts of a compound component, known to its root wherever
 * they sit in the tree — also inside a consumer's own component, where
 * scanning `children` cannot see them (Radix `Collection`).
 *
 * Parts register in a layout effect, so the root knows them before the first
 * paint, and `items` is in tree order: a part that mounts after the others
 * (a row shown by a condition) takes its place among them, not the end.
 * Parts moved by a keyed reorder keep the order they had.
 */
export interface Collection<T> {
  /** The registered parts, in tree order. */
  items: readonly T[]
  /** What the parts need: hand it to them (through context) for `useCollectionItem`. */
  parts: CollectionParts<T>
}

export interface CollectionParts<T> {
  register: (key: object, item: T) => () => void
  /** Replaces a registered part, keeping its place; nothing changes when it is shallowly equal. */
  update: (key: object, item: T) => void
  /** A part mounted: when the others were already there, all of them register again, in tree order. */
  joined: () => void
  /** Changes when the parts must register again. */
  order: number
}

const shallowEqual = (a: object, b: object) => {
  const keys = Object.keys(a) as (keyof typeof a)[]
  return keys.length === Object.keys(b).length && keys.every((k) => Object.is(a[k], (b as typeof a)[k]))
}

export function useCollection<T extends object>(): Collection<T> {
  const map = useRef(new Map<object, T>())
  const [items, setItems] = useState<readonly T[]>([])
  const [order, setOrder] = useState(0)
  const sync = useCallback(() => setItems(Array.from(map.current.values())), [])

  const register = useCallback((key: object, item: T) => {
    map.current.set(key, item)
    sync()
    return () => {
      if (map.current.delete(key)) sync()
    }
  }, [sync])

  const update = useCallback((key: object, item: T) => {
    const prev = map.current.get(key)
    if (!prev || prev === item || shallowEqual(prev, item)) return
    map.current.set(key, item)
    sync()
  }, [sync])

  // The root's effect runs after those of the parts mounted with it: they are in tree order already.
  // A part that joins later was added last, so every part registers again (effects run in tree order).
  const settled = useRef(false)
  useLayoutEffect(() => {
    settled.current = true
    return () => { settled.current = false }
  }, [])
  const joined = useCallback(() => { if (settled.current) setOrder((n) => n + 1) }, [])

  const parts = useMemo(() => ({ register, update, joined, order }), [register, update, joined, order])
  return useMemo(() => ({ items, parts }), [items, parts])
}

/** Internal: registers this part in its root's collection while `enabled`; a changed `item` updates it in place. */
export function useCollectionItem<T extends object>(
  parts: CollectionParts<T> | null | undefined,
  item: T,
  enabled = true,
): void {
  const key = useRef({}).current
  const latest = useRef(item)
  latest.current = item
  const register = parts?.register
  const update = parts?.update
  const joined = parts?.joined
  const order = parts?.order
  useLayoutEffect(() => {
    if (enabled) joined?.()
  }, [enabled, joined])
  useLayoutEffect(() => {
    if (!enabled || !register) return
    return register(key, latest.current)
  // `order`: registers again, in its place, when a part joined
  }, [enabled, register, key, order])
  // Every render: `update` ignores an item that is shallowly the same
  useLayoutEffect(() => {
    if (enabled && update) update(key, latest.current)
  })
}
