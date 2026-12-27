import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Stack } from "../atoms/Stack";
import { Surface } from "../atoms/Surface";
import { Text } from "../atoms/Text";
import { TabBar, type TabBarProps } from "./TabBar";
import { TaskBar, type TaskBarProps } from "./TaskBar";

const DESTINOS = [
  { value: "hoje", label: "Hoje", icon: "fill-hoje" },
  { value: "livro", label: "Livro", icon: "fill-livro" },
  { value: "rotina", label: "Rotina", icon: "fill-rotina" },
  { value: "voce", label: "Você", icon: "fill-voce" },
] as const;
type Destino = (typeof DESTINOS)[number]["value"];

/**
 * A camada de baixo do celular, de vidro (ADR-030): a cápsula das abas, com a
 * ação da tela ao lado, e a barra de tarefa.
 *
 * A cápsula é a `TabBar` com `variant="glass"`, e a barra opaca de sempre fica
 * para quem não quer vidro. A tinta de cada peça se adapta ao que passa por
 * baixo dela, e o véu contínuo garante o contraste sobre
 * qualquer fundo. Role as caixas: ela encolhe ao descer, abre ao subir, e o
 * primeiro toque na encolhida só a abre.
 *
 * Aqui ela fica presa à moldura (`position="absolute"`). Na tela ela é `fixed`,
 * vai no `tabBar` da `Screen`, e a tela reserva o espaço.
 */
const meta = {
  title: "Moléculas/Vidro",
  parameters: { layout: "centered" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

interface Faixa {
  nome: string;
  fundo: string;
  tinta: string;
}

/** Os fundos difíceis: claro, escuro, um tom médio e listras. */
const FAIXAS: readonly Faixa[] = [
  { nome: "Fundo claro", fundo: "var(--co-branco)", tinta: "var(--co-preto)" },
  { nome: "Fundo escuro", fundo: "var(--co-preto)", tinta: "var(--co-branco)" },
  { nome: "Tom médio", fundo: "var(--co-role-protein)", tinta: "var(--co-preto)" },
  {
    nome: "Listras",
    fundo: "repeating-linear-gradient(90deg, var(--co-preto) 0 18px, var(--co-branco) 18px 36px)",
    tinta: "transparent",
  },
];

/** Fundos com desenho fino, em que a curva da beira se vê: letras e linhas nos dois sentidos. */
const COM_DESENHO: readonly Faixa[] = [
  { nome: "As letras se curvam junto da beira do vidro, e no meio ficam retas. ".repeat(4), fundo: "var(--co-branco)", tinta: "var(--co-preto)" },
  { nome: "Linhas de pé", fundo: "repeating-linear-gradient(90deg, var(--co-role-protein) 0 8px, var(--co-branco) 8px 16px)", tinta: "transparent" },
  { nome: "Linhas deitadas", fundo: "repeating-linear-gradient(0deg, var(--co-preto) 0 8px, var(--co-branco) 8px 16px)", tinta: "transparent" },
];

function Moldura({
  altura = 420,
  largura = 390,
  rolagem = 0,
  faixas = FAIXAS,
  style,
  children,
}: Readonly<{ altura?: number; largura?: number; rolagem?: number; faixas?: readonly Faixa[]; style?: CSSProperties; children: ReactNode }>) {
  const caixa = useRef<HTMLElement>(null);
  // Em dois passos: a regra lê a DIREÇÃO, e o primeiro só diz onde a caixa está.
  useEffect(() => {
    if (rolagem === 0) return;
    caixa.current?.scrollTo(0, rolagem / 2);
    const depois = setTimeout(() => caixa.current?.scrollTo(0, rolagem), 60);
    return () => clearTimeout(depois);
  }, [rolagem]);
  return (
    <section
      ref={caixa}
      aria-label="Conteúdo da tela"
      style={{
        width: `${largura}px`,
        height: `${altura}px`,
        overflowY: "auto",
        borderRadius: "var(--co-radius-container)",
        background: "var(--co-bg)",
        ...style,
      }}
    >
      {/* A camada fica presa embaixo da caixa enquanto o conteúdo passa por trás dela. */}
      <div style={{ position: "sticky", top: 0, zIndex: 1, height: 0 }}>
        <div style={{ position: "relative", height: `${altura}px`, pointerEvents: "none" }}>{children}</div>
      </div>
      {[0, 1, 2].map((volta) =>
        faixas.map((faixa) => (
          <div key={`${volta}${faixa.nome}`} style={{ height: "150px", padding: "20px", background: faixa.fundo, color: faixa.tinta }}>
            {faixa.nome}
          </div>
        )),
      )}
    </section>
  );
}

function Capsula({ comAcao = true, ...resto }: Readonly<Partial<TabBarProps<Destino>> & { comAcao?: boolean }>) {
  const [aba, ir] = useState<Destino>("hoje");
  return (
    <TabBar
      variant="glass"
      label="Principal"
      items={DESTINOS}
      value={aba}
      onChange={ir}
      position="absolute"
      action={
        comAcao
          ? { label: "Criar receita à mão", shortLabel: "Criar", icon: "fill-plus", onClick: () => undefined }
          : undefined
      }
      {...resto}
    />
  );
}

/** Aberta, com a ação da tela ao lado. Arraste a pílula, ou toque numa aba. */
export const Aberta: Story = { name: "Cápsula · aberta", render: () => <Moldura><Capsula /></Moldura> };

/** Sem ação: as abas têm a largura inteira. */
export const SemAção: Story = { name: "Cápsula · sem ação", render: () => <Moldura><Capsula comAcao={false} /></Moldura> };

/** Depois de rolar para baixo: só a aba atual, e a ação. O primeiro toque a abre. */
export const Encolhida: Story = {
  name: "Cápsula · encolhida",
  render: () => <Moldura rolagem={520}><Capsula /></Moldura>,
};

/** Sobre listras: nenhuma tinta serve em cada ponto, e o véu fecha o piso. */
export const FundoMisto: Story = {
  name: "Cápsula · fundo misto",
  render: () => <Moldura altura={600}><Capsula /></Moldura>,
};

/**
 * A lente (ADR-034): junto do contorno, o fundo se curva para dentro. Só no
 * Chrome, no Edge e no Android; no Safari e no Firefox o vidro é o mesmo, sem a
 * curva. Role para ver as faixas entortarem na beira. Ela só sai quando a
 * cápsula encolhe ou abre, e volta com a página parada.
 */
export const ALente: Story = {
  name: "Cápsula · a lente na beira",
  render: () => <Moldura altura={600} faixas={COM_DESENHO}><Capsula /></Moldura>,
};

/** A 320px, com a ação ao lado. */
export const Estreita: Story = { name: "Cápsula · 320px", render: () => <Moldura largura={320}><Capsula /></Moldura> };

/**
 * Sólida pela prop: o "Menu sólido" do app. É também o que recebe quem pediu
 * menos transparência ao sistema, e o navegador sem `backdrop-filter`.
 */
export const Sólida: Story = {
  name: "Sólida · a prop, menos transparência e sem desfoque",
  render: () => <Moldura><Capsula solid /></Moldura>,
};

/*
 * A mídia do sistema não se liga de dentro da página. Fora dos cinco casos a
 * camada não declara as `--co-glass-solid-*`, e as herda: as duas histórias de
 * baixo as escrevem na moldura, com os valores da regra de cada caso.
 */
const contraste = (tinta: string, sobreATinta: string, papel: string) =>
  ({
    "--co-glass-solid-bg": papel,
    "--co-glass-solid-filter": "none",
    "--co-glass-solid-spec": "none",
    "--co-glass-solid-shadow": "none",
    "--co-glass-solid-edge": `2px solid ${tinta}`,
    "--co-glass-solid-ink": tinta,
    "--co-glass-solid-pill": tinta,
    "--co-glass-solid-line": tinta,
    "--co-glass-solid-current": sobreATinta,
  }) as CSSProperties;

/** `prefers-contrast: more`: o contorno de 2px, e a seleção na tinta cheia. */
export const MaisContraste: Story = {
  name: "Sólida · mais contraste",
  render: () => (
    <Moldura style={contraste("var(--co-ink)", "var(--co-on-ink)", "var(--co-surface)")}>
      <Capsula />
    </Moldura>
  ),
};

/** `forced-colors: active`: o mesmo desenho, com as cores que o sistema impõe. */
export const CoresForçadas: Story = {
  name: "Sólida · cores forçadas",
  render: () => (
    <Moldura style={contraste("CanvasText", "Canvas", "Canvas")}>
      <Capsula />
    </Moldura>
  ),
};

/** A medida da guarda, 1 de 2: sem o texto, com o véu. */
export const MedidaTinta: Story = {
  name: "Medida · --probe-ink",
  render: () => <Moldura><Capsula className="co-glass-layer--probe-ink" /></Moldura>,
};

/** A medida da guarda, 2 de 2: sem o desenho dos ícones, com o véu. */
export const MedidaÍcone: Story = {
  name: "Medida · --probe-icon",
  render: () => <Moldura><Capsula className="co-glass-layer--probe-icon" /></Moldura>,
};

const guardar: TaskBarProps["primary"] = { label: "Guardar", onClick: () => undefined };

/** Na tela de tarefa o menu some. No formulário com mudança, as duas ações. */
export const Tarefa: Story = {
  name: "Barra de tarefa · Descartar e Guardar",
  render: () => (
    <Moldura>
      <TaskBar position="absolute" primary={guardar} secondary={{ label: "Descartar", onClick: () => undefined }} />
    </Moldura>
  ),
};

/** Uma ação só, na largura inteira. */
export const TarefaUma: Story = {
  name: "Barra de tarefa · uma ação",
  render: () => <Moldura><TaskBar position="absolute" primary={{ label: "Pedir a receita", icon: "sparkles" }} /></Moldura>,
};

/** Rótulo comprido a 320px: ele quebra, a barra cresce, e nada é cortado. */
export const TarefaLonga: Story = {
  name: "Barra de tarefa · rótulo comprido, 320px",
  render: () => (
    <Moldura largura={320}>
      <TaskBar
        position="absolute"
        primary={{ label: "Pôr esta receita num espaço do almoço" }}
        secondary={{ label: "Guardar no livro" }}
      />
    </Moldura>
  ),
};

/** Desligada, com o motivo no conteúdo, e a barra sólida. */
export const TarefaDesligada: Story = {
  name: "Barra de tarefa · desligada e sólida",
  render: () => (
    <Stack gap={16}>
      <Surface padding={16}>
        <Text variant="callout" id="motivo-de-guardar">
          Escreva o nome da receita para guardar.
        </Text>
      </Surface>
      <Moldura altura={200}>
        <TaskBar
          position="absolute"
          primary={{ ...guardar, "aria-disabled": true, "aria-describedby": "motivo-de-guardar" }}
          secondary={{ label: "Descartar" }}
        />
      </Moldura>
      <Moldura altura={200}>
        <TaskBar solid position="absolute" primary={guardar} secondary={{ label: "Descartar" }} />
      </Moldura>
    </Stack>
  ),
};
