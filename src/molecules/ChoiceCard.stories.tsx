import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { ChoiceCard } from "./ChoiceCard";
import { RadioGroup } from "./RadioGroup";

/**
 * A opção de uma escolha única que merece mais que uma linha. Mora num
 * `RadioGroup` com `layout="cards"` ou `layout="tiles"`, que dá o nome, o Tab
 * único e as setas.
 */
const meta = {
  title: "Moléculas/ChoiceCard",
  component: ChoiceCard,
  args: { title: "Perder peso", selected: false, onSelect: () => {} },
} satisfies Meta<typeof ChoiceCard>;

export default meta;
type Story = StoryObj<typeof meta>;

function Objetivo() {
  const [valor, setValor] = useState("lose");
  const opcao = (id: string) => ({ selected: valor === id, onSelect: () => setValor(id) });
  return (
    <RadioGroup label="Objetivo" layout="cards" align="edge">
      <ChoiceCard {...opcao("lose")} icon="trending-down" title="Perder peso" description="Comer um pouco menos do que gasta" />
      <ChoiceCard {...opcao("keep")} icon="target" title="Manter o peso" description="Comer o que gasta" />
      <ChoiceCard {...opcao("gain")} icon="trending-up" title="Ganhar peso" unavailable="Falta o peso de hoje." />
    </RadioGroup>
  );
}

/** Com o hexágono, o nome e a frase. A última diz por que ainda não dá. */
export const EmCartoes: Story = {
  name: "Em cartões, com o hexágono",
  render: () => (
    <div style={{ maxWidth: "390px" }}>
      <Objetivo />
    </div>
  ),
};

function Refeicoes() {
  const [valor, setValor] = useState(4);
  return (
    <RadioGroup label="Refeições por dia" layout="tiles" align="edge">
      {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
        <ChoiceCard
          key={n}
          figure={n}
          title={n === 1 ? "refeição" : "refeições"}
          selected={valor === n}
          onSelect={() => setValor(n)}
        />
      ))}
    </RadioGroup>
  );
}

/** Em fileira, com o número grande. A fileira quebra quando falta largura. */
export const EmFileira: Story = {
  name: "Em fileira, com o número grande",
  render: () => (
    <div style={{ maxWidth: "390px" }}>
      <Refeicoes />
    </div>
  ),
};
