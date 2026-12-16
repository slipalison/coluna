import type { Meta, StoryObj } from "@storybook/react-vite";
import { HexIcon } from "../atoms/HexIcon";
import { Icon } from "../atoms/Icon";
import { Stack } from "../atoms/Stack";
import { Surface } from "../atoms/Surface";
import { Switch } from "../atoms/Switch";
import { Text } from "../atoms/Text";
import { Group } from "../molecules/Group";
import { ListRow } from "../molecules/ListRow";
import { MacroSplit } from "../molecules/MacroSplit";
import { ScreenHeader } from "../molecules/ScreenHeader";
import { Stat } from "../molecules/Stat";

/**
 * A tela Você do protótipo (`prototipo/dist/index.html#voce`), montada só com
 * as peças da Coluna (ADR-027): a sobrancelha e o título grande, o painel da
 * meta com o número grande sobre a malha de hexágonos, a divisão dos macros
 * com a legenda, o menu com o ícone em hexágono e o interruptor do ajuste
 * automático. A composição da tela é do app (slipalison/basalto#212); esta
 * história existe para comparar as peças com o protótipo.
 */
const meta = {
  title: "Padrões/Você",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const MENU = [
  ["target", "Objetivo e ritmo", "Perder peso · ritmo moderado"],
  ["ruler", "Dados do corpo", "82 kg · 178 cm · 32 anos"],
  ["leaf", "Estilo de alimentação", "Equilibrado"],
  ["calculator", "A conta aberta", "De onde vem a meta, linha por linha"],
  ["utensils-crossed", "Não como e Não posso comer", "3 itens"],
  ["chart-line", "Progresso do peso", "Último registro: 77,9 kg"],
  ["shield-check", "Privacidade e seus dados", "O que guardamos, exportar e apagar"],
  ["palette", "Tema", "Sistema"],
] as const;

export const Você: Story = {
  render: () => (
    <div style={{ maxWidth: 1180, margin: "0 auto", padding: "24px 16px 48px", background: "var(--co-bg)" }}>
      <ScreenHeader eyebrow="Você" title="Objetivo e perfil" />
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))",
          gap: 24,
          alignItems: "start",
        }}
      >
        <Surface bordered padding={20}>
          <Stack gap={12}>
            <div className="co-hexmesh" style={{ padding: "12px 0" }}>
              <Stat label="Meta do dia" value="1.950" unit="kcal" size="display" />
            </div>
            <Text variant="body" weight="semibold">
              Perder peso · ritmo moderado · Equilibrado
            </Text>
            <MacroSplit protein={131} carb={235} fat={54} label="Como a meta se reparte" />
            <Text variant="caption" tone="secondary">
              Cálculo sobre os dados que você informou. Não substitui nutricionista nem médico.
            </Text>
          </Stack>
        </Surface>
        <Stack gap={24}>
          <Group>
            {MENU.map(([icone, titulo, texto]) => (
              <ListRow
                key={titulo}
                leading={<HexIcon icon={icone} />}
                description={texto}
                trailing={<Icon name="chevron-right" />}
                onClick={() => undefined}
              >
                <Text as="span" weight="semibold">
                  {titulo}
                </Text>
              </ListRow>
            ))}
          </Group>
          <Surface bordered padding={16}>
            <Switch
              label="Ajuste automático"
              hint="Ajustar as quantidades sozinho quando o peso parar"
              defaultChecked
            />
            <Text variant="caption" tone="secondary">
              Se o peso ficar parado por 3 semanas, a meta baixa um pouco e o Basalto avisa, com antes, depois e
              desfazer.
            </Text>
          </Surface>
        </Stack>
      </div>
    </div>
  ),
};
