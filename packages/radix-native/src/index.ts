// radix-native — public entry point

// Theme
export { Theme } from './theme/Theme'
export { createTheme } from './theme/createTheme'
export { useThemeContext } from './hooks/useThemeContext'
export { useColor } from './hooks/useColor'
export type { SafeAreaInsets } from './theme/theme.types'
export type { ColorName, ColorStep, SolidStep, AlphaStep } from './hooks/useResolveColor'
export { useMetrics, type UseMetricsOptions } from './hooks/useMetrics'
export type { Metrics, RadiusShape } from './utils/metrics'
export { useResolveSpace } from './hooks/useResolveSpace'
export { useMargins } from './hooks/useMargins'
export { usePressScale, AnimatedPressable } from './hooks/usePressScale'
export type {
  ThemeProps,
  ThemeContextValue,
  ThemeAppearance,
  ThemeColor,
  ThemeFonts,
  ColorScaleOverride,
  ColorOverrides,
  AccentColor,
  GrayColor,
  RadiusToken,
  ScalingMode,
  ThemeChangeHandlers,
} from './theme/theme.types'

// Native prop types
export type { NativeViewProps, NativePressableProps, NativeTextProps } from './types/nativeProps'
export type { MarginProps, MarginValue } from './types/marginProps'
export type { LayoutProps, PaddingProps, GapProps } from './types/layoutProps'

// Utils
export { applyScaling } from './utils/applyScaling'
export { resolveSpace } from './utils/resolveSpace'
export { resolveColor } from './utils/resolveColor'
export { getClassicEffect } from './utils/classicEffect'
export { resolveFont, FONT_WEIGHT } from './utils/resolveFont'

// Components — Layout
export { Box, type BoxProps } from './components/layout'
export {
  Flex, type FlexProps, type FlexDirection, type FlexAlign, type FlexJustify, type FlexWrap,
} from './components/layout'
export {
  Grid, type GridProps, type GridAlign, type GridJustify,
} from './components/layout'
export { Separator, type SeparatorProps, type SeparatorSize } from './components/layout'
export { Card, type CardProps, type CardSize, type CardVariant } from './components/layout'
export { Inset, type InsetProps, type InsetSide, type InsetClip, type InsetPadding } from './components/layout'
export { Container, type ContainerProps, type ContainerSize, type ContainerAlign } from './components/layout'
export { Section, type SectionProps, type SectionSize } from './components/layout'
export { AspectRatio, type AspectRatioProps } from './components/layout'
export { ScrollArea, type ScrollAreaProps, type ScrollAreaSize, type ScrollAreaScrollbars, type ScrollAreaType, type ScrollAreaRef } from './components/layout'

// Components — Typography
export {
  Text, type TextProps, type TextSize, type TextWeight, type TextAlign, type TextWrap, type TextTrim,
  Heading, type HeadingProps, type HeadingSize,
  Link, type LinkProps, type LinkUnderline,
  Blockquote, type BlockquoteProps,
  Em, type EmProps,
  Strong, type StrongProps,
  Code, type CodeProps, type CodeVariant,
  Kbd, type KbdProps, type KbdVariant,
  Quote, type QuoteProps,
} from './components/typography'

// Components — Display
export {
  Badge, type BadgeProps, type BadgeSize, type BadgeVariant,
  Avatar, type AvatarProps, type AvatarSize, type AvatarVariant,
  Callout, type CalloutRootProps, type CalloutIconProps, type CalloutTextProps, type CalloutSize, type CalloutVariant,
  DataList, type DataListRootProps, type DataListItemProps, type DataListLabelProps, type DataListValueProps,
  type DataListSize, type DataListOrientation, type DataListTrim, type DataListItemAlign,
  Table, type TableRootProps, type TableSectionProps, type TableRowProps, type TableCellProps,
  type TableSize, type TableVariant, type TableLayout, type TableLength, type TableRowAlign, type TableCellJustify,
} from './components/display'

// Components — Actions
export {
  Button, type ButtonProps, type ButtonSize, type ButtonVariant,
  IconButton, type IconButtonProps, type IconButtonSize, type IconButtonVariant,
  Checkbox, type CheckboxProps, type CheckboxSize, type CheckboxVariant, type CheckedState,
  CheckboxGroup, type CheckboxGroupProps, type CheckboxGroupItemProps,
  CheckboxCards, type CheckboxCardsProps, type CheckboxCardsItemProps, type CheckboxCardsVariant,
  Switch, type SwitchProps, type SwitchSize, type SwitchVariant,
  Radio, type RadioProps, type RadioSize, type RadioVariant,
  RadioGroup, type RadioGroupProps, type RadioGroupItemProps,
  RadioCards, type RadioCardsProps, type RadioCardsItemProps, type RadioCardsVariant,
  SegmentedControl, type SegmentedControlRootProps, type SegmentedControlItemProps, type SegmentedControlSize, type SegmentedControlVariant,
} from './components/actions'

// Components — Feedback
export {
  Spinner, type SpinnerProps, type SpinnerSize,
  Progress, type ProgressProps, type ProgressSize, type ProgressVariant,
  Skeleton, type SkeletonProps,
} from './components/feedback'

// Components — Navigation
export {
  Tabs, type TabsRootProps, type TabsListProps, type TabsTriggerProps, type TabsContentProps,
  TabNav, type TabNavRootProps, type TabNavLinkProps,
  type TabListSize, type TabListWrap, type TabListJustify,
} from './components/navigation'

// Components — Overlays
export {
  Dialog, type DialogRootProps, type DialogContentProps, type DialogSlotProps, type DialogSize,
  AlertDialog,
  Popover, type PopoverRootProps, type PopoverContentProps, type PopoverSlotProps, type PopoverSize,
  HoverCard, type HoverCardRootProps, type HoverCardContentProps, type HoverCardSize,
  Tooltip, type TooltipProps,
  DropdownMenu, type DropdownMenuRootProps, type MenuContentProps, type MenuItemProps, type MenuCheckboxItemProps,
  type MenuRadioGroupProps, type MenuRadioItemProps, type MenuSubProps, type MenuSelectEvent, type MenuSize, type MenuVariant,
  ContextMenu, type ContextMenuRootProps, type ContextMenuTriggerProps,
} from './components/overlays'

// Components — Utilities
export {
  VisuallyHidden, type VisuallyHiddenProps,
  AccessibleIcon, type AccessibleIconProps,
} from './components/utilities'

// Components — Forms
export {
  TextField, type TextFieldProps, type TextFieldSlotProps, type TextFieldSize, type TextFieldVariant,
  TextArea, type TextAreaProps, type TextAreaSize, type TextAreaVariant,
  Slider, type SliderProps, type SliderSize, type SliderVariant,
  Select, type SelectRootProps, type SelectTriggerProps, type SelectContentProps, type SelectItemProps,
  type SelectSize, type SelectTriggerVariant, type SelectContentVariant,
} from './components/forms'

// Playground
export { ThemeControls, type ThemeControlsProps } from './components/playground'

// Tokens
export { space, type SpaceToken, type MarginToken } from './tokens/spacing'
export { fontSize, lineHeight, headingLineHeight, letterSpacingEm, type FontSizeToken } from './tokens/typography'
export { getRadius, getFullRadius, getRadiusThumb, type RadiusLevel } from './tokens/radius'
export { scalingMap } from './tokens/scaling'
