import React from 'react'
import { StyleSheet } from 'react-native'
import { screen } from '@testing-library/react-native'
import { Text, Link, Code, Heading, Strong, Em, Quote, Kbd, Button, Badge, Avatar, TextArea } from '../index'
import { SYSTEM_SERIF } from '../utils/textStyle'
import { renderWithTheme } from './helpers/render'
import { blue, indigo, red, slate } from '../tokens/colors'

const styleOf = (text: string) => StyleSheet.flatten(screen.getByText(text).props.style)

describe('Text', () => {
  it('defaults to size 3 and gray-12 when standalone', () => {
    renderWithTheme(<Text>Body</Text>)
    expect(styleOf('Body')).toMatchObject({ fontSize: 16, lineHeight: 24, color: slate.light[12] })
  })

  it('nested Text without size/color inherits from its parent', () => {
    renderWithTheme(
      <Text size={1} color="blue">
        Outer <Text weight="bold">inner</Text>
      </Text>,
    )
    const inner = styleOf('inner')
    expect(inner.fontSize).toBeUndefined()
    expect(inner.color).toBeUndefined()
    expect(inner.fontWeight).toBe('700')
  })

  // text.css `:where([data-accent-color]:not(.radix-themes)) &:where(.rt-high-contrast)`
  it('highContrast without a color is step 12 of the surrounding text’s color', () => {
    renderWithTheme(<Text color="red">a <Text highContrast>b</Text><Text>c</Text></Text>)
    expect(styleOf('b').color).toBe(red.light[12])
    expect(styleOf('c').color).toBeUndefined()
  })

  it('highContrast without a color anywhere has no color of its own', () => {
    renderWithTheme(<Text>a <Text highContrast>b</Text></Text>)
    expect(styleOf('b').color).toBeUndefined()
  })

  it('nested Text with an explicit size still applies it', () => {
    renderWithTheme(
      <Text size={1}>
        Outer <Text size={5}>big</Text>
      </Text>,
    )
    expect(styleOf('big').fontSize).toBe(20)
  })
})

describe('Link', () => {
  it('takes no touch without href or onPress', () => {
    renderWithTheme(<><Link>Plain</Link><Link href="https://example.com">Go</Link></>)
    expect(screen.getByText('Plain').props.onPress).toBeUndefined()
    expect(screen.getByText('Go').props.onPress).toBeDefined()
  })

  it('inherits size and is underlined inside running text', () => {
    renderWithTheme(
      <Text size={1}>
        Read <Link href="https://example.com">more</Link>
      </Text>,
    )
    const link = styleOf('more')
    expect(link.fontSize).toBeUndefined()
    expect(link.color).toBe(indigo.light.a11)
    expect(link.textDecorationLine).toBe('underline')
  })

  // link.css `:where([data-accent-color]:not(.radix-themes, .rt-high-contrast)) &:where([data-accent-color=''])`
  it('without a color, inside a colored text: that color at step 12, underlined', () => {
    renderWithTheme(<Text color="red">a <Link>b</Link><Text>c <Link>d</Link></Text><Link color="blue">e</Link></Text>)
    expect(styleOf('b')).toMatchObject({ color: red.light[12], textDecorationLine: 'underline', textDecorationColor: red.light.a6 })
    expect(styleOf('d').color).toBe(red.light[12])
    expect(styleOf('e').color).toBe(blue.light.a11)
  })

  it('inside a high-contrast colored text it keeps step a11 of that color', () => {
    renderWithTheme(<Text color="red" highContrast>a <Link>b</Link><Link highContrast>c</Link></Text>)
    expect(styleOf('b').color).toBe(red.light.a11)
    expect(styleOf('c').color).toBe(red.light[12])
  })

  it('trim removes the leading, like Text', () => {
    renderWithTheme(<><Link trim="both">a</Link><Text trim="both">b</Text></>)
    const { marginTop, marginBottom } = styleOf('b')
    expect(marginTop).toBeLessThan(0)
    expect(styleOf('a')).toMatchObject({ marginTop, marginBottom })
  })

  it('standalone link: size 3, no underline in auto mode', () => {
    renderWithTheme(<Link>Standalone</Link>)
    expect(styleOf('Standalone')).toMatchObject({ fontSize: 16, textDecorationLine: 'none' })
    expect(screen.getByRole('link')).toBeTruthy()
  })
})

describe('Code', () => {
  // code.css --code-variant-font-size-adjust: 0.95 × 0.95, ghost 0.95
  it('renders at 0.9025em of the surrounding text (ghost 0.95em) and uses a monospace font', () => {
    renderWithTheme(
      <Text size={5}>
        Run <Code>yarn</Code> or <Code variant="ghost">npm</Code>
      </Text>,
    )
    const code = styleOf('yarn')
    expect(code.fontSize).toBe(18) // 20 × 0.9025
    expect(styleOf('npm').fontSize).toBe(19) // 20 × 0.95
    expect(code.fontFamily).toBeTruthy()
  })

  it('adds the surrounding text’s letter spacing to its own', () => {
    renderWithTheme(<Text size={9}>a <Code variant="ghost">b</Code></Text>)
    expect(styleOf('b').letterSpacing).toBeCloseTo((-0.007 - 0.025) * 57)
  })

  // code.css .rt-variant-solid: var(--accent-a9); high contrast accent-12
  it('solid is filled with accent-a9, accent-12 in high contrast', () => {
    renderWithTheme(<><Code variant="solid">a</Code><Code variant="solid" highContrast>b</Code></>)
    expect(styleOf('a').backgroundColor).toBe(indigo.light.a9)
    expect(styleOf('b').backgroundColor).toBe(indigo.light[12])
  })

  it('without a color works in the surrounding text’s', () => {
    renderWithTheme(<Text color="red">a <Code>b</Code><Code variant="ghost">c</Code><Code variant="ghost" highContrast>d</Code></Text>)
    expect(styleOf('b')).toMatchObject({ color: red.light.a11, backgroundColor: red.light.a3 })
    expect(styleOf('c').color).toBeUndefined()
    expect(styleOf('d').color).toBe(red.light[12])
  })
})

describe('Heading', () => {
  it('has the header role and passes its size to nested text', () => {
    renderWithTheme(
      <Heading size={8}>
        Title <Strong>bold</Strong>
      </Heading>,
    )
    expect(screen.getByRole('header')).toBeTruthy()
    expect(styleOf('bold').fontSize).toBeUndefined()
  })
})

describe('Radix parity — Strong / Em / Quote', () => {
  it('standalone Strong / Em take body text gray-12; nested they inherit', () => {
    renderWithTheme(<><Strong>alone</Strong><Text color="blue">In <Em>blue</Em></Text></>)
    expect(styleOf('alone').color).toBe(slate.light[12])
    expect(styleOf('blue').color).toBeUndefined()
  })

  it('nested Strong is bold and takes no layout props', () => {
    renderWithTheme(
      <Text>
        Very <Strong>bold</Strong>
      </Text>,
    )
    const strong = styleOf('bold')
    expect(strong.fontWeight).toBe('700')
    expect(strong.flexShrink).toBeUndefined()
  })

  it('nested Em is serif italic at 1.18em with −0.025em tracking', () => {
    renderWithTheme(
      <Text size={3}>
        So <Em>much</Em>
      </Text>,
    )
    const em = styleOf('much')
    expect(em).toMatchObject({ fontSize: 19, fontStyle: 'italic', fontFamily: SYSTEM_SERIF })
    expect(em.letterSpacing).toBeCloseTo(-0.025 * 19)
    expect(em.flexShrink).toBeUndefined()
  })

  it('standalone Quote wraps children in curly quotes at 1.18 × size 3', () => {
    renderWithTheme(<Quote>Hi</Quote>)
    expect(styleOf('“Hi”')).toMatchObject({ fontSize: 19, fontStyle: 'italic', flexShrink: 1 })
  })

  it('a custom em face has its italic baked in', () => {
    renderWithTheme(
      <Text>
        So <Em>lora</Em>
      </Text>,
      { fonts: { em: 'Lora-Italic' } },
    )
    const em = styleOf('lora')
    expect(em.fontFamily).toBe('Lora-Italic')
    expect(em.fontStyle).toBeUndefined()
  })
})

describe('Custom fonts', () => {
  it('a weight with no configured face renders with fonts.regular and warns once', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
    renderWithTheme(
      <>
        <Text weight="medium">first</Text>
        <Text weight="medium">second</Text>
      </>,
      { fonts: { regular: 'Inter' } },
    )
    expect(styleOf('first')).toMatchObject({ fontFamily: 'Inter' })
    expect(styleOf('first').fontWeight).toBeUndefined()
    expect(warn.mock.calls.filter(([msg]) => String(msg).includes('"medium"'))).toHaveLength(1)
    warn.mockRestore()
  })

  it('uses the exact face when configured', () => {
    renderWithTheme(<Text weight="bold">heavy</Text>, { fonts: { regular: 'Inter', bold: 'Inter-Bold' } })
    expect(styleOf('heavy').fontFamily).toBe('Inter-Bold')
  })
})

describe('Font scaling cap', () => {
  const capOf = (text: string) => screen.getByText(text).props.maxFontSizeMultiplier

  it('body text has no cap; compact text defaults to 2', () => {
    renderWithTheme(
      <>
        <Text>body</Text>
        <Button>press</Button>
        <Badge>tag</Badge>
        <Kbd>K</Kbd>
      </>,
    )
    expect(capOf('body')).toBeUndefined()
    expect(capOf('press')).toBe(2)
    expect(capOf('tag')).toBe(2)
    expect(capOf('K')).toBe(2)
  })

  it('the Theme cap applies everywhere and a local cap wins', () => {
    renderWithTheme(
      <>
        <Text>body</Text>
        <Button>press</Button>
        <Button maxFontSizeMultiplier={3}>local</Button>
      </>,
      { maxFontSizeMultiplier: 1.5 },
    )
    expect(capOf('body')).toBe(1.5)
    expect(capOf('press')).toBe(1.5)
    expect(capOf('local')).toBe(3)
  })

  it('Avatar initials stay capped at 1', () => {
    renderWithTheme(<Avatar fallback="AB" />, { maxFontSizeMultiplier: 3 })
    expect(capOf('AB')).toBe(1)
  })

  it('TextArea is compact text', () => {
    renderWithTheme(<TextArea testID="area" />)
    expect(screen.getByTestId('area').props.maxFontSizeMultiplier).toBe(2)
  })
})

describe('Kbd', () => {
  it('forwards native view props', () => {
    renderWithTheme(<Kbd testID="key">⌘</Kbd>)
    expect(screen.getByTestId('key')).toBeTruthy()
  })

  // kbd.css --kbd-box-shadow: light ring gray-a5, drop shadow gray-a7;
  // dark ring gray-a7, bottom edge black-a11, highlight gray-a11, drop shadow black-a12.
  it.each([
    ['light', { ring: slate.light.a5, bottom: slate.light.a7, highlight: slate.light.a3, shadow: slate.light[12] }],
    ['dark', { ring: slate.dark.a7, bottom: 'rgba(0, 0, 0, 0.9)', highlight: slate.dark.a11, shadow: '#000000' }],
  ] as const)('classic bevel follows the %s appearance', (appearance, expected) => {
    renderWithTheme(<Kbd testID="key">K</Kbd>, { appearance })
    const key = screen.getByTestId('key')
    expect(StyleSheet.flatten(key.props.style)).toMatchObject({
      borderColor: expected.ring,
      borderBottomColor: expected.bottom,
      shadowColor: expected.shadow,
    })
    const highlight = (key.children[0] as unknown as { props: { style: object } }).props.style
    // Drawn as the top border of a box with the Kbd's corners, so it bends with them like the inset shadow
    const drawn = StyleSheet.flatten(highlight) as { borderTopColor?: string; borderTopWidth?: number; borderRadius?: number; backgroundColor?: string }
    expect(drawn).toMatchObject({ borderTopColor: expected.highlight, borderTopWidth: 1 })
    expect(drawn.borderRadius).toBeGreaterThan(0)
    expect(drawn.backgroundColor).toBeUndefined()
  })
})
