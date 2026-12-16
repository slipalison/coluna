import type { Meta, StoryObj } from "@storybook/react-vite";
import { hourStops } from "../theme/hour";
import { HourChip } from "./HourChip";
import { Stack } from "./Stack";

/**
 * O hexágono da hora: o horário (o nome, um `<time>`) ao lado de um hexágono
 * na cor daquela hora, com o ícone do tipo dentro. O hexágono é desenho
 * (`aria-hidden`); o horário, na tinta da hora, passa em 4,5:1 e o hexágono em
 * 3:1 a todo minuto, nos dois temas (ADR-026). Não é botão.
 */
const meta = {
  title: "Átomos/HourChip",
  component: HourChip,
  args: { time: "07:00", icon: "coffee", size: "sm" },
  argTypes: {
    size: { control: "inline-radio", options: ["sm", "md"] },
    icon: { control: "select", options: [undefined, "coffee", "utensils", "apple", "moon"] },
  },
} satisfies Meta<typeof HourChip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Um: Story = {};

/** As cinco paradas do dia (aurora, manhã, meio-dia, entardecer, noite), nos dois tamanhos. */
export const AsCincoParadas: Story = {
  name: "As cinco paradas",
  render: () => (
    <Stack gap={16}>
      {hourStops.map((parada, i) => (
        <Stack key={parada.time} direction="row" gap={24} align="center">
          <HourChip time={parada.time} icon={(["coffee", "apple", "utensils", "apple", "moon"] as const)[i]} />
          <HourChip time={parada.time} icon={(["coffee", "apple", "utensils", "apple", "moon"] as const)[i]} size="md" />
          <HourChip time={parada.time} />
        </Stack>
      ))}
    </Stack>
  ),
};
