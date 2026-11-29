/**
 * Sizes, states and motion checked against Radix Themes CSS, one block per
 * component. Each case names the selector it mirrors.
 */
import React from 'react'
import { Text as RNText, View } from 'react-native'
import { act, fireEvent, screen } from '@testing-library/react-native'
import { Easing, getAnimatedStyle } from 'react-native-reanimated'
import {
  Avatar, Badge, Button, Card, CheckboxCards, IconButton, Progress, RadioCards, Switch, Tabs, TextArea, TextField,
} from '../index'
import { GROW_KEYFRAMES, PULSE, parseDuration } from '../components/feedback/Progress'
import { THUMB_TIMING } from '../components/actions/Switch'
import { renderWithTheme } from './helpers/render'
import { flat } from './helpers/queries'
import { indigo, slate } from '../tokens/colors'

const mockMotion = { reduced: false }
jest.mock('react-native-reanimated', () => ({
  __esModule: true,
  ...jest.requireActual('react-native-reanimated'),
  useReducedMotion: () => mockMotion.reduced,
}))

type Node = { type: unknown; props: { style?: unknown }; findAll: (m: (n: Node) => boolean) => Node[] }
const hosts = (root: unknown, match: (style: ReturnType<typeof flat>) => boolean) =>
  (root as Node).findAll((n) => typeof n.type === 'string' && match(flat(n)))

function Icon(props: { color?: string }) {
  return <View testID="icon" accessibilityLabel={props.color} />
}

describe('Button ghost (button.css .rt-variant-ghost)', () => {
  // --button-ghost-padding-x space-2/2/3/4, -padding-y space-1 / space-1 / space-1 × 1.5 / space-2,
  // gap space-1/1/2/2, height: fit-content (one line of the label), margins = −padding
  it.each<[1 | 2 | 3 | 4, number, number, number, number]>([
    [1, 8, 4, 4, 16],
    [2, 8, 4, 4, 20],
    [3, 12, 6, 8, 24],
    [4, 16, 8, 8, 26],
  ])('size %i: %ipx × %ipx padding, %ipx gap', (size, x, y, gap, line) => {
    renderWithTheme(<Button variant="ghost" size={size}>Edit</Button>)
    const s = flat(screen.getByRole('button'))
    expect(s).toMatchObject({
      paddingHorizontal: x, paddingVertical: y, gap, minHeight: line + y * 2,
      marginTop: -y, marginBottom: -y, marginLeft: -x, marginRight: -x,
    })
    expect(s.height).toBeUndefined()
    expect(s.borderWidth).toBeUndefined()
  })

  it('adds its margin props to the negative margins', () => {
    renderWithTheme(<Button variant="ghost" mt={2} mx={4}>Edit</Button>)
    expect(flat(screen.getByRole('button'))).toMatchObject({ marginTop: 8 - 4, marginBottom: -4, marginLeft: 16 - 8, marginRight: 16 - 8 })
  })

  it('scales with the Theme and keeps the 44pt touch target', () => {
    renderWithTheme(<Button variant="ghost">Edit</Button>)
    // 20 + 4 × 2 = 28 tall → 8 on each side
    expect(screen.getByRole('button').props.hitSlop).toMatchObject({ top: 8, bottom: 8 })
  })

  it('a solid Button keeps its box and margins', () => {
    renderWithTheme(<Button mt={2}>Save</Button>)
    expect(flat(screen.getByRole('button'))).toMatchObject({ minHeight: 32, paddingHorizontal: 12, gap: 8, marginTop: 8 })
  })
})

describe('IconButton ghost (icon-button.css .rt-variant-ghost)', () => {
  // --icon-button-ghost-padding: space-1, space-1 × 1.5, space-2, space-3; margins = −padding
  it.each<[1 | 2 | 3 | 4, number]>([[1, 4], [2, 6], [3, 8], [4, 12]])('size %i: %ipx padding, no fixed square', (size, padding) => {
    renderWithTheme(<IconButton variant="ghost" size={size} accessibilityLabel="More"><Icon /></IconButton>)
    const s = flat(screen.getByRole('button'))
    expect(s).toMatchObject({
      paddingHorizontal: padding, paddingVertical: padding,
      marginTop: -padding, marginRight: -padding, marginBottom: -padding, marginLeft: -padding,
    })
    expect(s.width).toBeUndefined()
    expect(s.height).toBeUndefined()
    expect(screen.getByRole('button').props.hitSlop).toBeDefined()
  })

  it('a solid IconButton is a square of the button height', () => {
    renderWithTheme(<IconButton accessibilityLabel="More"><Icon /></IconButton>)
    expect(flat(screen.getByRole('button'))).toMatchObject({ width: 32, height: 32 })
  })
})

describe('Button icons (.rt-Button:where(:not(.rt-variant-ghost)) svg { opacity: 0.9 })', () => {
  const iconOpacity = () => {
    const wrappers = hosts(screen.getByRole('button'), (s) => s.opacity === 0.9)
    return wrappers.length > 0 ? 0.9 : 1
  }

  it.each(['solid', 'soft', 'surface', 'outline', 'classic'] as const)('%s draws its icons at 0.9', (variant) => {
    renderWithTheme(<Button variant={variant}><Icon />Save</Button>)
    expect(iconOpacity()).toBe(0.9)
    // Still tinted with the label color
    expect(screen.getByTestId('icon').props.accessibilityLabel).toBeDefined()
  })

  it('ghost Buttons and IconButtons leave them alone', () => {
    const { unmount } = renderWithTheme(<Button variant="ghost"><Icon />Edit</Button>)
    expect(iconOpacity()).toBe(1)
    unmount()
    renderWithTheme(<IconButton accessibilityLabel="More"><Icon /></IconButton>)
    expect(iconOpacity()).toBe(1)
  })

  it('text is not dimmed', () => {
    renderWithTheme(<Button>Save</Button>)
    expect(iconOpacity()).toBe(1)
  })
})

describe('1px borders take their pixel from the padding (inset box-shadow)', () => {
  const outer = (s: ReturnType<typeof flat>) => Number(s.paddingHorizontal) + Number(s.borderWidth ?? 0)

  it.each(['solid', 'soft', 'surface', 'outline'] as const)('Button %s: border + padding = space-3', (variant) => {
    renderWithTheme(<Button variant={variant}>Save</Button>)
    expect(outer(flat(screen.getByRole('button')))).toBe(12)
  })

  it('a bordered Button really has a 1px border', () => {
    renderWithTheme(<Button variant="surface">Save</Button>)
    expect(flat(screen.getByRole('button'))).toMatchObject({ borderWidth: 1, paddingHorizontal: 11 })
  })

  it.each(['solid', 'soft', 'surface', 'outline'] as const)('Badge %s: border + padding = space-1 × 1.5', (variant) => {
    renderWithTheme(<Badge variant={variant} testID="b">New</Badge>)
    expect(outer(flat(screen.getByTestId('b')))).toBe(6)
  })

  const box = (placeholder: string) => flat(screen.getByPlaceholderText(placeholder).parent!.parent!)

  // --text-field-padding: calc(var(--space-2) - var(--text-field-border-width)); soft border-width 0
  it.each([
    ['surface', 7, 1],
    ['classic', 7, 1],
    ['soft', 8, undefined],
  ] as const)('TextField %s: %ipx padding', (variant, padding, borderWidth) => {
    renderWithTheme(<TextField variant={variant} placeholder="Name" />)
    expect(box('Name').paddingHorizontal).toBe(padding)
    expect(box('Name').borderWidth).toBe(borderWidth)
  })

  it('a focused soft TextField draws its ring without moving the text', () => {
    renderWithTheme(<TextField variant="soft" placeholder="Name" />)
    act(() => { fireEvent(screen.getByPlaceholderText('Name'), 'focus') })
    expect(box('Name')).toMatchObject({ borderWidth: 1, paddingHorizontal: 7, borderColor: indigo.light[8] })
  })

  // --text-area-padding-y/x: calc(var(--space-1) × 1.5 − border) / calc(var(--space-2) − border)
  it('TextArea: both paddings lose the border width', () => {
    renderWithTheme(<><TextArea placeholder="Bio" /><TextArea variant="soft" placeholder="Soft" /></>)
    expect(box('Bio')).toMatchObject({ paddingHorizontal: 7, paddingVertical: 5, borderWidth: 1 })
    expect(box('Soft')).toMatchObject({ paddingHorizontal: 8, paddingVertical: 6 })
  })

  it('a slot of a soft TextField has no border to sit over', () => {
    renderWithTheme(
      <TextField variant="soft" placeholder="Search">
        <TextField.Slot testID="slot"><Icon /></TextField.Slot>
      </TextField>,
    )
    expect(Math.abs(Number(flat(screen.getByTestId('slot')).marginLeft))).toBe(0)
  })
})

describe('TextArea min-height (.rt-TextAreaRoot: space-8, space-9, 80px)', () => {
  it.each<[1 | 2 | 3, number, number]>([[1, 48, 53], [2, 64, 70], [3, 80, 80]])(
    'size %i: %ipx (%ipx at 110%%: the plain 80px does not scale)', (size, height, scaled) => {
      const { unmount } = renderWithTheme(<TextArea size={size} placeholder="Bio" />)
      const root = () => flat(screen.getByPlaceholderText('Bio').parent!.parent!)
      expect(root().minHeight).toBe(height)
      // .rt-TextAreaInput { flex-grow: 1 }
      expect(flat(screen.getByPlaceholderText('Bio'))).toMatchObject({ flexGrow: 1 })
      expect(flat(screen.getByPlaceholderText('Bio')).minHeight).toBeUndefined()
      unmount()
      renderWithTheme(<TextArea size={size} placeholder="Bio" />, { scaling: '110%' })
      expect(root().minHeight).toBe(scaled)
    },
  )
})

describe('CheckboxCards / RadioCards items', () => {
  // radio-cards.css .rt-RadioCardsItem { justify-content: center }; checkbox-cards.css has none
  it('RadioCards centres its content, CheckboxCards starts it', () => {
    renderWithTheme(
      <>
        <RadioCards><RadioCards.Item value="a">A</RadioCards.Item></RadioCards>
        <CheckboxCards><CheckboxCards.Item value="a">A</CheckboxCards.Item></CheckboxCards>
      </>,
    )
    expect(flat(screen.getByRole('radio')).justifyContent).toBe('center')
    expect(flat(screen.getByRole('checkbox')).justifyContent).toBe('flex-start')
  })

  // checkbox-cards.tsx / radio-cards.tsx: extractProps(props, marginPropDefs) on the Item
  it.each([
    ['CheckboxCards', CheckboxCards, 'checkbox'],
    ['RadioCards', RadioCards, 'radio'],
  ] as const)('%s.Item takes margin props', (_name, Cards, role) => {
    renderWithTheme(<Cards><Cards.Item value="a" mt={2} mx={3}>A</Cards.Item></Cards>)
    expect(flat(screen.getByRole(role))).toMatchObject({ marginTop: 8, marginLeft: 12, marginRight: 12 })
  })

  // @media (pointer: coarse) .rt-CheckboxCardsItem:active::before → gray-a4 over the fill
  it('a pressed CheckboxCards item darkens; a RadioCards item does not', () => {
    renderWithTheme(
      <>
        <RadioCards><RadioCards.Item value="a">A</RadioCards.Item></RadioCards>
        <CheckboxCards><CheckboxCards.Item value="a">A</CheckboxCards.Item></CheckboxCards>
      </>,
    )
    const bg = (role: 'radio' | 'checkbox') => flat(screen.getByRole(role)).backgroundColor
    const rest = { radio: bg('radio'), checkbox: bg('checkbox') }
    act(() => { fireEvent(screen.getByRole('checkbox'), 'pressIn') })
    act(() => { fireEvent(screen.getByRole('radio'), 'pressIn') })
    expect(bg('checkbox')).not.toBe(rest.checkbox)
    expect(bg('radio')).toBe(rest.radio)
    act(() => { fireEvent(screen.getByRole('checkbox'), 'pressOut') })
    expect(bg('checkbox')).toBe(rest.checkbox)
  })

  // base-checkbox.css .rt-variant-surface:disabled::before (no checkbox.css fill)
  it('the Checkbox of a disabled item is a transparent box with a gray-a6 ring', () => {
    renderWithTheme(
      <CheckboxCards defaultValue={['a']}>
        <CheckboxCards.Item value="a" disabled>A</CheckboxCards.Item>
      </CheckboxCards>,
    )
    const [box] = hosts(screen.getByRole('checkbox'), (s) => s.width === 16 && s.height === 16)
    expect(flat(box)).toMatchObject({ backgroundColor: 'transparent', borderWidth: 1, borderColor: slate.light.a6 })
  })
})

describe('Card :active on touch (card.css @media (pointer: coarse))', () => {
  it.each(['surface', 'classic'] as const)('%s: gray-a4 over the panel, as one opaque color', (variant) => {
    renderWithTheme(<Card variant={variant} onPress={() => {}} testID="c"><RNText>Open</RNText></Card>)
    const bg = () => String(flat(screen.getByTestId('c')).backgroundColor)
    const rest = bg()
    act(() => { fireEvent(screen.getByTestId('c'), 'pressIn') })
    expect(bg()).not.toBe(rest)
    expect(bg()).toMatch(/^#[0-9a-f]{6}$/i)
    act(() => { fireEvent(screen.getByTestId('c'), 'pressOut') })
    expect(bg()).toBe(rest)
  })
})

describe('Switch', () => {
  const track = () => hosts(screen.getByRole('switch'), (s) => s.width === 35 && s.height === 20 && s.backgroundColor !== undefined)[0]

  // switch.css: .rt-variant-surface:active → gray-a4; classic unchecked:active → gray-a5
  it.each([
    ['surface', slate.light.a3, slate.light.a4],
    ['classic', slate.light.a4, slate.light.a5],
  ] as const)('%s: the unchecked track darkens while pressed', (variant, rest, pressed) => {
    renderWithTheme(<Switch variant={variant} />)
    expect(flat(track()).backgroundColor).toBe(rest)
    act(() => { fireEvent(screen.getByRole('switch'), 'pressIn') })
    expect(flat(track()).backgroundColor).toBe(pressed)
    act(() => { fireEvent(screen.getByRole('switch'), 'pressOut') })
    expect(flat(track()).backgroundColor).toBe(rest)
  })

  it('a disabled Switch has no pressed track', () => {
    renderWithTheme(<Switch disabled />)
    const rest = flat(track()).backgroundColor
    act(() => { fireEvent(screen.getByRole('switch'), 'pressIn') })
    expect(flat(track()).backgroundColor).toBe(rest)
  })

  // .rt-SwitchThumb { transition: transform 140ms cubic-bezier(0.45, 0.05, 0.55, 0.95) }
  it('the thumb slides in 140ms on Radix\'s curve', () => {
    expect(THUMB_TIMING.duration).toBe(140)
    const radix = Easing.bezier(0.45, 0.05, 0.55, 0.95).factory()
    const ours = THUMB_TIMING.easing.factory()
    for (const t of [0.1, 0.25, 0.5, 0.75, 0.9]) expect(ours(t)).toBeCloseTo(radix(t), 6)
  })
})

describe('Progress indeterminate (progress.css)', () => {
  // Reanimated's Jest helper (typed as taking nothing outside a Jest environment)
  const animatedStyle = getAnimatedStyle as unknown as (node: unknown) => { width: string; backgroundColor: unknown; opacity: number }
  beforeEach(() => jest.useFakeTimers())
  afterEach(() => {
    jest.useRealTimers()
    mockMotion.reduced = false
  })
  const advance = (ms: number) => act(() => { jest.advanceTimersByTime(ms) })
  const indicator = () =>
    // The indicator's host view: the only one inside the track
    animatedStyle(hosts(screen.getByTestId('p'), () => true)[1])
  const width = () => parseFloat(indicator().width)

  it('reads the duration as a CSS time, 5s by default', () => {
    expect(parseDuration(undefined)).toBe(5000)
    expect(parseDuration('2s')).toBe(2000)
    expect(parseDuration('0.5s')).toBe(500)
    expect(parseDuration('800ms')).toBe(800)
    expect(parseDuration('fast')).toBe(5000)
  })

  // @keyframes rt-progress-indicator-indeterminate-grow
  it('mirrors the grow keyframes and the pulse timings', () => {
    expect(GROW_KEYFRAMES).toEqual([[0, 0.01], [0.2, 0.1], [0.3, 0.6], [0.4, 0.9], [0.5, 0.9], [1, 1]])
    // animation-delay: duration + 5s, + 7.5s; animation-duration: 2.5s, 5s alternate
    expect(PULSE).toEqual({ rest: 5000, fade: 2500, half: 5000 })
  })

  it('grows once through the keyframes and stays full', () => {
    renderWithTheme(<Progress testID="p" duration="1s" />)
    expect(width()).toBeCloseTo(1, 0)
    advance(220)
    expect(width()).toBeGreaterThanOrEqual(10)
    expect(width()).toBeLessThan(60)
    advance(230) // 450ms: holding at 0.9
    expect(width()).toBeCloseTo(90, 0)
    advance(700)
    expect(width()).toBe(100)
    // No loop: still full well after the old 2s cycle
    advance(3000)
    expect(width()).toBe(100)
  })

  it('then pulses its color: accent-track → accent-7 ↔ accent-track', () => {
    renderWithTheme(<Progress testID="p" duration="1s" />)
    const color = () => JSON.stringify(indicator().backgroundColor)
    advance(5900) // grown, resting
    const track = color()
    expect(indicator().opacity).toBe(1)
    advance(100 + PULSE.fade)
    const low = color()
    expect(low).not.toBe(track)
    advance(PULSE.half)
    expect(color()).toBe(track)
    advance(PULSE.half)
    expect(color()).toBe(low)
  })

  it('high contrast pulses its opacity instead (0.8 ↔ 1)', () => {
    renderWithTheme(<Progress testID="p" duration="1s" highContrast />)
    advance(1000 + PULSE.rest + PULSE.fade + 100)
    expect(indicator().opacity).toBeCloseTo(0.8, 2)
    advance(PULSE.half)
    expect(indicator().opacity).toBeCloseTo(1, 2)
  })

  it('is full at once and does not pulse under Reduce Motion', () => {
    mockMotion.reduced = true
    renderWithTheme(<Progress testID="p" />)
    expect(width()).toBe(100)
    const color = JSON.stringify(indicator().backgroundColor)
    advance(20000)
    expect(width()).toBe(100)
    expect(JSON.stringify(indicator().backgroundColor)).toBe(color)
  })

  it('a determinate bar ignores the duration', () => {
    renderWithTheme(<Progress testID="p" value={40} duration="1s" />)
    expect(flat(screen.getByTestId('p').children[0] as unknown as Node).width).toBe('40%')
  })
})

describe('Tabs trigger (.rt-BaseTabListTriggerInner)', () => {
  it('lays its label out with no gap', () => {
    renderWithTheme(
      <Tabs.Root defaultValue="a">
        <Tabs.List><Tabs.Trigger value="a">Account</Tabs.Trigger></Tabs.List>
      </Tabs.Root>,
    )
    const rows = hosts(screen.getByRole('tab'), (s) => s.flexDirection === 'row')
    expect(rows.length).toBeGreaterThan(0)
    for (const row of rows) expect(flat(row).gap).toBeUndefined()
  })
})

describe('Avatar fallback letter spacing (.rt-AvatarRoot:where(.rt-r-size-N))', () => {
  // letter-spacing-N of the avatar size, whatever font size the letter count picks:
  // size 1 one letter is font-size-2 (14px) with letter-spacing-1 (0.0025em)
  it.each<[1 | 4 | 5 | 9, string, number, number]>([
    [1, 'A', 14, 0.0025],
    [1, 'AB', 12, 0.0025],
    [4, 'A', 20, -0.0025],
    [5, 'A', 24, -0.00625],
    [9, 'A', 60, -0.025],
  ])('size %i "%s": %ipx at %fem', (size, fallback, fontSize, em) => {
    renderWithTheme(<Avatar size={size} fallback={fallback} />)
    const s = flat(screen.getByText(fallback))
    expect(s.fontSize).toBe(fontSize)
    expect(s.letterSpacing).toBeCloseTo(em * fontSize, 6)
  })
})
