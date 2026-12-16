import type { Meta, StoryObj } from "@storybook/react-vite";
import { EmptyState } from "../molecules/EmptyState";
import { Group } from "../molecules/Group";
import { ListRow } from "../molecules/ListRow";
import { ThemeProvider } from "../theme/ThemeProvider";
import { hourStops, hourStyle } from "../theme/hour";
import { HexIcon } from "./HexIcon";
import { Icon } from "./Icon";
import { Stack } from "./Stack";
import { Text } from "./Text";

/**
 * O ícone em hexágono (40 × 44 px), decorativo (`aria-hidden`): a pedra
 * (`--co-surface-3`) ou a cor da hora, com o ícone a 3:1 sobre o fundo nos
 * dois tons, a cada 15 minutos do dia (ADR-027). É o `leading` da linha de um
 * menu e o selo do `EmptyState`; o nome da linha é o texto dela.
 *
 * A malha de hexágonos é a classe `co-hexmesh`, o fundo de um palco.
 */
const meta = {
  title: "Átomos/HexIcon",
  component: HexIcon,
  args: { icon: "target", tone: "neutral" },
  argTypes: { tone: { control: "inline-radio", options: ["neutral", "hora"] } },
} satisfies Meta<typeof HexIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Um: Story = {};

/** Na cor da hora, nas cinco paradas do dia. */
export const NaCorDaHora: Story = {
  name: "Na cor da hora",
  render: () => (
    <Stack direction="row" gap={12}>
      {hourStops.map((parada) => (
        <span key={parada.time} style={hourStyle(parada.time)}>
          <HexIcon icon="clock-3" tone="hora" />
        </span>
      ))}
    </Stack>
  ),
};

/** O menu de Você: o hexágono abre a linha, e o nome dela é o texto. */
export const NoMenu: Story = {
  name: "No menu",
  render: () => (
    <Group>
      {(
        [
          ["target", "Objetivo e ritmo", "Perder peso · ritmo moderado"],
          ["ruler", "Dados do corpo", "80 kg · 178 cm · 34 anos"],
          ["leaf", "Estilo de alimentação", "Equilibrado"],
          ["calculator", "A conta aberta", "De onde vem a meta, linha por linha"],
          ["shield-check", "Privacidade e seus dados", "O que guardamos, exportar e apagar"],
        ] as const
      ).map(([icone, titulo, texto]) => (
        <ListRow
          key={titulo}
          leading={<HexIcon icon={icone} />}
          description={texto}
          trailing={<Icon name="chevron-right" />}
          onClick={() => undefined}
        >
          {titulo}
        </ListRow>
      ))}
    </Group>
  ),
};

/** O selo do vazio. */
export const NoVazio: Story = {
  name: "No vazio",
  render: () => <EmptyState icon="book-open" title="Nenhuma receita no livro" />,
};

/**
 * A malha de hexágonos (`co-hexmesh`) atrás do número grande, nos dois temas:
 * o traço a 5% da tinta, e o texto passa em 4,5:1 sobre ele.
 */
export const AMalha: Story = {
  name: "A malha",
  render: () => (
    <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
      {(["light", "dark"] as const).map((tema) => (
        <ThemeProvider key={tema} theme={tema} attachTo="element" storageKey={null}>
          <div className="co-hexmesh" style={{ padding: 24, width: 280, background: "var(--co-surface)" }}>
            <Text variant="label">Meta do dia</Text>
            <Text variant="numeral" style={{ fontSize: "var(--co-text-64)" }}>
              1.950
            </Text>
          </div>
        </ThemeProvider>
      ))}
    </div>
  ),
};
