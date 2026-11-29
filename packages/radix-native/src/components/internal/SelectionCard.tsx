import React, { useState } from 'react'
import { View } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'
import { useMetrics } from '../../hooks/useMetrics'
import { useVariantColors } from '../../hooks/useVariantColors'
import { useMargins } from '../../hooks/useMargins'
import type { MarginProps } from '../../types/marginProps'
import type { SpaceToken } from '../../tokens/spacing'
import type { RadiusLevel } from '../../tokens/radius'
import type { AccentColor } from '../../tokens/colors/types'
import { useTextStyle } from '../../hooks/useTextStyle'
import type { TextSize } from '../typography/Text'
import { ToggleSurface, useToggleGeometry, type ToggleKind } from './ToggleSurface'
import { paintSurface } from './surface'
import { InsetContainer } from '../layout/InsetContext'
import { ColumnRows, AutoFitRows } from './ColumnRows'
import {
  createSelectionFamily,
  renderItemLabel,
  type SelectionFamilyRootProps,
  type SelectionItem,
  type SelectionLayoutProps,
  type SelectionShared,
} from './selectionGroup'
import type { CardItemVariant } from '../../utils/variantPalette'

export type SelectionCardSize = 1 | 2 | 3
export type SelectionCardVariant = CardItemVariant

/**
 * Radix .rt-CheckboxCardsRoot / .rt-RadioCardsRoot :where(.rt-r-size-1/2/3), the
 * same in both families:
 * - item padding-x: var(--space-3/4/5) → 12 / 16 / 24px
 * - item padding-y: calc(var(--space-3) / 1.2), calc(var(--space-4) * 0.875),
 *   calc(var(--space-5) / 1.2) → 10 / 14 / 20px
 * - item font-size: var(--font-size-2/2/3); item radius: var(--radius-3/3/4)
 * A checkbox card's padding-right is padding-x * 2 + checkbox size, leaving
 * room for the Checkbox at the trailing edge.
 */
const CARD_SIZE: Record<SelectionCardSize, { paddingX: number; paddingY: number; fontSize: TextSize; radiusLevel: RadiusLevel }> = {
  1: { paddingX: 12, paddingY: 10, fontSize: 2, radiusLevel: 3 },
  2: { paddingX: 16, paddingY: 14, fontSize: 2, radiusLevel: 3 },
  3: { paddingX: 24, paddingY: 20, fontSize: 3, radiusLevel: 4 },
}

interface CardState {
  variant: SelectionCardVariant
  color?: AccentColor
  highContrast?: boolean
  checked: boolean
  disabled: boolean
}

/** Each family's recipe with the state it decides: only a checkbox card has a pressed fill. */
const CARD_COLORS = {
  checkboxCard: function useCheckboxCardColors(state: CardState, pressed: boolean) {
    return useVariantColors('checkboxCard', { ...state, pressed })
  },
  radioCard: function useRadioCardColors(state: CardState) {
    return useVariantColors('radioCard', state)
  },
}

interface SelectionCardProps<P extends object> {
  /** Variant recipe: `checkboxCard` or `radioCard`. */
  recipe: 'checkboxCard' | 'radioCard'
  role: 'checkbox' | 'radio'
  /** The group's size: decides padding, font size of plain text and radius. */
  size: SelectionCardSize
  checked: boolean
  disabled: boolean
  onPress: () => void
  variant: SelectionCardVariant
  color?: AccentColor
  highContrast?: boolean
  /** Indicator shown at the trailing edge (checkbox cards), not interactive. */
  indicator?: { kind: ToggleKind<P>; props: P }
  /** .rt-RadioCardsItem `justify-content: center`: the content sits in the middle of the card. */
  centered?: boolean
  children?: React.ReactNode
  style?: StyleProp<ViewStyle>
}

/**
 * Internal: a Selection card — CheckboxCards.Item and RadioCards.Item. Owns the
 * card's Radix size, recipe colors, classic effect, trailing Indicator and
 * plain-text children, on a Toggle surface (role, announced state, press scale,
 * focus ring on its edge). Like Radix's `base-card.css`, its 1px border — and
 * the 2px checked outline of RadioCards — is a ring drawn over the content, so
 * content starts at the item padding and checking an item never moves it, even
 * when the consumer overrides the padding through `style`. Provides the Inset
 * values (padding − border width) to an `Inset` inside it.
 */
export function SelectionCard<P extends object>({
  recipe,
  role,
  size,
  checked,
  disabled,
  onPress,
  variant,
  color,
  highContrast,
  indicator,
  centered = false,
  children,
  style,
}: SelectionCardProps<P>) {
  const metrics = useMetrics()
  // The card's fill follows the press (the recipe decides for which family); the Toggle
  // surface composes these handlers with its own
  const [pressed, setPressed] = useState(false)
  // A card's family never changes, so the hook it calls is the same on every render
  const useColors = CARD_COLORS[recipe]
  const colors = useColors({ variant, color, highContrast, checked, disabled }, pressed && !disabled)

  const cfg = CARD_SIZE[size]
  const paddingX = metrics.px(cfg.paddingX)
  const paddingY = metrics.px(cfg.paddingY)
  const geometry = useToggleGeometry(indicator)
  const indicatorWidth = geometry?.width ?? 0
  const borderRadius = metrics.radius(cfg.radiusLevel)
  // The ring is drawn over the content (Radix ::after): checking a radio card swaps it for a
  // 2px outline (the recipe decides) without moving the content
  const surface = paintSurface(colors, borderRadius)
  // Plain-text children: Radix item font size, gray-12 (disabled gray-a9)
  const label = useTextStyle({ size: cfg.fontSize, color: colors.text })

  const paddingRight = indicator ? paddingX * 2 + indicatorWidth : paddingX
  const cardStyle: ViewStyle = {
    flexGrow: 1,
    position: 'relative',
    overflow: 'hidden',
    // .rt-CheckboxCardsItem / .rt-RadioCardsItem: display flex, align-items center, gap space-2
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: centered ? 'center' : 'flex-start',
    gap: metrics.space(2),
    paddingTop: paddingY,
    paddingRight,
    paddingBottom: paddingY,
    paddingLeft: paddingX,
  }


  return (
    <ToggleSurface
      role={role}
      checked={checked}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      color={color}
      borderRadius={borderRadius}
      style={[cardStyle, surface.style, style]}
    >
      <InsetContainer
        padding={{ top: paddingY, right: paddingRight, bottom: paddingY, left: paddingX }}
        borderWidth={CARD_BORDER_WIDTH}
        borderRadius={borderRadius}
      >
        {/* Plain strings must live inside <Text> in RN */}
        {renderItemLabel(children, label, { flexShrink: 1 })}
      </InsetContainer>
      {indicator && geometry ? (
        // Trailing edge, vertically centered (Radix CSS)
        <View
          pointerEvents="none"
          style={{ position: 'absolute', right: paddingX, top: 0, bottom: 0, justifyContent: 'center' }}
        >
          <indicator.kind.Indicator {...indicator.props} geometry={geometry} />
        </View>
      ) : null}
      {surface.over}
    </ToggleSurface>
  )
}

/** `--radio-cards-item-border-width` / `--checkbox-cards-item-border-width`: 1px in both variants. */
const CARD_BORDER_WIDTH = 1

/** The Root props CheckboxCards and RadioCards add to a Selection group's. */
export interface CardGridProps {
  /** Number of equal-width columns. Default: auto-fit (RadioCards ≥ 160px, CheckboxCards ≥ 200px, like Radix). */
  columns?: number
  /** Gap between cards as space token. Default: 4. */
  gap?: SpaceToken
}

/**
 * Internal: the grid of CheckboxCards / RadioCards. Radix radioCardsRootPropDefs /
 * checkboxCardsRootPropDefs default `columns: 'repeat(auto-fit, minmax(160px | 200px, 1fr))'`:
 * a plain pixel minimum, not scaled by --scaling.
 */
function createCardGrid(minItemWidth: number) {
  return function SelectionCardGrid({ role, accessibilityLabel, testID, style, extra: { columns, gap = 4 }, children }: SelectionLayoutProps<CardGridProps>) {
    const { space } = useMetrics()
    const resolvedGap = space(gap)
    return (
      <View role={role} accessibilityLabel={accessibilityLabel} testID={testID} style={style}>
        {columns !== undefined ? (
          <ColumnRows columns={columns} columnGap={resolvedGap} rowGap={resolvedGap} alignItems="stretch">
            {children}
          </ColumnRows>
        ) : (
          <AutoFitRows minItemWidth={minItemWidth} gap={resolvedGap}>
            {children}
          </AutoFitRows>
        )}
      </View>
    )
  }
}

// ─── Factory ────────────────────────────────────────────────────────────────────

type SelectionType = 'single' | 'multiple'

/** CheckboxCards / RadioCards Root props (sizes 1–3, default 2; default variant 'surface'). */
export type SelectionCardsProps<T extends SelectionType> =
  SelectionFamilyRootProps<T, SelectionCardSize, SelectionCardVariant> & CardGridProps

export interface SelectionCardsItemProps extends MarginProps {
  /** Unique value identifying this card. */
  value: string
  /** Disables this card (a disabled group always wins). */
  disabled?: boolean
  /** Card content. */
  children?: React.ReactNode
  style?: StyleProp<ViewStyle>
}

/** Props of a card's trailing Indicator. Radix checkbox-cards.tsx always renders a surface Checkbox. */
interface CardIndicatorProps {
  size: SelectionCardSize
  variant: 'surface'
  color?: AccentColor
  highContrast?: boolean
  checked: boolean
  disabled: boolean
  /** base-checkbox.css alone: a disabled card's Checkbox is a transparent box with a ring. */
  card: true
}

interface SelectionCardsConfig<T extends SelectionType> {
  name: string
  type: T
  /** Role of the grid (Radix: `group` for CheckboxCards, `radiogroup` for RadioCards). */
  rootRole: 'group' | 'radiogroup'
  /** Accessibility role of each card. */
  itemRole: 'checkbox' | 'radio'
  recipe: 'checkboxCard' | 'radioCard'
  /** Minimum card width of the default auto-fit grid, in plain px (Radix: RadioCards 160, CheckboxCards 200). */
  minItemWidth: number
  /** The Toggle shown at each card's trailing edge, if any (CheckboxCards). */
  kind?: ToggleKind<CardIndicatorProps>
}

/**
 * Internal: CheckboxCards and RadioCards — a Selection group of Selection
 * cards laid out in a grid. Both families are one call each.
 */
export function createSelectionCards<T extends SelectionType>({
  name,
  type,
  rootRole,
  itemRole,
  recipe,
  minItemWidth,
  kind,
}: SelectionCardsConfig<T>) {
  function ItemView({ item, children, style, m, mx, my, mt, mr, mb, ml }: SelectionCardsItemProps & { item: SelectionItem<SelectionShared<SelectionCardSize, SelectionCardVariant>> }) {
    const { size, variant, color, highContrast } = item.shared
    const margins = useMargins({ m, mx, my, mt, mr, mb, ml })
    return (
      <SelectionCard
        recipe={recipe}
        role={itemRole}
        size={size}
        checked={item.checked}
        disabled={item.disabled}
        onPress={item.select}
        variant={variant}
        color={color}
        highContrast={highContrast}
        indicator={kind && {
          kind,
          props: { size, variant: 'surface', color, highContrast, checked: item.checked, disabled: item.disabled, card: true },
        }}
        // radio-cards.css centres the item's content; checkbox-cards.css does not
        centered={recipe === 'radioCard'}
        style={[margins, style]}
      >
        {children}
      </SelectionCard>
    )
  }

  return createSelectionFamily<T, SelectionCardSize, SelectionCardVariant, CardGridProps, SelectionCardsItemProps>({
    name,
    type,
    rootRole,
    size: 2,
    Layout: createCardGrid(minItemWidth),
    Item: ItemView,
  })
}
