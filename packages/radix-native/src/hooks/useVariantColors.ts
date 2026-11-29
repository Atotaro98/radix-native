import { useMemo, useRef } from 'react'
import { useThemeContext } from './useThemeContext'
import { useResolveColor } from './useResolveColor'
import { resolveVariantColors } from '../utils/variantPalette'
import type { RecipeName, RecipeState, VariantColors } from '../utils/variantPalette'
import type { AccentColor } from '../tokens/colors/types'

export type VariantColorsInput<R extends RecipeName> =
  Omit<RecipeState<R>, 'appearance' | 'hasColor'> & { color?: AccentColor }

/**
 * Internal hook — the colors of a component's parts for its Variant and state,
 * from the Variant recipe `name` (`utils/variantPalette.ts`).
 */
export function useVariantColors<R extends RecipeName>(
  name: R,
  { color, ...state }: VariantColorsInput<R>,
): VariantColors<R> {
  const { appearance } = useThemeContext()
  const rc = useResolveColor()
  // Callers pass a new object on every render: keep the last one while its values are the same
  const last = useRef(state)
  if (!sameValues(last.current, state)) last.current = state
  const stable = last.current
  return useMemo(
    () => resolveVariantColors(
      name,
      { ...stable, appearance, hasColor: color !== undefined } as RecipeState<R>,
      { rc, color: color ?? 'accent', appearance },
    ),
    [name, stable, color, appearance, rc],
  )
}

/** Recipe state is a flat object of primitives: two states are the same when every value is. */
function sameValues(a: object, b: object): boolean {
  const ka = Object.keys(a) as (keyof typeof a)[]
  const kb = Object.keys(b) as (keyof typeof b)[]
  // `undefined` and a missing key are the same state, as they were for the recipe
  return ka.every((k) => a[k] === b[k]) && kb.every((k) => a[k] === b[k])
}
