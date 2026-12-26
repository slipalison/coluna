import type { Meta, StoryObj } from "@storybook/react-vite";
import { StepProgress } from "./StepProgress";
import { ScreenHeader } from "./ScreenHeader";

/**
 * O título grande de uma tela, na Bricolage Grotesque: data embaixo, uma ação à direita.
 *
 * O título é grande porque ele diz **onde** a pessoa está, e num aplicativo que
 * abre sempre na mesma tela isso some rápido se o nome do lugar tiver o mesmo
 * tamanho do resto.
 *
 * Com `sticky`, o cabeçalho fica preso no topo, e o título não encolhe: mudar o
 * tamanho dele durante a rolagem é bonito na demonstração e custa um reflow por
 * quadro num aparelho lento.
 */
const meta = {
  title: "Moléculas/ScreenHeader",
  component: ScreenHeader,
  args: { title: "Hoje", subtitle: "quarta, 16 de setembro" },
} satisfies Meta<typeof ScreenHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrão: Story = {};

/**
 * A ação carrega `aria-label` obrigatório porque ela é só um ícone — e um botão
 * de ícone sem nome é um botão mudo. Uma ação, e uma só: duas já são uma barra
 * de ferramentas, e isso é outro componente.
 */
export const ComAção: Story = {
  name: "Com ação",
  args: {
    action: { icon: "calendar", label: "Dias anteriores", onClick: () => undefined },
  },
};

/** Sem data: a tela que não é de um dia. */
export const SóOTítulo: Story = {
  name: "Só o título",
  args: { title: "Gasto", subtitle: undefined },
};

/**
 * Título de duas linhas. `line-height` de 1,05 no título mantém as linhas
 * juntas o bastante para lerem como um bloco.
 */
export const DuasLinhas: Story = {
  name: "Duas linhas",
  args: {
    title: "Quanto você gasta em repouso",
    subtitle: "Sem cadastro. Toda conta fica visível — inclusive as que o app não escolheu.",
  },
};

/**
 * A sobrancelha diz de onde a tela vem ("Você"), e o título é 26px no toque e
 * 40px com ponteiro fino, o título grande do protótipo (ADR-027).
 */
export const ComSobrancelha: Story = {
  name: "Com sobrancelha",
  args: { eyebrow: "Você", title: "Objetivo e perfil", subtitle: undefined },
};

/**
 * O voltar à esquerda do título, com nome acessível; ele é o primeiro na ordem
 * do foco.
 */
export const ComVoltar: Story = {
  name: "Com voltar",
  args: {
    eyebrow: "Você",
    title: "Privacidade e seus dados",
    subtitle: undefined,
    back: { label: "Voltar para Você", onClick: () => undefined },
  },
};

/**
 * No desktop não há a camada de vidro de baixo: a ação da tela vem para o
 * cabeçalho, com o rótulo. O app passa a `screenAction` onde mostra o `Rail`.
 */
export const NoDesktop: Story = {
  name: "No desktop, com a ação da tela",
  args: {
    eyebrow: "Você",
    title: "Privacidade e seus dados",
    subtitle: undefined,
    back: { label: "Voltar para Você", onClick: () => undefined },
    screenAction: { label: "Exportar meus dados", icon: "download", onClick: () => undefined },
  },
};

/**
 * Quando o conteúdo da tela já tem a ação principal, a do cabeçalho vem com o
 * peso secundário: uma ação dominante por tela.
 */
export const NoDesktopSecundária: Story = {
  name: "No desktop, com a ação secundária",
  args: {
    eyebrow: "Livro",
    title: "Arroz com lentilha",
    subtitle: undefined,
    screenAction: { label: "Editar receita", variant: "secondary", onClick: () => undefined },
  },
};

/**
 * A tela de uma refeição leva o **lavado da hora** dela (`hour`), com a
 * sobrancelha na tinta da hora. A cor é de lugar: a hora continua escrita.
 */
function NasHoras() {
  return (
    <>
      {["06:00", "09:00", "12:30", "16:00", "20:00", "23:30"].map((hora) => (
        <ScreenHeader
          key={hora}
          as="h2"
          hour={hora}
          eyebrow={`${hora} · alvo 580 kcal`}
          title="Almoço"
          subtitle="Três opções"
          back={{ onClick: () => undefined }}
          screenAction={{ label: "Editar receita", icon: "pencil", variant: "secondary", onClick: () => undefined }}
        />
      ))}
    </>
  );
}

export const TingidoClaro: Story = {
  name: "Tingido pela hora — claro",
  globals: { tema: "light" },
  render: () => <NasHoras />,
};

export const TingidoEscuro: Story = {
  name: "Tingido pela hora — escuro",
  globals: { tema: "dark" },
  render: () => <NasHoras />,
};


/** O passo do fluxo: o voltar com fundo na linha do progresso, e o título na borda da coluna. */
export const NoFluxo: Story = {
  name: "No fluxo, com o progresso",
  args: {
    title: "Conte sobre o seu corpo",
    subtitle: "A fórmula do gasto usa estes dados.",
    subtitleSize: "body",
    align: "edge",
    back: { onClick: () => {}, variant: "surface" },
    top: <StepProgress step={2} total={5} />,
  },
};

/** Preso e tingido pela hora: role, e nada aparece nas quinas do lavado. */
export const TingidoEPreso: Story = {
  name: "Tingido pela hora, preso no topo",
  args: { title: "Almoço", subtitle: "Arroz, feijão e frango", hour: "12:30", sticky: true },
  render: (args) => (
    <div>
      <ScreenHeader {...args} />
      {Array.from({ length: 30 }, (_, i) => (
        <p key={i}>Linha {i + 1} do conteúdo que passa por baixo do cabeçalho.</p>
      ))}
    </div>
  ),
};

/** No computador, numa tarefa: o par de ações, preso no topo enquanto o formulário rola. */
export const Tarefa: Story = {
  name: "Tarefa no computador, preso no topo",
  args: {
    title: "Objetivo e ritmo",
    sticky: true,
    back: { label: "Voltar para Você", onClick: () => {} },
    secondaryAction: { label: "Descartar", onClick: () => {} },
    screenAction: { label: "Guardar", onClick: () => {} },
  },
  render: (args) => (
    <div>
      <ScreenHeader {...args} />
      <div style={{ height: "1600px" }} />
    </div>
  ),
};
