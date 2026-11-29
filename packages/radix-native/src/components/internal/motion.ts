import { useEffect, useRef } from 'react'
import { useReducedMotion, useSharedValue, withTiming, type SharedValue, type WithTimingConfig } from 'react-native-reanimated'

/** One timing, or one per target (a fade that eases in one way and out another). */
export type FollowTiming = WithTimingConfig | ((target: number) => WithTimingConfig)

/**
 * Internal: a value that follows a state — a Switch's thumb, a
 * SegmentedControl's indicator and its fades (a CSS `transition`). It starts at
 * `target` and moves to each new one with `timing`; at once under Reduce
 * Motion, while not `ready` and in the render that makes it ready (a position
 * that depends on a layout still being measured must not slide in from a wrong
 * place).
 *
 * An Overlay's enter and exit are `presence`, which also waits for the exit.
 */
export function useFollow(target: number, timing: FollowTiming, ready = true): SharedValue<number> {
  const reducedMotion = useReducedMotion()
  const value = useSharedValue(target)
  const at = useRef(target)
  // The latest timing: a new object on every render must not restart the animation
  const latest = useRef(timing)
  latest.current = timing

  // Ready in the render before too: the render that makes it ready often brings the first real
  // target with it (the measured widths arrive together), and that one must not slide in either
  const wasReady = useRef(ready)
  useEffect(() => {
    const settled = ready && wasReady.current
    wasReady.current = ready
    if (at.current === target) return
    at.current = target
    const config = typeof latest.current === 'function' ? latest.current(target) : latest.current
    value.value = reducedMotion || !settled ? target : withTiming(target, config)
  }, [target, ready, reducedMotion, value])

  return value
}
