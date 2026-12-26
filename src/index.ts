/**
 * Coluna — o design system do Basalto.
 *
 * O consumidor importa o CSS UMA vez, na raiz do aplicativo:
 *
 *   import "@slipalison/coluna/styles.css";
 *
 * Ele não é importado daqui de dentro de propósito. Um `import "./styles.css"`
 * neste arquivo entra em qualquer bundle que toque em qualquer componente, e
 * quem só quer um tipo acaba carregando a folha inteira — inclusive em teste,
 * inclusive em Node. Deixar a folha explícita custa uma linha ao consumidor e
 * devolve o controle de quando ela entra.
 */

export { ThemeProvider, useTheme } from "./theme/ThemeProvider";
export type {
  ResolvedTheme,
  ThemeContextValue,
  ThemePreference,
  ThemeProviderProps,
} from "./theme/ThemeProvider";
export { applyHour, hourStops, hourStyle, hourVars } from "./theme/hour";
export type { HourStyle, HourVars } from "./theme/hour";

export { Activity } from "./atoms/Activity";
export type { ActivityProps } from "./atoms/Activity";
export { Badge } from "./atoms/Badge";
export type { BadgeProps } from "./atoms/Badge";
export { Brand } from "./atoms/Brand";
export type { BrandProps } from "./atoms/Brand";
export { Button } from "./atoms/Button";
export type { ButtonProps, ButtonSize, ButtonVariant } from "./atoms/Button";
export { Chip } from "./atoms/Chip";
export type { ChipProps } from "./atoms/Chip";
export { Divider } from "./atoms/Divider";
export type { DividerProps } from "./atoms/Divider";
export { Dot } from "./atoms/Dot";
export type { DotProps, DotTone } from "./atoms/Dot";
export { Grid } from "./atoms/Grid";
export type { GridProps } from "./atoms/Grid";
export { Icon, iconNames } from "./atoms/Icon";
export type { IconName, IconProps } from "./atoms/Icon";
export { HexIcon } from "./atoms/HexIcon";
export type { HexIconProps } from "./atoms/HexIcon";
export { HourChip } from "./atoms/HourChip";
export type { HourChipProps } from "./atoms/HourChip";
export { IconButton } from "./atoms/IconButton";
export type { IconButtonProps } from "./atoms/IconButton";
export { Input } from "./atoms/Input";
export type { InputProps } from "./atoms/Input";
export { Roll } from "./atoms/Roll";
export type { RollFormat, RollProps } from "./atoms/Roll";
export { Screen } from "./atoms/Screen";
export type { ScreenProps } from "./atoms/Screen";
export { SearchField } from "./atoms/SearchField";
export type { SearchFieldProps } from "./atoms/SearchField";
export { Series } from "./atoms/Series";
export type { SeriesPoint, SeriesProps } from "./atoms/Series";
export { Slat } from "./atoms/Slat";
export type { SlatProps, SlatTone } from "./atoms/Slat";
export { Stack } from "./atoms/Stack";
export type { Space, StackProps } from "./atoms/Stack";
export { Surface } from "./atoms/Surface";
export type { SurfaceProps, SurfaceRadius } from "./atoms/Surface";
export { Switch } from "./atoms/Switch";
export type { SwitchProps } from "./atoms/Switch";
export { Text } from "./atoms/Text";
export type { TextProps, TextTone, TextVariant } from "./atoms/Text";
export { VisuallyHidden } from "./atoms/VisuallyHidden";
export type { VisuallyHiddenProps } from "./atoms/VisuallyHidden";

export { DayDial } from "./molecules/DayDial";
export type { DayDialArc, DayDialProps } from "./molecules/DayDial";
export { DayLine } from "./molecules/DayLine";
export type { DayLineEffect, DayLineInterval, DayLineItem, DayLineProps } from "./molecules/DayLine";
export { Diff } from "./molecules/Diff";
export type { DiffProps } from "./molecules/Diff";
export { ChoiceCard } from "./molecules/ChoiceCard";
export type { ChoiceCardProps } from "./molecules/ChoiceCard";
export { Deck } from "./molecules/Deck";
export type { DeckProps } from "./molecules/Deck";
export { Disclosure } from "./molecules/Disclosure";
export type { DisclosureProps } from "./molecules/Disclosure";
export { EmptyState } from "./molecules/EmptyState";
export type { EmptyStateProps } from "./molecules/EmptyState";
export { Field } from "./molecules/Field";
export type { FieldControl, FieldProps } from "./molecules/Field";
export { Group } from "./molecules/Group";
export type { GroupInset, GroupProps } from "./molecules/Group";
export { Legend } from "./molecules/Legend";
export { Ruler } from "./molecules/Ruler";
export type { RulerMark, RulerProps, RulerTick } from "./molecules/Ruler";
export type { LegendItem, LegendProps, LegendSwatch, LegendTone } from "./molecules/Legend";
export { ListRow } from "./molecules/ListRow";
export type { ListRowProps } from "./molecules/ListRow";
export { MacroBar } from "./molecules/MacroBar";
export type { MacroBarProps, MacroKind } from "./molecules/MacroBar";
export { MacroSplit } from "./molecules/MacroSplit";
export type { MacroSplitProps } from "./molecules/MacroSplit";
export { NavList } from "./molecules/NavList";
export type { NavListItem, NavListProps } from "./molecules/NavList";
export { Notice } from "./molecules/Notice";
export type { NoticeProps, NoticeTone } from "./molecules/Notice";
export { Plate } from "./molecules/Plate";
export type { PlateGroup, PlateProps, PlateSlice } from "./molecules/Plate";
export { PageHeader } from "./molecules/PageHeader";
export type { PageHeaderProps } from "./molecules/PageHeader";
export { Pager } from "./molecules/Pager";
export type { PagerProps } from "./molecules/Pager";
export { RadioGroup } from "./molecules/RadioGroup";
export type { RadioGroupProps } from "./molecules/RadioGroup";
export { Rail } from "./molecules/Rail";
export type { RailItem, RailProps } from "./molecules/Rail";
export { Reckoning } from "./molecules/Reckoning";
export type { ReckoningLine, ReckoningProps } from "./molecules/Reckoning";
export { RecipeCard } from "./molecules/RecipeCard";
export type { RecipeCardProps } from "./molecules/RecipeCard";
export { ScreenHeader } from "./molecules/ScreenHeader";
export type { ScreenHeaderProps } from "./molecules/ScreenHeader";
export { SegmentedControl } from "./molecules/SegmentedControl";
export type { SegmentedControlProps, SegmentedOption } from "./molecules/SegmentedControl";
export { Sheet } from "./molecules/Sheet";
export type { SheetProps } from "./molecules/Sheet";
export { Skeleton } from "./molecules/Skeleton";
export type { SkeletonProps } from "./molecules/Skeleton";
export { Stat } from "./molecules/Stat";
export type { StatProps } from "./molecules/Stat";
export { StepProgress } from "./molecules/StepProgress";
export type { StepProgressProps } from "./molecules/StepProgress";
export { Stepper } from "./molecules/Stepper";
export type { StepperProps } from "./molecules/Stepper";
export { TabBar } from "./molecules/TabBar";
export type { TabBarProps, TabItem } from "./molecules/TabBar";
export type { ScreenAction } from "./molecules/GlassLayer";
export { TaskBar } from "./molecules/TaskBar";
export type { TaskAction, TaskBarProps } from "./molecules/TaskBar";
export { StatusLine } from "./molecules/StatusLine";
export type { StatusLineProps } from "./molecules/StatusLine";
export { SummaryBand } from "./molecules/SummaryBand";
export type { SummaryBandProps } from "./molecules/SummaryBand";
export { Tabs } from "./molecules/Tabs";
export type { TabsItem, TabsProps } from "./molecules/Tabs";

export { Toast } from "./molecules/Toast";
export type { ToastCloseReason, ToastProps } from "./molecules/Toast";

export { readToken, semanticTokens } from "./tokens/tokens";
export type { SemanticToken } from "./tokens/tokens";
