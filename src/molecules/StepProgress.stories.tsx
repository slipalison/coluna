import type { Meta, StoryObj } from "@storybook/react-vite";
import { Stack } from "../atoms/Stack";
import { hourStyle } from "../theme/hour";
import { StepProgress } from "./StepProgress";

/**
 * O progresso em segmentos do primeiro acesso (ADR-027). "Passo N de M" fica à
 * vista e é o nome do `<progress>` nativo; os segmentos são `aria-hidden` e dizem o
 * estado também pela forma: o feito é cheio, o de agora é mais alto, com o
 * contorno na tinta, e o que falta é vazio. Não é o `Pager`.
 */
const meta = {
  title: "Moléculas/StepProgress",
  component: StepProgress,
  args: { step: 3, total: 9 },
  argTypes: { step: { control: { type: "range", min: 1, max: 9 } } },
} satisfies Meta<typeof StepProgress>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrão: Story = {
  render: (args) => (
    <div style={hourStyle("09:00")}>
      <StepProgress {...args} />
    </div>
  ),
};

/** O começo, o meio e o fim. */
export const DoComeçoAoFim: Story = {
  name: "Do começo ao fim",
  render: () => (
    <Stack gap={24} style={hourStyle("12:00")}>
      <StepProgress step={1} total={9} />
      <StepProgress step={5} total={9} />
      <StepProgress step={9} total={9} />
    </Stack>
  ),
};
