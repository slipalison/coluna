import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Button } from "../atoms/Button";
import { Stack } from "../atoms/Stack";
import { Text } from "../atoms/Text";
import { DayDial } from "./DayDial";
import { DayLine, type DayLineItem } from "./DayLine";

/**
 * A linha do dia: as refeições em pé, cada uma com o hexágono da hora no
 * trilho, ligado ao seguinte por um fio que passa da cor de uma hora à da
 * outra, e a faixa do intervalo entre elas, com o efeito em texto e ícone
 * (ADR-026). O conteúdo de cada item é de quem usa; aqui, o do protótipo
 * (nome, tipo, kcal, % do dia, "Editar" e a barra).
 *
 * Com 7 e 8 refeições ela fica compacta, sem tirar texto. Reordenar anda por
 * `flip`; com `prefers-reduced-motion`, esmaece.
 */

interface Refeicao {
  key: string;
  time: string;
  name: string;
  kind: "café" | "principal" | "lanche" | "dormir";
  slots: number;
  kcal: number;
  pct: number;
}

const ICONE = { café: "coffee", principal: "utensils", lanche: "apple", dormir: "moon" } as const;

/** A rotina de exemplo do protótipo (CONTRATO.md): 1.950 kcal em 5 refeições. */
const ROTINA_DE_EXEMPLO: Refeicao[] = [
  { key: "cafe", time: "07:00", name: "Café da manhã", kind: "café", slots: 2, kcal: 395, pct: 20 },
  { key: "lanche1", time: "10:00", name: "Lanche da manhã", kind: "lanche", slots: 1, kcal: 185, pct: 10 },
  { key: "almoco", time: "12:30", name: "Almoço", kind: "principal", slots: 2, kcal: 580, pct: 30 },
  { key: "lanche2", time: "16:00", name: "Lanche da tarde", kind: "lanche", slots: 1, kcal: 295, pct: 15 },
  { key: "jantar", time: "20:00", name: "Jantar", kind: "principal", slots: 1, kcal: 495, pct: 25 },
];

const OITO: Refeicao[] = [
  { key: "cafe", time: "06:30", name: "Café da manhã", kind: "café", slots: 1, kcal: 300, pct: 15 },
  { key: "lanche1", time: "09:00", name: "Lanche da manhã", kind: "lanche", slots: 1, kcal: 160, pct: 8 },
  { key: "almoco", time: "11:30", name: "Almoço", kind: "principal", slots: 2, kcal: 470, pct: 24 },
  { key: "lanche2", time: "14:00", name: "Lanche", kind: "lanche", slots: 1, kcal: 160, pct: 8 },
  { key: "lanche3", time: "16:00", name: "Lanche da tarde", kind: "lanche", slots: 1, kcal: 160, pct: 8 },
  { key: "jantar", time: "18:30", name: "Jantar", kind: "principal", slots: 1, kcal: 430, pct: 22 },
  { key: "ceia", time: "21:00", name: "Ceia", kind: "lanche", slots: 1, kcal: 270, pct: 14 },
  { key: "dormir", time: "23:00", name: "Hora de dormir", kind: "dormir", slots: 0, kcal: 0, pct: 0 },
];

const TIPO = { café: "Café", principal: "Principal", lanche: "Lanche", dormir: "" } as const;

function minutos(hora: string) {
  return Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3));
}

function duracao(de: string, ate: string) {
  const m = (minutos(ate) - minutos(de) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const resto = m % 60;
  if (resto === 0) return `${h} h`;
  return h === 0 ? `${resto} min` : `${h} h ${resto} min`;
}

function Conteudo({ r }: { r: Refeicao }) {
  if (r.kind === "dormir") {
    return (
      <Text variant="headline" as="p">
        {r.name}
      </Text>
    );
  }
  return (
    <Stack gap={8}>
      <Stack direction="row" gap={12} align="start" justify="space-between" wrap>
        <Stack gap={2}>
          <Text variant="headline" as="p">
            {r.name}
          </Text>
          <Text variant="caption" tone="secondary" as="p">
            {TIPO[r.kind]} · {r.slots} {r.slots === 1 ? "espaço" : "espaços"}{" "}
            <span aria-hidden="true">
              {Array.from({ length: r.slots }, (_, i) => (
                <svg key={i} width="10" height="11" viewBox="0 0 28 32" style={{ marginLeft: 2, verticalAlign: "middle" }}>
                  <polygon points="14,1 27,8.5 27,23.5 14,31 1,23.5 1,8.5" fill="var(--co-hora-mark)" />
                </svg>
              ))}
            </span>
          </Text>
        </Stack>
        <Stack direction="row" gap={12} align="center">
          <Stack gap={2} align="end">
            <Text variant="headline" as="p" numeric>
              {r.kcal} kcal
            </Text>
            <Text variant="caption" tone="secondary" as="p" numeric>
              {r.pct} % do dia
            </Text>
          </Stack>
          <Button variant="secondary" icon="pencil" aria-label={`Editar ${r.name}`}>
            Editar
          </Button>
        </Stack>
      </Stack>
      {/* A barra da fatia é conteúdo do app (aqui, à mão, para a comparação com o protótipo). */}
      <div
        aria-hidden="true"
        style={{
          height: 8,
          borderRadius: 999,
          background: "var(--co-surface-3)",
          border: "1px solid var(--co-control)",
          overflow: "hidden",
        }}
      >
        <div style={{ width: `${Math.min(100, (r.pct / 30) * 100)}%`, height: "100%", background: "var(--co-hora-mark)" }} />
      </div>
    </Stack>
  );
}

const PALAVRAS = { more: "mais comida aqui", less: "menos comida aqui", same: "porção padrão" } as const;

function efeitoDo(vao: number): keyof typeof PALAVRAS {
  if (vao > 180) return "more";
  return vao < 180 ? "less" : "same";
}

function itensDe(rotina: readonly Refeicao[]): DayLineItem[] {
  return rotina.map((r, i) => {
    const seguinte = rotina[i + 1];
    // O efeito do intervalo, como o protótipo: mais de 3 h, mais comida; menos de 3 h, menos.
    const vao = seguinte ? (minutos(seguinte.time) - minutos(r.time) + 1440) % 1440 : 0;
    const efeito = efeitoDo(vao);
    return {
      key: r.key,
      time: r.time,
      icon: ICONE[r.kind],
      content: <Conteudo r={r} />,
      interval: seguinte
        ? {
            duration: duracao(r.time, seguinte.time),
            until: `até ${seguinte.name}`,
            effect: efeito,
            effectLabel: PALAVRAS[efeito],
          }
        : undefined,
    };
  });
}

const meta = {
  title: "Moléculas/DayLine",
  component: DayLine,
  args: { label: "Refeições do dia", items: itensDe(ROTINA_DE_EXEMPLO), density: "auto" },
  argTypes: {
    density: { control: "inline-radio", options: ["auto", "regular", "compact"] },
    items: { control: false },
  },
} satisfies Meta<typeof DayLine>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A rotina de exemplo: cinco refeições. */
export const CincoRefeicoes: Story = { name: "Cinco refeições" };

/** Uma refeição só: o hexágono sem fio, sem faixa. */
export const UmaRefeicao: Story = { name: "Uma refeição", args: { items: itensDe(ROTINA_DE_EXEMPLO.slice(2, 3)) } };

/** Oito itens (sete refeições e a hora de dormir, com a lua): a compacta, com todo o texto. */
export const OitoCompacta: Story = { name: "Oito, compacta", args: { items: itensDe(OITO) } };

/** Mudar um horário reordena: cada item anda do lugar antigo ao novo, e a cor do hexágono desliza. */
export const Reordenar: Story = {
  render: function Reordena(args) {
    const [cedo, trocar] = useState(false);
    const rotina = ROTINA_DE_EXEMPLO.map((r) => (r.key === "lanche2" && cedo ? { ...r, time: "08:30" } : r)).sort(
      (a, b) => minutos(a.time) - minutos(b.time),
    );
    return (
      <Stack gap={16}>
        <div>
          <Button variant="secondary" onClick={() => trocar((v) => !v)}>
            {cedo ? "Lanche da tarde às 16:00" : "Lanche da tarde às 08:30"}
          </Button>
        </div>
        <DayLine {...args} items={itensDe(rotina)} />
      </Stack>
    );
  },
};

/** A 320 px (288 de conteúdo): nada rola de lado, o conteúdo e a faixa quebram em linhas. */
export const Em320px: Story = {
  name: "A 320 px",
  render: (args) => (
    <div style={{ width: "288px" }}>
      <DayLine {...args} />
    </div>
  ),
};

/**
 * A tela Rotina do protótipo, montada com as peças da Coluna: a linha do dia à
 * esquerda e o relógio do dia à direita, que acende o arco do item sob o
 * ponteiro ou com o foco. É a composição que o app (#204) monta; aqui, para a
 * comparação com o protótipo.
 */
export const ComORelogio: Story = {
  name: "Com o relógio (a tela Rotina)",
  render: function Rotina(args) {
    const [aceso, acender] = useState<string | null>(null);
    const fim = (i: number) => ROTINA_DE_EXEMPLO[i + 1]?.time ?? "23:00";
    return (
      <div style={{ display: "flex", flexWrap: "wrap", gap: "32px", alignItems: "flex-start" }}>
        <div style={{ flex: "1 1 320px", minWidth: 0 }}>
          <DayLine {...args} onHighlight={acender} />
        </div>
        <div style={{ flex: "0 1 400px", minWidth: 0 }}>
          <DayDial
            label="Meta do dia de 1.950 kcal repartida em 5 refeições"
            center={["Meta do dia", "1.950 kcal", "em 5 refeições"]}
            night={{ start: "23:00", end: "07:00" }}
            highlighted={aceso}
            arcs={ROTINA_DE_EXEMPLO.map((r, i) => ({
              key: r.key,
              start: r.time,
              end: fim(i),
              shareBp: r.pct * 100,
              label: `${r.name}, ${r.time}, ${r.pct} % do dia, ${r.kcal} kcal`,
            }))}
          />
        </div>
      </div>
    );
  },
};
