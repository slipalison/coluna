import type { Meta, StoryObj } from "@storybook/react-vite";
import type { CSSProperties } from "react";
import { Group } from "../molecules/Group";
import { Stack } from "./Stack";
import { Switch } from "./Switch";

/**
 * O interruptor (ADR-027): `role="switch"` com `aria-checked`, o rótulo à
 * vista, a linha inteira como alvo (≥ 44px) e o estado em texto ("Ligado",
 * "Desligado"), não só em cor. O Espaço alterna.
 */
const meta = {
  title: "Átomos/Switch",
  component: Switch,
  args: {
    label: "Ajuste automático",
    hint: "Ajustar as quantidades sozinho quando o peso parar",
    defaultChecked: true,
  },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ligado: Story = {};

export const Desligado: Story = { args: { defaultChecked: false } };

/** Os dois estados e o desligado, lado a lado. */
export const Estados: Story = {
  render: () => (
    <Stack gap={8}>
      <Switch label="Ajuste automático" hint="Ajustar sozinho quando o peso parar" defaultChecked />
      <Switch label="Lembrete da refeição" />
      <Switch label="Sincronizar com o relógio" hint="Disponível no app instalado" disabled />
    </Stack>
  ),
};

/** Dentro de um grupo, como em Você. */
export const NoGrupo: Story = {
  name: "No grupo",
  render: () => (
    <Group label="Ajuste automático">
      <div style={{ padding: "4px 16px" }}>
        <Switch label="Ajuste automático" hint="Ajustar as quantidades sozinho quando o peso parar" defaultChecked />
      </div>
    </Group>
  ),
};

/** A 288px e com a letra no dobro: o estado e o trilho descem juntos, e nada quebra no meio da palavra. */
export const LetraAmpliada: Story = {
  name: "Estreito, com a letra no dobro",
  render: () => (
    <div
      style={
        { maxWidth: "288px", "--co-text-14": "28px", "--co-text-17": "34px" } as CSSProperties
      }
    >
      <Switch label="Ajuste automático" hint="Ajustar as quantidades quando o peso parar" defaultChecked />
    </div>
  ),
};
