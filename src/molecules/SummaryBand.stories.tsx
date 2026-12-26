import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Roll } from "../atoms/Roll";
import { Stack } from "../atoms/Stack";
import { ChoiceCard } from "./ChoiceCard";
import { RadioGroup } from "./RadioGroup";
import { SummaryBand } from "./SummaryBand";

/**
 * O número que muda enquanto a pessoa mexe nas opções, preso no topo. Role a
 * lista e troque o ritmo: a meta continua à vista, e o foco pelo Tab nunca para
 * debaixo dela.
 */
const meta = {
  title: "Moléculas/SummaryBand",
  component: SummaryBand,
  args: { label: "A sua meta", children: null },
} satisfies Meta<typeof SummaryBand>;

export default meta;
type Story = StoryObj<typeof meta>;

const RITMOS = Array.from({ length: 12 }, (_, i) => ({ passo: (i + 1) * 0.1, kcal: 2400 - (i + 1) * 110 }));

function Ritmo() {
  const [qual, setQual] = useState(3);
  return (
    <Stack gap={16}>
      <SummaryBand label="A sua meta">
        <Roll value={RITMOS[qual]?.kcal ?? 0} unit="kcal por dia" />
      </SummaryBand>
      <RadioGroup label="Ritmo por semana" layout="cards" align="edge">
        {RITMOS.map(({ passo, kcal }, i) => (
          <ChoiceCard
            key={kcal}
            figure={`${passo.toFixed(1).replace(".", ",")} kg`}
            title="por semana"
            selected={i === qual}
            onSelect={() => setQual(i)}
          />
        ))}
      </RadioGroup>
    </Stack>
  );
}

export const EnquantoEscolhe: Story = { name: "Enquanto a pessoa escolhe", render: () => <Ritmo /> };
