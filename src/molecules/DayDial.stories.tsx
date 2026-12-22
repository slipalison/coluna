import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState, type CSSProperties } from "react";
import { Button } from "../atoms/Button";
import { Stack } from "../atoms/Stack";
import { DayDial, type DayDialArc } from "./DayDial";

/**
 * O relógio do dia: um anel de 24 h (0 h no topo, marcas de 6 em 6 h) com um
 * arco por refeição, do horário dela ao da seguinte, na cor da hora dela e com
 * a espessura da fatia, e a noite tracejada (ADR-026). O relógio não calcula:
 * os arcos, os textos e o centro chegam prontos.
 *
 * A figura é `role="img"`, e o nome é o `label` seguido do `label` de cada
 * arco, na ordem. Cada arco começa num hexágono, o separador entre um e o
 * seguinte (a cor nunca é o único sinal). A largura é a do contêiner, entre 240
 * e 360 px.
 */

type Refeicao = [key: string, nome: string, hora: string, bp: number, kcal: number];

function arcos(refeicoes: readonly Refeicao[], dormir: string, comKcal = true): DayDialArc[] {
  return refeicoes.map(([key, nome, hora, bp, kcal], i) => {
    const pct = (bp / 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 });
    return {
      key,
      start: hora,
      end: refeicoes[i + 1]?.[2] ?? dormir,
      shareBp: bp,
      label: comKcal ? `${nome}, ${hora}, ${pct} % do dia, ${kcal} kcal` : `${nome}, ${hora}, ${pct} % do dia`,
    };
  });
}

const CINCO: Refeicao[] = [
  ["cafe", "Café da manhã", "07:00", 2030, 395],
  ["lanche1", "Lanche da manhã", "10:00", 950, 185],
  ["almoco", "Almoço", "12:30", 2970, 580],
  ["lanche2", "Lanche da tarde", "16:00", 1510, 295],
  ["jantar", "Jantar", "20:00", 2540, 495],
];

const OITO: Refeicao[] = [
  ["cafe", "Café da manhã", "06:30", 1500, 293],
  ["lanche1", "Lanche da manhã", "09:00", 800, 156],
  ["almoco", "Almoço", "11:30", 2400, 468],
  ["lanche2", "Lanche", "14:00", 800, 156],
  ["lanche3", "Lanche da tarde", "16:00", 800, 156],
  ["jantar", "Jantar", "18:30", 2200, 429],
  ["ceia", "Ceia", "21:00", 1000, 195],
  ["lanche4", "Lanche da noite", "22:15", 500, 97],
];

/** Quem trabalha de noite: acorda às 15:00 e dorme às 08:00. */
const MADRUGADA: Refeicao[] = [
  ["cafe", "Café da manhã", "15:00", 2000, 390],
  ["almoco", "Almoço", "19:00", 3000, 585],
  ["lanche", "Lanche", "23:30", 1500, 293],
  ["jantar", "Jantar", "03:00", 3500, 682],
];

const meta = {
  title: "Moléculas/DayDial",
  component: DayDial,
  args: {
    label: "Meta do dia de 1.950 kcal repartida em 5 refeições",
    arcs: arcos(CINCO, "23:00"),
    night: { start: "23:00", end: "07:00" },
    center: ["Meta do dia", "1.950 kcal", "em 5 refeições"],
  },
  argTypes: {
    highlighted: { control: "select", options: [undefined, ...CINCO.map(([k]) => k)] },
  },
} satisfies Meta<typeof DayDial>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A rotina de exemplo: cinco refeições, 1.950 kcal. */
export const RotinaDeExemplo: Story = { name: "Rotina de exemplo" };

/**
 * O Hoje: as duas primeiras já feitas e a próxima em destaque. A feita ganha um
 * disco com o visto (forma, e não só cor) e ", feita" no nome da figura.
 */
export const Feitas: Story = {
  name: "Com refeições feitas",
  args: {
    label: "Meta do dia de 1.950 kcal; suas opções de hoje somam 1.952 kcal",
    arcs: arcos(CINCO, "23:00").map((arco, i) => ({ ...arco, done: i < 2 })),
    highlighted: "almoco",
    center: ["Meta do dia", "1.950 kcal", "Suas opções de hoje somam 1.952 kcal"],
  },
};

/**
 * Duas refeições de meia hora seguidas, feitas, perto das 6 h e com o centro
 * comprido: os discos vão para fora do anel, menores, e não encostam um no
 * outro nem no texto.
 */
export const FeitaCurta: Story = {
  name: "Feitas, em arcos curtos",
  args: {
    label: "Meta do dia de 1.950 kcal; suas opções de hoje somam 1.952 kcal",
    arcs: arcos(
      [
        ["pre", "Pré-treino", "05:30", 800, 156],
        ["cafe", "Café da manhã", "06:00", 1700, 332],
        ["lanche", "Lanche", "06:30", 1000, 195],
        ["almoco", "Almoço", "12:30", 3500, 682],
        ["jantar", "Jantar", "19:00", 3000, 585],
      ],
      "23:00",
    ).map((arco, i) => ({ ...arco, done: i < 3 })),
    center: ["Meta do dia", "1.950 kcal", "Suas opções de hoje somam 1.952 kcal"],
  },
};

/** Uma refeição só: um arco do horário à hora de dormir. */
export const UmaRefeicao: Story = {
  name: "Uma refeição",
  args: {
    label: "Meta do dia de 1.950 kcal em 1 refeição",
    arcs: arcos([["almoco", "Almoço", "12:30", 10000, 1950]], "23:00"),
    night: { start: "23:00", end: "12:30" },
    center: ["Meta do dia", "1.950 kcal", "em 1 refeição"],
  },
};

/** Oito refeições: os arcos finos continuam separados pelo hexágono de cada um. */
export const OitoRefeicoes: Story = {
  name: "Oito refeições",
  args: {
    label: "Meta do dia de 1.950 kcal repartida em 8 refeições",
    arcs: arcos(OITO, "23:30"),
    night: { start: "23:30", end: "06:30" },
    center: ["Meta do dia", "1.950 kcal", "em 8 refeições"],
  },
};

/** A madrugada: dorme às 08:00, e a noite tracejada vai das 08:00 às 15:00. */
export const Madrugada: Story = {
  args: {
    label: "Meta do dia de 1.950 kcal repartida em 4 refeições",
    arcs: arcos(MADRUGADA, "08:00"),
    night: { start: "08:00", end: "15:00" },
    center: ["Meta do dia", "1.950 kcal", "em 4 refeições"],
  },
};

/** Sem meta: o centro sem kcal, e os arcos sem kcal no nome. */
export const SemMeta: Story = {
  name: "Sem meta",
  args: {
    label: "O dia repartido em 5 refeições",
    arcs: arcos(CINCO, "23:00", false),
    center: ["5 refeições"],
  },
};

/** Duas refeições a 30 min uma da outra: o hexágono encolhe e o arco curto continua à vista. */
export const RefeicoesPerto: Story = {
  name: "Refeições perto",
  args: {
    label: "Meta do dia de 1.950 kcal repartida em 4 refeições",
    arcs: arcos(
      [
        ["cafe", "Café da manhã", "07:00", 2000, 390],
        ["lanche", "Lanche", "07:30", 500, 98],
        ["almoco", "Almoço", "12:30", 4000, 780],
        ["jantar", "Jantar", "19:00", 3500, 682],
      ],
      "23:00",
    ),
    night: { start: "23:00", end: "07:00" },
    center: ["Meta do dia", "1.950 kcal", "em 4 refeições"],
  },
};

/** Destacado: o arco do almoço com o contorno na tinta (o item da linha sob o ponteiro ou com o foco). */
export const Destacado: Story = { args: { highlighted: "almoco" } };

/**
 * A 320 px de tela (uma aba do celular) o relógio tem 240 px, e o centro mais
 * longo, de três linhas, vai para baixo do anel (ADR-029).
 */
export const Em320px: Story = {
  name: "A 320 px",
  args: { ...Feitas.args },
  render: (args) => (
    <div style={{ width: "240px" }}>
      <DayDial {...args} />
    </div>
  ),
};

/**
 * Só o texto a 200 % a 320 px (as letras dobradas no contêiner): o centro desce
 * para baixo do anel e as horas vão para dentro dele (ADR-029).
 */
export const TextoA200: Story = {
  name: "Texto a 200 %, a 320 px",
  args: { ...Feitas.args },
  render: (args) => (
    <div
      style={
        {
          width: "240px",
          fontSize: "34px",
          "--co-text-13": "26px",
          "--co-text-14": "28px",
          "--co-text-30": "60px",
        } as CSSProperties
      }
    >
      <DayDial {...args} />
    </div>
  ),
};

/** A coluna do desktop: o relógio para nos 360 px. */
export const Em1440px: Story = {
  name: "A 1440 px",
  render: (args) => (
    <div style={{ width: "480px" }}>
      <DayDial {...args} />
    </div>
  ),
};

/** Os arcos mudam: cada um desliza para a forma nova (com menos movimento, esmaece). */
export const RedesenhaAoVivo: Story = {
  name: "Redesenha ao vivo",
  render: function AoVivo(args) {
    const [cedo, trocar] = useState(false);
    const refeicoes = CINCO.map((r): Refeicao => (cedo && r[0] === "cafe" ? [r[0], r[1], "06:00", 2400, 468] : r));
    return (
      <Stack gap={16}>
        <div>
          <Button variant="secondary" onClick={() => trocar((v) => !v)}>
            {cedo ? "Café às 07:00" : "Café às 06:00"}
          </Button>
        </div>
        <DayDial {...args} arcs={arcos(refeicoes, "23:00")} night={{ start: "23:00", end: cedo ? "06:00" : "07:00" }} />
      </Stack>
    );
  },
};
