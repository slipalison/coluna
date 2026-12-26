import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../atoms/Button";
import { Stack } from "../atoms/Stack";
import { Text } from "../atoms/Text";
import { Notice } from "./Notice";

/**
 * Aviso.
 *
 * Aviso INFORMA, nunca bloqueia, e **não exige ser fechado**: quando um número
 * sai do que a literatura sustenta, o app diz o que mudou e por quê, no tom
 * `accent`, e registra a escolha da pessoa do mesmo jeito.
 *
 * `attention` e `error` são da OPERAÇÃO, e não da pessoa: "a rede caiu", "não
 * deu para guardar" (ADR-031). O tom se diz no desenho do ícone, na palavra que
 * o leitor de tela lê e na cor. A entrada sem significado continua sendo uma
 * mensagem junto do campo que a produziu.
 */
const meta = {
  title: "Moléculas/Notice",
  component: Notice,
  args: {
    title: "Ritmo ajustado",
    children:
      "O ritmo pedido (1,20 kg/semana) excede 1% do peso corporal. A conta usou 0,85 kg/semana. Você continua livre para registrar o que quiser.",
    tone: "accent",
    live: "polite",
  },
  argTypes: {
    tone: { control: "inline-radio", options: ["accent", "status", "attention", "error"] },
    size: { control: "inline-radio", options: ["note", "body"] },
    live: { control: "inline-radio", options: ["polite", "off"] },
  },
} satisfies Meta<typeof Notice>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrão: Story = {};

export const Neutro: Story = {
  args: {
    tone: "status",
    live: "off",
    title: "Sem rede",
    children: "Este registro entra na fila e sobe sozinho quando você voltar.",
  },
};

/**
 * Três avisos reais do produto, lado a lado. Repare no que eles têm em comum:
 * cada um mostra a conta, diz o que foi aplicado, e devolve a decisão para a
 * pessoa. Nenhum impede nada.
 */
export const ComoOProdutoFala: Story = {
  name: "Como o produto fala",
  render: () => (
    <Stack gap={12}>
      <Notice title="Ritmo ajustado">
        O ritmo pedido (1,20 kg/semana) excede 1% do peso corporal. A conta usou 0,85 kg/semana.
        Você continua livre para registrar o que quiser.
      </Notice>
      <Notice title="Limitado pela sua taxa basal">
        Esse ritmo pediria menos de 1.794 kcal. O Basalto não sugere meta abaixo da taxa basal — é
        limite do que o app propõe, não do que você pode fazer.
      </Notice>
      <Notice title="Abaixo do limiar por refeição">
        27 g por refeição fica abaixo dos 34 g que disparam o estímulo. Nada aqui impede a escolha —
        o total do dia segue igual.
      </Notice>
      <Text variant="caption" tone="muted" style={{ maxWidth: "58ch" }}>
        Nenhum deles usa vermelho, nenhum tem botão obrigatório, e nenhum marca o dia como falha.
      </Text>
    </Stack>
  ),
};

/**
 * Sem título, para o aviso de uma frase só. A frase é o nome do aviso, e o
 * ícone e o fundo continuam dizendo que é um aviso.
 */
export const UmaFraseSó: Story = {
  name: "Uma frase só",
  render: () => (
    <div style={{ maxWidth: "360px" }}>
      <Stack gap={12}>
        <Notice>Sem sinal. O que você mudar sobe quando a rede voltar.</Notice>
        <Notice tone="status">Guardado.</Notice>
      </Stack>
    </div>
  ),
};

/** Os quatro tons. Sem a cor, o ícone ainda separa os três sentidos: "i", triângulo e "!" no círculo. */
export const Tons: Story = {
  render: () => (
    <div style={{ maxWidth: "420px" }}>
      <Stack gap={12}>
        <Notice title="Ritmo ajustado">A conta usou 0,85 kg por semana.</Notice>
        <Notice tone="status" title="Guardado">A meta nova vale a partir de hoje.</Notice>
        <Notice tone="attention" title="Sem sinal">
          O que você mudar fica neste aparelho e sobe quando a rede voltar.
        </Notice>
        <Notice tone="error" title="Não deu para guardar">
          O servidor não respondeu. O que você escreveu continua aqui.
        </Notice>
      </Stack>
    </div>
  ),
};

/** A falha com o caminho de volta: a ação fica embaixo do texto e fora da região viva. */
export const ComAção: Story = {
  name: "Com ação",
  render: () => (
    <div style={{ maxWidth: "420px" }}>
      <Notice
        tone="error"
        title="Não deu para guardar"
        action={<Button variant="secondary">Tentar de novo</Button>}
      >
        O servidor não respondeu. O que você escreveu continua aqui.
      </Notice>
    </div>
  ),
};

/** O aviso que é o conteúdo da tela, com a letra de corpo. */
export const ConteúdoDaTela: Story = {
  name: "Conteúdo da tela",
  render: () => (
    <div style={{ maxWidth: "420px" }}>
      <Notice
        size="body"
        tone="attention"
        title="Não deu para abrir a rotina"
        action={<Button full>Tentar de novo</Button>}
      >
        A rede caiu no meio do caminho. Nada do que você guardou se perdeu.
      </Notice>
    </div>
  ),
};
