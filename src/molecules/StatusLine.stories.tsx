import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Button } from "../atoms/Button";
import { Stack } from "../atoms/Stack";
import { StatusLine } from "./StatusLine";

const FRASES = [
  "Guardando…",
  "Rascunho guardado neste aparelho",
  "Não deu para guardar o rascunho neste aparelho. Verifique o espaço livre e tente de novo.",
] as const;

/**
 * Uma frase que muda no mesmo lugar, e que o leitor de tela anuncia. Passe em
 * `reserve` cada frase que ela pode dizer: a mais alta reserva a altura.
 */
const meta = {
  title: "Moléculas/StatusLine",
  component: StatusLine,
  args: { reserve: FRASES, tone: "done", children: FRASES[1] },
} satisfies Meta<typeof StatusLine>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Guardado: Story = {};

export const Guardando: Story = { args: { tone: "busy", children: FRASES[0] } };

export const Falhou: Story = {
  name: "Falhou, com a saída",
  args: { tone: "error", children: FRASES[2], action: <Button variant="secondary">Tentar de novo</Button> },
};

/** Troque o estado a 320px: o texto embaixo não sai do lugar. */
export const NadaPula: Story = {
  name: "Nada pula ao trocar",
  render: function Troca() {
    const [vez, setVez] = useState(0);
    const tons = ["busy", "done", "error"] as const;
    return (
      <div style={{ maxWidth: "288px" }}>
        <Stack gap={12}>
          <StatusLine reserve={FRASES} tone={tons[vez % 3]}>
            {FRASES[vez % 3]}
          </StatusLine>
          <Button onClick={() => setVez(vez + 1)}>Trocar o estado</Button>
        </Stack>
      </div>
    );
  },
};
