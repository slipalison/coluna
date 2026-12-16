import type { Meta, StoryObj } from "@storybook/react-vite";
import { Stack } from "../atoms/Stack";
import { MacroSplit } from "./MacroSplit";

/**
 * A barra de divisão dos macros da meta (ADR-027): uma faixa em três partes,
 * proporcionais à energia (4, 4 e 9 kcal por grama), com a legenda e os gramas
 * em texto. A faixa é desenho (`aria-hidden`); cada parte tem o padrão do
 * grupo no prato, o mesmo da amostra. Não é a `MacroBar`, que é uma barra por
 * macro contra o alvo.
 */
const meta = {
  title: "Moléculas/MacroSplit",
  component: MacroSplit,
  args: { protein: 135, carb: 210, fat: 62, label: "Como a meta se reparte" },
} satisfies Meta<typeof MacroSplit>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrão: Story = {};

/** O cetogênico: o carboidrato quase some, mas continua na faixa e na legenda. */
export const Cetogênico: Story = {
  args: {
    protein: 128,
    carb: 25,
    fat: 150,
    labels: { protein: "Proteína", carb: "Carb. líquido", fat: "Gordura" },
  },
};

/** A 320 px, a legenda quebra o nome em vez de vazar. */
export const Estreito: Story = {
  render: (args) => (
    <Stack style={{ width: 288 }}>
      <MacroSplit {...args} />
    </Stack>
  ),
};
