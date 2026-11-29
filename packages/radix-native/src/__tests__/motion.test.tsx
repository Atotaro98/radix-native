import React from 'react'
import { act, render } from '@testing-library/react-native'
import { Easing, type SharedValue } from 'react-native-reanimated'
import { useFollow } from '../components/internal/motion'

const mockMotion = { reduced: false }
jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual('react-native-reanimated'),
  useReducedMotion: () => mockMotion.reduced,
}))

let value: SharedValue<number>
const TIMING = { duration: 100, easing: Easing.linear }

function Follower({ target, ready }: { target: number; ready?: boolean }) {
  // A new timing object on every render, as an inline one would be
  value = useFollow(target, { ...TIMING }, ready)
  return null
}

describe('useFollow', () => {
  beforeEach(() => jest.useFakeTimers())
  afterEach(() => {
    jest.useRealTimers()
    mockMotion.reduced = false
  })
  const advance = (ms: number) => act(() => { jest.advanceTimersByTime(ms) })

  it('starts at its target', () => {
    render(<Follower target={24} />)
    expect(value.value).toBe(24)
  })

  it('moves to a new target over the timing', () => {
    const { rerender } = render(<Follower target={0} />)
    rerender(<Follower target={10} />)
    advance(50)
    expect(value.value).toBeGreaterThan(0)
    expect(value.value).toBeLessThan(10)
    advance(100)
    expect(value.value).toBe(10)
  })

  it('a render that changes nothing does not start the move over', () => {
    const { rerender } = render(<Follower target={0} />)
    rerender(<Follower target={10} />)
    advance(60)
    rerender(<Follower target={10} />)
    advance(60)
    expect(value.value).toBe(10)
  })

  it('jumps under Reduce Motion', () => {
    mockMotion.reduced = true
    const { rerender } = render(<Follower target={0} />)
    rerender(<Follower target={10} />)
    expect(value.value).toBe(10)
  })

  it('jumps while not ready, and does not slide in once it is', () => {
    const { rerender } = render(<Follower target={0} ready={false} />)
    rerender(<Follower target={80} ready={false} />)
    expect(value.value).toBe(80)
    rerender(<Follower target={80} ready />)
    expect(value.value).toBe(80)
  })

  it('jumps when the target arrives in the render that makes it ready, and follows after', () => {
    const { rerender } = render(<Follower target={0} ready={false} />)
    rerender(<Follower target={80} ready />)
    expect(value.value).toBe(80)
    rerender(<Follower target={160} ready />)
    expect(value.value).toBe(80)
    advance(100)
    expect(value.value).toBe(160)
  })

  it('takes a timing per target', () => {
    const timing = jest.fn((target: number) => ({ duration: target === 1 ? 10 : 200, easing: Easing.linear }))
    let v!: SharedValue<number>
    function Fade({ on }: { on: boolean }) {
      v = useFollow(on ? 1 : 0, timing)
      return null
    }
    const { rerender } = render(<Fade on={false} />)
    rerender(<Fade on />)
    advance(20)
    expect(v.value).toBe(1)
    rerender(<Fade on={false} />)
    advance(20)
    expect(v.value).toBeGreaterThan(0)
    expect(timing.mock.calls.map(([t]) => t)).toEqual([1, 0])
  })
})
