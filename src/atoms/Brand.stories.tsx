import type { Meta, StoryObj } from "@storybook/react-vite";
import { Rail } from "../molecules/Rail";
import { ThemeProvider } from "../theme/ThemeProvider";
import { Brand } from "./Brand";

/**
 * A marca: o hexágono da roda do sol (`--co-sun-wheel`) e o nome na Bricolage
 * 800. O hexágono é `aria-hidden`; o nome é texto (ADR-027). Mora no cabeçalho
 * do `Rail`, no desktop; o celular não tem marca.
 */
const meta = {
  title: "Átomos/Brand",
  component: Brand,
  args: { name: "Basalto" },
} satisfies Meta<typeof Brand>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrão: Story = {};

/** A roda do sol muda com o tema: a luminosidade é a do preenchimento da hora de cada um. */
export const NosDoisTemas: Story = {
  name: "Nos dois temas",
  render: (args) => (
    <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
      {(["light", "dark"] as const).map((tema) => (
        <ThemeProvider key={tema} theme={tema} attachTo="element" storageKey={null}>
          <div style={{ padding: 16, background: "var(--co-surface)" }}>
            <Brand {...args} />
          </div>
        </ThemeProvider>
      ))}
    </div>
  ),
};

/** No cabeçalho do trilho, onde ela mora. */
export const NoTrilho: Story = {
  name: "No trilho",
  render: () => (
    <div style={{ height: 420, display: "flex" }}>
      <Rail
        label="Navegação"
        header={<Brand />}
        value="hoje"
        onChange={() => undefined}
        items={[
          { value: "hoje", label: "Hoje", icon: "sun" },
          { value: "livro", label: "Livro", icon: "book-open" },
          { value: "rotina", label: "Rotina", icon: "clock-3" },
          { value: "voce", label: "Você", icon: "circle-user-round" },
        ]}
      />
    </div>
  ),
};
