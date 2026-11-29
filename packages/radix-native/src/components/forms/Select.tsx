import React, { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState } from 'react'
import { Pressable, Text as RNText, View } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'
import { useControllableState } from '../../hooks/useControllableState'
import { useMargins } from '../../hooks/useMargins'
import { useMetrics } from '../../hooks/useMetrics'
import { useTextStyle } from '../../hooks/useTextStyle'
import { useVariantColors } from '../../hooks/useVariantColors'
import type { PlacementStrategy } from '../../utils/anchoredPlacement'
import type { AnchoredPlacementProps } from '../internal/AnchoredContent'
import { useCollection, useCollectionItem, type CollectionParts } from '../internal/collection'
import { useControl } from '../internal/control'
import { plainText, renderContentText } from '../internal/contentText'
import { itemRow, ListLabel, ListRow, ListSeparator, ListSiblings, rowCenter, useAfterItem, useListMetrics, type ListLook } from '../internal/ListRows'
import { anchorRef, createOverlayContext, useOverlayState, type OverlayState } from '../internal/overlayRoot'
import { createPortalContext } from '../internal/portalContext'
import { PopperContent } from '../internal/PopperContent'
import type { AccentColor } from '../../tokens/colors/types'
import type { RadiusToken } from '../../theme/theme.types'
import type { MarginProps } from '../../types/marginProps'
import type { MenuVariant, SelectTriggerVariant } from '../../utils/variantPalette'
import { paintSurface } from '../internal/surface'

// ─── Types ────────────────────────────────────────────────────────────────────

export type SelectSize = 1 | 2 | 3
export type { SelectTriggerVariant }
export type SelectContentVariant = MenuVariant

export interface SelectRootProps {
  /** Default: 2. Sizes both the trigger and the content. */
  size?: SelectSize
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  disabled?: boolean
  children?: React.ReactNode
}

export interface SelectTriggerProps extends MarginProps {
  /** Default: 'surface'. */
  variant?: SelectTriggerVariant
  color?: AccentColor
  radius?: RadiusToken
  /** Shown when there is no value. */
  placeholder?: React.ReactNode
  style?: StyleProp<ViewStyle>
  testID?: string
  accessibilityLabel?: string
  /** Replaces the selected item's text in the trigger. */
  children?: React.ReactNode
}

export interface SelectContentProps extends AnchoredPlacementProps {
  /** Default: 'solid'. */
  variant?: SelectContentVariant
  color?: AccentColor
  highContrast?: boolean
  /** Default: 'item-aligned' (Radix): the selected item over the trigger. 'popper' places it below. */
  position?: 'item-aligned' | 'popper'
  style?: StyleProp<ViewStyle>
  testID?: string
  children?: React.ReactNode
}

export interface SelectItemProps {
  /** Required; `''` is reserved for "no value" (the placeholder). */
  value: string
  disabled?: boolean
  /** The text shown in the trigger when selected (default: the item's text). */
  textValue?: string
  testID?: string
  children?: React.ReactNode
}

// ─── Size mappings (select.css) ───────────────────────────────────────────────

// `icon` is the ChevronDownIcon's own 9px (size 3: 11px), not scaled
const TRIGGER: Record<SelectSize, { height: number; padX: number; ghostPadY: number; ghostPadX: number; gap: number; font: 1 | 2 | 3; radius: 1 | 2 | 3; icon: number }> = {
  1: { height: 24, padX: 8, ghostPadY: 4, ghostPadX: 8, gap: 4, font: 1, radius: 1, icon: 9 },
  2: { height: 32, padX: 12, ghostPadY: 4, ghostPadX: 8, gap: 6, font: 2, radius: 2, icon: 9 },
  3: { height: 40, padX: 16, ghostPadY: 6, ghostPadX: 12, gap: 8, font: 3, radius: 3, icon: 11 },
}

// ─── Context ──────────────────────────────────────────────────────────────────

interface SelectContextValue extends OverlayState {
  size: SelectSize
  value: string | undefined
  setValue: (v: string) => void
  disabled: boolean
  /** The content's rows in order, known before it ever opens (Content renders them once just to register). */
  entries: readonly Entry[]
  rows: CollectionParts<Entry>
  /** The trigger's padding-x: where its value text starts (item-aligned placement). */
  triggerPadX: number
  setTriggerPadX: (px: number) => void
}

type Entry = { kind: 'item'; value: string; label: React.ReactNode } | { kind: 'label' | 'spaced-label' } | { kind: 'separator' }

/**
 * True while Content renders its children only to know its rows: the trigger shows the selected
 * item's text before the list ever opens, and item-aligned placement needs the rows above it
 * (RN can't mirror an item's text like Radix). Content is always mounted for that pass, so a
 * consumer's component inside it renders there and again in the open list.
 */
const RegisteringContext = createContext(false)

/**
 * A row of the list as a part of Select: in the registering pass it tells the root its entry
 * and draws nothing; in the open list it draws `Row`. The whole protocol, for every kind of row.
 */
function rowPart<P extends object>(name: string, useEntry: (props: P) => Entry, Row: React.ComponentType<P>) {
  function Part(props: P) {
    const ctx = useContext(Select_.Context)
    const registering = useContext(RegisteringContext)
    useCollectionItem(ctx?.rows, useEntry(props), registering)
    return registering ? null : <Row {...props} />
  }
  Part.displayName = `Select.${name}`
  return Part
}

const LABEL: Entry = { kind: 'label' }
const SPACED_LABEL: Entry = { kind: 'spaced-label' }
const SEPARATOR: Entry = { kind: 'separator' }

const Select_ = createOverlayContext<SelectContextValue>('Select')
const useSelect = Select_.use
/** The list's item colors (Content's variant, color, high contrast); bridged to the rows in the portal. */
const ContentContext = createPortalContext<ListLook | null>('Select content', null)

// ─── Root ─────────────────────────────────────────────────────────────────────

function SelectRoot({
  size = 2, value: valueProp, defaultValue, onValueChange, open: openProp, defaultOpen = false, onOpenChange, disabled = false, children,
}: SelectRootProps) {
  const [value, setValue] = useControllableState<string | undefined>({ prop: valueProp, defaultProp: defaultValue, onChange: onValueChange as (v: string | undefined) => void })
  const overlay = useOverlayState({ open: openProp, defaultOpen, onOpenChange })
  const [triggerPadX, setTriggerPadX] = useState(0)
  const { items: entries, parts: rows } = useCollection<Entry>()
  const ctx = useMemo<SelectContextValue>(() => ({
    ...overlay, size, value, setValue: (v: string) => setValue(v), disabled, entries, rows, triggerPadX, setTriggerPadX,
  }), [overlay, size, value, setValue, disabled, entries, rows, triggerPadX])
  return <Select_.Provider value={ctx}>{children}</Select_.Provider>
}
SelectRoot.displayName = 'Select.Root'

// ─── Trigger ──────────────────────────────────────────────────────────────────

/** A ChevronDownIcon stand-in. */
function Chevron({ size, color }: { size: number; color: string }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{
        width: size * 0.55, height: size * 0.55, marginTop: -size * 0.25,
        borderRightWidth: 1.5, borderBottomWidth: 1.5, borderColor: color, transform: [{ rotate: '45deg' }],
      }} />
    </View>
  )
}

function SelectTrigger({
  variant = 'surface', color, radius, placeholder, m, mx, my, mt, mr, mb, ml, style, testID, accessibilityLabel, children,
}: SelectTriggerProps) {
  const ctx = useSelect('Trigger')
  const metrics = useMetrics({ radius })
  const margins = useMargins({ m, mx, my, mt, mr, mb, ml })
  const cfg = TRIGGER[ctx.size]
  const colors = useVariantColors('selectTrigger', { variant, color, disabled: ctx.disabled, open: ctx.open })
  const showPlaceholder = ctx.value === undefined || ctx.value === ''
  const text = useTextStyle({ size: cfg.font, color: showPlaceholder ? colors.placeholder : colors.text, compact: true, truncate: true })
  const ghost = variant === 'ghost'
  const borderRadius = metrics.radius(cfg.radius, 'pill')
  const padX = metrics.px(ghost ? cfg.ghostPadX : cfg.padX)
  // Where the value text starts, for item-aligned placement
  const { setTriggerPadX } = ctx
  useLayoutEffect(() => { setTriggerPadX(padX) }, [setTriggerPadX, padX])

  const selectedEntry = ctx.entries.find((e) => e.kind === 'item' && e.value === ctx.value)
  const label = children ?? (showPlaceholder ? placeholder : selectedEntry?.kind === 'item' ? selectedEntry.label : undefined)
  // Text written in several pieces (`Option {name}`) reads as one text; a loose string never reaches the View
  const labelText = plainText(label)
  const content = renderContentText(label, (value) => (
    <RNText {...text.textProps} style={[text.style, { flexShrink: 1 }]}>{value}</RNText>
  ))

  const surface = paintSurface(colors, borderRadius)
  const toggleOpen = useCallback(() => ctx.setOpen(!ctx.open), [ctx])
  // No press scale (plain Pressable); named by the consumer's label, its value read as accessibilityValue
  const control = useControl({
    props: { testID, accessibilityLabel },
    children: null,
    role: 'combobox',
    onPress: toggleOpen,
    disabled: ctx.disabled,
    state: { expanded: ctx.open },
    focusRing: { color, borderRadius },
  })

  const triggerStyle: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'flex-start',
    gap: metrics.px(cfg.gap),
    paddingHorizontal: padX,
    ...(ghost
      // ghost: fit-content height, padding offset by an equal negative margin
      ? { paddingVertical: metrics.px(cfg.ghostPadY), marginVertical: -metrics.px(cfg.ghostPadY), marginHorizontal: -padX }
      : { height: metrics.px(cfg.height) }),
    ...margins,
  }

  return (
    <Pressable
      {...control.pressableProps}
      ref={anchorRef(ctx.anchor)}
      accessibilityValue={labelText ? { text: labelText } : undefined}
      style={[triggerStyle, surface.style, style]}
    >
      {content}
      <Chevron size={cfg.icon} color={colors.icon} />
      {surface.over}
      {control.focusRing}
    </Pressable>
  )
}
SelectTrigger.displayName = 'Select.Trigger'

// ─── Content ──────────────────────────────────────────────────────────────────

function SelectContent({
  variant = 'solid', color, highContrast, position = 'item-aligned', side = 'bottom', sideOffset = 4, align = 'start', children, ...props
}: SelectContentProps) {
  const ctx = useSelect('Content')
  const list = useListMetrics(ctx.size)
  const close = useCallback(() => ctx.setOpen(false), [ctx])
  const look = useMemo(() => ({ variant, color, highContrast }), [variant, color, highContrast])

  // The centre of the selected item's row (else the first item's), from the heights the rows render with
  const selected = ctx.entries.findIndex((e) => e.kind === 'item' && e.value === ctx.value)
  const target = selected >= 0 ? selected : ctx.entries.findIndex((e) => e.kind === 'item')
  const center = rowCenter(list, ctx.entries.map((e) => e.kind), target)
  const strategy = useMemo<PlacementStrategy | undefined>(() => position === 'item-aligned'
    ? { kind: 'item-aligned', rowCenter: center, textInset: list.padding + list.gutter, anchorTextInset: ctx.triggerPadX }
    : undefined, [position, center, list.padding, list.gutter, ctx.triggerPadX])

  return (
    <>
      {/* Always mounted, renders nothing: lets the trigger show the selected text before the list opens */}
      <RegisteringContext.Provider value><ListSiblings>{children}</ListSiblings></RegisteringContext.Provider>
      <ContentContext.Provider value={look}>
        <PopperContent
          padding={list.padding}
          borderRadius={list.borderRadius}
          accessibilityRole="list"
          open={ctx.open}
          onDismiss={close}
          anchor={ctx.anchor}
          modal
          matchAnchorWidth
          strategy={strategy}
          // A list taller than the screen opens scrolled to the selected item
          scrollToY={center}
          side={side} sideOffset={sideOffset} align={align}
          {...props}
        >
          <ListSiblings>{children}</ListSiblings>
        </PopperContent>
      </ContentContext.Provider>
    </>
  )
}
SelectContent.displayName = 'Select.Content'

// ─── Items ────────────────────────────────────────────────────────────────────


/** `.rt-SelectItem`: the left gutter is always reserved, and the right padding equals it. */
function SelectItemRow({ value, disabled, testID, children }: SelectItemProps) {
  const ctx = useSelect('Item')
  const look = useContext(ContentContext)
  const list = useListMetrics(ctx.size)
  const checked = ctx.value === value
  return (
    <ListRow
      list={list}
      look={look ?? DEFAULT_LOOK}
      paddingLeft={list.gutter}
      paddingRight={list.gutter}
      accessibilityRole="menuitem"
      accessibilityState={{ selected: checked }}
      disabled={disabled}
      checked={checked}
      onPress={() => {
        ctx.setValue(value)
        ctx.setOpen(false)
      }}
      testID={testID}
    >
      {children}
    </ListRow>
  )
}

const DEFAULT_LOOK: ListLook = { variant: 'solid' }

const SelectItem = itemRow(rowPart<SelectItemProps>(
  'Item',
  (props) => ({ kind: 'item', value: props.value, label: props.textValue ?? props.children }),
  SelectItemRow,
))

function SelectGroup({ children }: { children?: React.ReactNode }) {
  // No row of its own: in the registering pass only its rows count
  const registering = useContext(RegisteringContext)
  const rows = <ListSiblings>{children}</ListSiblings>
  return registering ? rows : <View>{rows}</View>
}
SelectGroup.displayName = 'Select.Group'

const SelectLabel = rowPart('Label', () => (useAfterItem() ? SPACED_LABEL : LABEL), function SelectLabelRow({ children }: { children?: React.ReactNode }) {
  const ctx = useSelect('Label')
  const list = useListMetrics(ctx.size)
  return <ListLabel list={list} paddingLeft={list.gutter} paddingRight={list.gutter}>{children}</ListLabel>
})

const SelectSeparator = rowPart('Separator', () => SEPARATOR, function SelectSeparatorRow() {
  const ctx = useSelect('Separator')
  const list = useListMetrics(ctx.size)
  return <ListSeparator list={list} marginLeft={list.gutter} marginRight={list.padX} />
})

/**
 * Picks one value from a list, like Radix Themes `Select`: a trigger in
 * surface / classic / soft / ghost and a list in solid / soft. By default the
 * list opens with the selected item over the trigger (Radix `item-aligned`);
 * `position="popper"` places it below.
 */
export const Select = Object.assign(SelectRoot, {
  Root: SelectRoot,
  Trigger: SelectTrigger,
  Content: SelectContent,
  Item: SelectItem,
  Group: SelectGroup,
  Label: SelectLabel,
  Separator: SelectSeparator,
})
