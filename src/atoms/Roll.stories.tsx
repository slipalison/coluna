import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { DayDial } from "../molecules/DayDial";
import { MacroBar } from "../molecules/MacroBar";
import { MacroSplit } from "../molecules/MacroSplit";
import { Stat } from "../molecules/Stat";
import { Button } from "./Button";
import { Roll } from "./Roll";
import { Stack } from "./Stack";
import { Text } from "./Text";

/**
 * O número que rola quando muda: as kcal, os gramas, o fator (ADR-028). Cada
 * dígito desliza do velho ao novo em 700 ms. O leitor de tela lê só o número
 * final.
 *
 * **Toque em "Mudar".** Com `prefers-reduced-motion` (no Chrome, em
 * Ferramentas do desenvolvedor, Renderização), o número não rola: o valor novo
 * esmaece em 120 ms.
 */
const meta = {
  title: "Átomos/Roll",
  component: Roll,
  args: { value: 1950 },
  argTypes: { format: { control: "select", options: ["int", "dec", "signed"] } },
} satisfies Meta<typeof Roll>;

export default meta;
type Story = StoryObj<typeof meta>;

function Formatos() {
  const [segundo, definir] = useState(false);
  return (
    <Stack gap={24}>
      <Stat label="Meta do dia (inteiro)" value={<Roll value={segundo ? 2140 : 1950} />} unit="kcal" />
      <Stat label="Fator (decimal)" value={<Roll value={segundo ? 1.55 : 1.38} format="dec" decimals={2} />} size="md" />
      <Stat label="Diferença (com sinal)" value={<Roll value={segundo ? 190 : -15} format="signed" />} unit="kcal" size="md" />
      <Text>
        Na linha de texto: arroz, <Roll value={segundo ? 135 : 98} /> g por porção.
      </Text>
      <div>
        <Button onClick={() => definir((antes) => !antes)}>Mudar</Button>
      </div>
    </Stack>
  );
}

export const Claro: Story = {
  name: "Os três formatos — claro",
  globals: { tema: "light" },
  render: () => <Formatos />,
};

export const Escuro: Story = {
  name: "Os três formatos — escuro",
  globals: { tema: "dark" },
  render: () => <Formatos />,
};

/** Um só, para mexer no valor pelos controles. */
export const UmValor: Story = { name: "Um valor" };

const gramasQueRolam = (gramas: number) => <Roll value={gramas} />;

/**
 * O número rolando **dentro das peças de número**: o centro do `DayDial`, a
 * `MacroSplit` (pelo `format`) e a `MacroBar` (pelo `valueContent`, com o
 * `valueText` dando o nome da barra).
 */
function NasPecas() {
  const [segundo, setSegundo] = useState(false);
  const kcal = segundo ? 2140 : 1950;
  const proteina = segundo ? 150 : 135;
  return (
    <Stack gap={24}>
      <DayDial
        label={`Meta do dia de ${kcal} kcal`}
        arcs={[{ key: "almoco", start: "12:30", end: "20:00", shareBp: 4000, label: "Almoço, 12:30" }]}
        center={[
          "Meta do dia",
          <Roll key="kcal" value={kcal} unit="kcal" />,
          "em 1 refeição",
        ]}
      />
      <MacroSplit
        protein={proteina}
        carb={210}
        fat={62}
        label="Como a meta se reparte"
        format={gramasQueRolam}
      />
      <MacroBar
        name="Proteína"
        value={proteina}
        target={160}
        valueText={`${proteina} g`}
        valueContent={<Roll value={proteina} unit="g" />}
      />
      <div>
        <Button onClick={() => setSegundo((antes) => !antes)}>Mudar</Button>
      </div>
    </Stack>
  );
}

export const NasPeçasClaro: Story = {
  name: "Nas peças de número — claro",
  globals: { tema: "light" },
  render: () => <NasPecas />,
};

export const NasPeçasEscuro: Story = {
  name: "Nas peças de número — escuro",
  globals: { tema: "dark" },
  render: () => <NasPecas />,
};

