/// <reference types="vite/client" />
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { Brand } from "./atoms/Brand";
import { HexIcon } from "./atoms/HexIcon";
import { Icon, iconNames, type IconName } from "./atoms/Icon";
import textoDoIcon from "./atoms/Icon.tsx?raw";
import { Switch } from "./atoms/Switch";
import { Disclosure, DISCLOSURE_WIDE_QUERY } from "./molecules/Disclosure";
import { EmptyState } from "./molecules/EmptyState";
import { ListRow } from "./molecules/ListRow";
import { MacroSplit } from "./molecules/MacroSplit";
import { PLATE_PATTERN } from "./molecules/plate-pattern";
import { ScreenHeader } from "./molecules/ScreenHeader";
import { Stat } from "./molecules/Stat";
import { StepProgress } from "./molecules/StepProgress";
import { ThemeProvider } from "./theme/ThemeProvider";
import { hourStyle } from "./theme/hour";
import "./styles.css";
import { bloco, dentroDe, REGRAS } from "./test/folha";
import { sistema } from "./test/setup";

/**
 * As peças da cara do protótipo, sem o vidro (slipalison/basalto#210, parte a;
 * ADR-027): a marca, a malha, o ícone em hexágono, os ícones, o cabeçalho, o
 * progresso em segmentos, a divisão dos macros, a seção sempre aberta no
 * largo, o número grande e o interruptor.
 *
 * O happy-dom não tem layout nem pixel e não aplica `matchMedia` à folha: aqui
 * se prova o que ele vê — classe, atributo, ARIA, teclado e a regra escrita na
 * folha. O contraste é conta de token (`src/tokens/contraste.test.ts`), a CSP
 * é `src/csp.test.tsx`, e a letra é `src/escala-de-letra.test.tsx`. A medida em
 * navegador de verdade é do E2E do Basalto (#211).
 */

const TEMAS = ["light", "dark"] as const;

async function violacoes(conteudo: ReactNode, tema: (typeof TEMAS)[number]) {
  const { container, unmount } = render(
    <ThemeProvider theme={tema} attachTo="element" storageKey={null}>
      {conteudo}
    </ThemeProvider>,
  );
  const resultado = await axe.run(container, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    // O happy-dom não pinta: o contraste é provado em `tokens/contraste.test.ts`.
    rules: { "color-contrast": { enabled: false } },
  });
  unmount();
  return resultado.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
}

const declarado = (seletor: string, propriedade: string) =>
  bloco(seletor).filter(([p]) => p === propriedade).at(-1)?.[1];
/** O valor no nível de cima da folha, quando o mesmo seletor também mora num `@media`. */
const noTopo = (seletor: string, propriedade: string) =>
  REGRAS.filter((r) => r.profundidade === 0 && r.seletores.length === 1 && r.seletores[0] === seletor)
    .flatMap((r) => r.declaracoes)
    .filter(([p]) => p === propriedade)
    .at(-1)?.[1];

const HEXAGONO = "polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)";

// ------------------------------------------------------------- a marca --

describe("a marca", () => {
  it("o hexágono é aria-hidden e o nome é texto", () => {
    const { container } = render(<Brand />);
    const marca = container.querySelector(".co-brand__mark");
    expect(marca).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector(".co-brand__name")).toHaveTextContent("Basalto");
    expect(container.firstElementChild).toHaveTextContent(/^Basalto$/);
  });

  it("o nome se troca, e a classe de fora se soma", () => {
    const { container } = render(<Brand name="Coluna" className="x" />);
    expect(container.firstElementChild).toHaveClass("co-brand", "x");
    expect(container.firstElementChild).toHaveTextContent("Coluna");
  });

  it("o hexágono é 26 × 30 px, recortado, na roda do sol; o nome é a Bricolage 800", () => {
    expect(declarado(".co-brand__mark", "width")).toBe("26px");
    expect(declarado(".co-brand__mark", "height")).toBe("30px");
    expect(declarado(".co-brand__mark", "clip-path")).toBe(HEXAGONO);
    expect(declarado(".co-brand__mark", "background")).toBe("var(--co-sun-wheel)");
    expect(declarado(".co-brand__name", "font-family")).toBe("var(--co-font-display)");
    expect(declarado(".co-brand__name", "font-weight")).toBe("800");
  });

  it.each(TEMAS)("no tema %s, passa no axe", async (tema) => {
    expect(await violacoes(<Brand />, tema)).toEqual([]);
  });
});

// ------------------------------------------------------------- a malha --

describe("a malha de hexágonos", () => {
  it("é só classe: o SVG em data: na máscara, a tinta a 5%, atrás do conteúdo e sem pegar o toque", () => {
    expect(declarado(".co-hexmesh", "isolation")).toBe("isolate");
    expect(declarado(".co-hexmesh::before", "z-index")).toBe("-1");
    expect(declarado(".co-hexmesh::before", "pointer-events")).toBe("none");
    expect(declarado(".co-hexmesh::before", "opacity")).toBe("0.05");
    for (const propriedade of ["mask", "-webkit-mask"]) {
      expect(declarado(".co-hexmesh::before", propriedade)).toMatch(/^url\("data:image\/svg\+xml, ?%3Csvg .*"\) repeat$/);
    }
  });

  it("nenhuma peça a escreve por style: a palavra só mora na folha e nas histórias", () => {
    const fontes = import.meta.glob("./**/*.tsx", { query: "?raw", import: "default", eager: true }) as Record<
      string,
      string
    >;
    const comMalha = Object.entries(fontes)
      .filter(([caminho, texto]) => !/\.(stories|test)\.tsx$/.test(caminho) && /hexmesh|mask/.test(texto))
      .map(([caminho]) => caminho);
    expect(comMalha).toEqual([]);
  });
});

// --------------------------------------------------- o ícone em hexágono --

describe("o ícone em hexágono", () => {
  it("é decorativo, e o nome da linha não muda com ele", () => {
    const { rerender } = render(
      <ListRow description="Perder peso" onClick={vi.fn()}>
        Objetivo e ritmo
      </ListRow>,
    );
    const sem = screen.getByRole("button").textContent;
    const nomeSem = screen.getByRole("button", { name: /Objetivo e ritmo/ }).getAttribute("aria-label");
    rerender(
      <ListRow leading={<HexIcon icon="target" />} description="Perder peso" onClick={vi.fn()}>
        Objetivo e ritmo
      </ListRow>,
    );
    const botao = screen.getByRole("button", { name: "Objetivo e ritmo Perder peso" });
    expect(botao.textContent).toBe(sem);
    expect(botao.getAttribute("aria-label")).toBe(nomeSem);
    const hexagono = botao.querySelector(".co-hex-icon");
    expect(hexagono).toHaveAttribute("aria-hidden", "true");
    expect(hexagono?.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("tem 40 × 44 px, o recorte do hexágono, a pedra por padrão e a hora no tom da hora", () => {
    const { container } = render(
      <>
        <HexIcon icon="target" />
        <span style={hourStyle("12:30")}>
          <HexIcon icon="clock-3" tone="hora" className="x" />
        </span>
      </>,
    );
    const [pedra, hora] = [...container.querySelectorAll(".co-hex-icon")];
    expect(pedra).toHaveAttribute("data-tone", "neutral");
    expect(hora).toHaveAttribute("data-tone", "hora");
    expect(hora).toHaveClass("co-hex-icon", "x");
    expect(declarado(".co-hex-icon", "width")).toBe("40px");
    expect(declarado(".co-hex-icon", "height")).toBe("44px");
    expect(declarado(".co-hex-icon", "clip-path")).toBe(HEXAGONO);
    expect(declarado(".co-hex-icon", "background")).toBe("var(--co-surface-3)");
    expect(declarado('.co-hex-icon[data-tone="hora"]', "background")).toBe("var(--co-hora)");
  });

  it("é o selo do EmptyState, e o vazio continua dizendo só o título e o texto", () => {
    const { container } = render(
      <EmptyState icon="book-open" title="Nenhuma receita">
        Crie a primeira.
      </EmptyState>,
    );
    const selo = container.querySelector(".co-empty__icon");
    expect(selo).toHaveClass("co-hex-icon");
    expect(selo).toHaveAttribute("aria-hidden", "true");
    expect(container.firstElementChild).toHaveTextContent(/^Nenhuma receitaCrie a primeira\.$/);
  });

  it.each(TEMAS)("no tema %s, a linha do menu e o vazio passam no axe", async (tema) => {
    expect(
      await violacoes(
        <>
          <ListRow leading={<HexIcon icon="shield-check" />} onClick={vi.fn()}>
            Privacidade e seus dados
          </ListRow>
          <EmptyState icon="book-open" title="Nenhuma receita" />
        </>,
        tema,
      ),
    ).toEqual([]);
  });
});

// ------------------------------------------------------------- os ícones --

describe("os ícones", () => {
  const PEDIDOS: IconName[] = [
    "sun",
    "book-open",
    "clock-3",
    "circle-user-round",
    "target",
    "ruler",
    "leaf",
    "calculator",
    "shield-check",
    "key-round",
    "arrow-left",
    "log-out",
    "download",
    "scale",
  ];
  const CHEIOS: IconName[] = [
    "fill-hoje",
    "fill-livro",
    "fill-rotina",
    "fill-voce",
    "fill-sparkles",
    "fill-plus",
    "fill-check",
    "fill-undo",
    "fill-escala",
  ];

  it("o conjunto tem os do trilho, dos menus, do voltar, do instalar e do sair, e os cheios", () => {
    for (const nome of [...PEDIDOS, ...CHEIOS]) expect(iconNames).toContain(nome);
  });

  it("os seis da rotina não se repetem: cada nome aparece uma vez", () => {
    expect(new Set(iconNames).size).toBe(iconNames.length);
  });

  it("todo ícone de linha é um caminho só, no traço de 1,5, sem preenchimento", () => {
    for (const nome of iconNames.filter((n) => !n.startsWith("fill-"))) {
      const { container, unmount } = render(<Icon name={nome} />);
      const svg = container.querySelector("svg");
      expect(svg, nome).toHaveAttribute("stroke-width", "1.5");
      expect(svg, nome).toHaveAttribute("fill", "none");
      const caminhos = container.querySelectorAll("path");
      expect(caminhos, nome).toHaveLength(1);
      expect(caminhos[0]?.getAttribute("d"), nome).toMatch(/^M/);
      unmount();
    }
  });

  it("todo cheio tem uma parte preenchida ou um traço mais grosso, em atributo, nunca em style", () => {
    for (const nome of CHEIOS) {
      const { container, unmount } = render(<Icon name={nome} />);
      const partes = [...container.querySelectorAll("path")];
      expect(partes.length, nome).toBeGreaterThan(0);
      expect(
        partes.some((p) => p.getAttribute("fill") === "currentColor" || Number(p.getAttribute("stroke-width")) > 1.5),
        nome,
      ).toBe(true);
      expect(container.querySelector("[style]"), nome).toBeNull();
      unmount();
    }
    // O furo do relógio cheio é a regra par-ímpar.
    const { container } = render(<Icon name="fill-rotina" />);
    expect(container.querySelector("path")).toHaveAttribute("fill-rule", "evenodd");
    expect(container.querySelector("path")).toHaveAttribute("stroke", "none");
  });

  it("o caminho de cada um dos novos de linha começa por um moveto absoluto em cada trecho (sem herdar a posição do anterior)", () => {
    // Os trechos vieram de vários elementos do Lucide; um `m` relativo no
    // começo de um trecho colado andaria a partir do fim do anterior.
    // Linha a linha, sem expressão que volte atrás: o nome numa linha (com o
    // caminho na mesma ou na seguinte).
    const linhas = textoDoIcon.split("\n");
    const caminhos: [string, string, string][] = [];
    for (const [i, linha] of linhas.entries()) {
      const nome = /^ {2}"?([\w-]+)"?:/.exec(linha)?.[1];
      if (nome === undefined) continue;
      const resto = linha.slice(linha.indexOf(":") + 1).trim() || (linhas[i + 1] ?? "").trim();
      const d = /^"([^"]+)",$/.exec(resto)?.[1];
      if (d !== undefined) caminhos.push([linha, nome, d]);
    }
    expect(caminhos.length).toBeGreaterThan(40);
    for (const [, nome, d] of caminhos) {
      expect(/(?:^|[zZ])m/.test((d ?? "").replace(/Zm0 0 7 7/, "")), `${nome}: ${d}`).toBe(false);
    }
  });

  it("a licença do Lucide está no arquivo, com os nomes novos", () => {
    expect(textoDoIcon).toContain("Lucide 0.460");
    expect(textoDoIcon).toContain("ISC");
    for (const nome of ["sun", "book-open", "log-out", "fill-*"]) expect(textoDoIcon).toContain(`\`${nome}\``);
  });
});

// ------------------------------------------------------------ o cabeçalho --

describe("o cabeçalho de tela", () => {
  it("tem a sobrancelha acima do título, em texto", () => {
    render(<ScreenHeader eyebrow="Você" title="Objetivo e perfil" />);
    const cabecalho = screen.getByRole("banner");
    expect(within(cabecalho).getByText("Você")).toHaveClass("co-screen-header__eyebrow");
    expect(screen.getByRole("heading", { level: 1, name: "Objetivo e perfil" })).toHaveClass(
      "co-screen-header__title",
    );
    // A sobrancelha não entra no nome do título.
    expect(cabecalho.querySelector(".co-screen-header__eyebrow")?.nextElementSibling).toHaveTextContent(
      "Objetivo e perfil",
    );
  });

  it("o voltar fica à esquerda do título, com nome acessível, e chama quem usa", async () => {
    const voltar = vi.fn();
    render(<ScreenHeader title="Privacidade" back={{ onClick: voltar }} />);
    const botao = screen.getByRole("button", { name: "Voltar" });
    expect(botao).toHaveClass("co-screen-header__back");
    expect(botao.nextElementSibling).toHaveClass("co-screen-header__body");
    await userEvent.setup().click(botao);
    expect(voltar).toHaveBeenCalledTimes(1);
  });

  it("o nome do voltar se troca", () => {
    render(<ScreenHeader title="Privacidade" back={{ label: "Voltar para Você", onClick: vi.fn() }} />);
    expect(screen.getByRole("button", { name: "Voltar para Você" })).toBeInTheDocument();
  });

  it("a ação da tela tem o rótulo escrito, e é a última na ordem do foco: voltar, ação de ícone, ação da tela", async () => {
    const exportar = vi.fn();
    render(
      <>
        <ScreenHeader
          eyebrow="Você"
          title="Privacidade e seus dados"
          back={{ onClick: vi.fn() }}
          action={{ icon: "calendar", label: "Dias anteriores", onClick: vi.fn() }}
          screenAction={{ label: "Exportar meus dados", icon: "download", onClick: exportar }}
        />
        <button type="button">conteúdo</button>
      </>,
    );
    const usuario = userEvent.setup();
    await usuario.tab();
    expect(document.activeElement).toHaveAccessibleName("Voltar");
    await usuario.tab();
    expect(document.activeElement).toHaveAccessibleName("Dias anteriores");
    await usuario.tab();
    expect(document.activeElement).toHaveAccessibleName("Exportar meus dados");
    expect(document.activeElement).toHaveTextContent("Exportar meus dados");
    await usuario.keyboard("{Enter}");
    expect(exportar).toHaveBeenCalledTimes(1);
    await usuario.tab();
    expect(document.activeElement).toHaveTextContent("conteúdo");
  });

  it("a ação da tela é a principal, como sempre, e pode pedir o peso secundário", () => {
    const cabecalho = (variant?: "primary" | "secondary") => (
      <ScreenHeader
        title="Receita"
        screenAction={{ label: "Editar", onClick: vi.fn(), ...(variant ? { variant } : {}) }}
      />
    );
    const { rerender } = render(cabecalho());
    const botao = () => screen.getByRole("button", { name: "Editar" });
    expect(botao()).toHaveAttribute("data-variant", "primary");
    rerender(cabecalho("secondary"));
    expect(botao()).toHaveAttribute("data-variant", "secondary");
  });

  it("o título é o title-lg no toque (26px, o do protótipo) e 40px com ponteiro fino", () => {
    expect(noTopo(".co-screen-header .co-screen-header__title", "font-size")).toBeUndefined();
    render(<ScreenHeader title="Hoje" />);
    expect(screen.getByRole("heading")).toHaveAttribute("data-variant", "title-lg");
    const fino = dentroDe("@media (pointer: fine)").filter(
      (r) => r.seletores.join(", ") === ".co-screen-header .co-screen-header__title",
    );
    expect(fino.map((r) => Object.fromEntries(r.declaracoes)["font-size"])).toEqual(["var(--co-text-40)"]);
  });

  it("quebra a linha quando falta largura: a ação da tela desce, e o título nunca fica sob ela", () => {
    expect(declarado(".co-screen-header", "flex-wrap")).toBe("wrap");
    expect(declarado(".co-screen-header__body", "flex")).toBe("1 1 12rem");
    expect(declarado(".co-stat__value", "flex-wrap")).toBe("wrap");
  });

  it("a ação da tela encolhe até a largura da linha, e o rótulo quebra dentro do botão", () => {
    expect(declarado(".co-screen-header__screen-action", "flex-shrink")).toBe("1");
    expect(declarado(".co-screen-header__screen-action", "min-width")).toBe("0");
    const botao = ".co-screen-header__screen-action > .co-button";
    expect(declarado(botao, "min-width")).toBe("0");
    expect(declarado(botao, "overflow-wrap")).toBe("anywhere");
    // Com o rótulo em duas linhas, o texto não encosta na moldura nem nele mesmo.
    expect(declarado(botao, "padding-block")).toBe("var(--co-space-2)");
    expect(declarado(botao, "line-height")).toBe("var(--co-leading-title)");
    expect(declarado(".co-screen-header__screen-action > .co-button > .co-icon", "flex-shrink")).toBe("0");
  });

  it("a palavra maior que o cabeçalho quebra, em vez de sair da tela", () => {
    // Com ponteiro fino o título tem 40px: a 320px e 200%, uma palavra só já passa.
    expect(declarado(".co-screen-header__body", "overflow-wrap")).toBe("break-word");
  });

  it("sem as props novas, a árvore é a de antes: o corpo e o título", () => {
    const { container } = render(<ScreenHeader title="Hoje" subtitle="quarta" />);
    expect(container.querySelector(".co-screen-header__back")).toBeNull();
    expect(container.querySelector(".co-screen-header__eyebrow")).toBeNull();
    expect(container.querySelector(".co-screen-header__screen-action")).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: "Hoje" })).toBeInTheDocument();
  });

  it.each(TEMAS)("no tema %s, o cabeçalho inteiro passa no axe", async (tema) => {
    expect(
      await violacoes(
        <ScreenHeader
          eyebrow="Você"
          title="Privacidade e seus dados"
          back={{ onClick: vi.fn() }}
          screenAction={{ label: "Exportar meus dados", icon: "download", onClick: vi.fn() }}
        />,
        tema,
      ),
    ).toEqual([]);
  });
});

// ------------------------------------------------- o progresso em segmentos --

describe("o progresso em segmentos", () => {
  it("o texto 'Passo N de M' está à vista e é o nome do progressbar", () => {
    const { container } = render(<StepProgress step={3} total={9} />);
    const barra = screen.getByRole("progressbar", { name: "Passo 3 de 9" });
    expect(barra.tagName).toBe("PROGRESS");
    expect(barra).toHaveAttribute("value", "3");
    expect(barra).toHaveAttribute("max", "9");
    expect(barra).toHaveAttribute("aria-valuetext", "Passo 3 de 9");
    expect(container.querySelector(".co-step-progress__text")).toHaveTextContent("Passo 3 de 9");
    // À vista, e lido uma vez só: pelo nome da barra.
    expect(container.querySelector(".co-step-progress__text")).toHaveAttribute("aria-hidden", "true");
  });

  it("os segmentos são aria-hidden, um por passo, com o estado de cada um", () => {
    const { container } = render(<StepProgress step={3} total={5} />);
    expect(container.querySelector(".co-step-progress__track")).toHaveAttribute("aria-hidden", "true");
    const estados = [...container.querySelectorAll(".co-step-progress__segment")].map((s) =>
      (s as HTMLElement).dataset.state,
    );
    expect(estados).toEqual(["done", "done", "now", "todo", "todo"]);
  });

  it("o estado tem forma, e não só cor: o de agora é mais alto, o que falta é vazio com o contorno de controle", () => {
    expect(declarado(".co-step-progress__segment", "height")).toBe("8px");
    expect(declarado(".co-step-progress__segment", "border")).toBe("var(--co-control-width) solid var(--co-control)");
    expect(declarado(".co-step-progress__segment", "background")).toBe("transparent");
    expect(declarado('.co-step-progress__segment[data-state="now"]', "height")).toBe("12px");
    expect(declarado('.co-step-progress__segment[data-state="now"]', "border-color")).toBe("var(--co-ink)");
    expect(declarado('.co-step-progress__segment[data-state="done"]', "background")).toBe("var(--co-ink)");
  });

  it("o passo fora da faixa fica na faixa, e o texto se troca pelo do app", () => {
    const { rerender } = render(<StepProgress step={12} total={9} />);
    expect(screen.getByRole("progressbar", { name: "Passo 9 de 9" })).toBeInTheDocument();
    rerender(<StepProgress step={0} total={9} />);
    expect(screen.getByRole("progressbar", { name: "Passo 1 de 9" })).toBeInTheDocument();
    rerender(<StepProgress step={2} total={4} text="Step 2 of 4" className="x" />);
    const barra = screen.getByRole("progressbar", { name: "Step 2 of 4" });
    expect(barra).toHaveAttribute("aria-valuetext", "Step 2 of 4");
    expect(barra.closest(".co-step-progress")).toHaveClass("x");
  });

  it.each(TEMAS)("no tema %s, passa no axe", async (tema) => {
    expect(await violacoes(<StepProgress step={3} total={9} />, tema)).toEqual([]);
  });
});

// ------------------------------------------------ a divisão dos macros --

describe("a barra de divisão dos macros", () => {
  it("a legenda e os gramas estão no texto, na ordem proteína, carboidrato, gordura", () => {
    render(<MacroSplit protein={135} carb={210} fat={62} label="Como a meta se reparte" />);
    const lista = screen.getByRole("list", { name: "Como a meta se reparte" });
    const itens = within(lista).getAllByRole("listitem").map((item) => item.textContent);
    expect(itens).toEqual(["Proteína135 g", "Carboidrato210 g", "Gordura62 g"]);
  });

  it("a faixa é desenho, uma só, em três partes com o padrão de cada grupo, o mesmo da amostra", () => {
    const { container } = render(<MacroSplit protein={135} carb={210} fat={62} />);
    const faixa = container.querySelector(".co-macro-split__bar");
    expect(faixa).toHaveAttribute("aria-hidden", "true");
    const partes = [...container.querySelectorAll(".co-macro-split__part")];
    const amostras = [...container.querySelectorAll(".co-macro-split__swatch")];
    expect(partes.map((p) => (p as HTMLElement).dataset.tone)).toEqual(["protein", "carb", "fat"]);
    for (const [i, macro] of (["protein", "carb", "fat"] as const).entries()) {
      expect(partes[i]).toHaveAttribute("data-pattern", PLATE_PATTERN[macro]);
      expect(amostras[i]).toHaveAttribute("data-pattern", PLATE_PATTERN[macro]);
      expect(amostras[i]).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("as partes são proporcionais à energia (4, 4 e 9 kcal por grama), pelo CSSOM", () => {
    const { container } = render(<MacroSplit protein={100} carb={100} fat={0} />);
    const faixa = container.querySelector<HTMLElement>(".co-macro-split__bar");
    expect(faixa?.style.getPropertyValue("--co-split-protein")).toBe("0.5fr");
    expect(faixa?.style.getPropertyValue("--co-split-carb")).toBe("0.5fr");
    expect(faixa?.style.getPropertyValue("--co-split-fat")).toBe("0fr");
    expect(container.querySelector('.co-macro-split__part[data-tone="fat"]')).toHaveAttribute("data-empty", "true");
    expect(declarado(".co-macro-split__bar", "grid-template-columns")).toBe(
      "var(--co-split-protein, 1fr) var(--co-split-carb, 1fr) var(--co-split-fat, 1fr)",
    );
  });

  it("a gordura pesa 9: 100 g de proteína e 100 g de gordura não dividem ao meio", () => {
    const { container } = render(<MacroSplit protein={100} carb={0} fat={100} />);
    const faixa = container.querySelector<HTMLElement>(".co-macro-split__bar");
    expect(Number.parseFloat(faixa?.style.getPropertyValue("--co-split-fat") ?? "")).toBeCloseTo(9 / 13, 5);
  });

  it("sem energia nenhuma, as três partes ficam iguais, e a faixa não some", () => {
    const { container } = render(<MacroSplit protein={0} carb={0} fat={0} />);
    const faixa = container.querySelector<HTMLElement>(".co-macro-split__bar");
    expect(faixa?.style.getPropertyValue("--co-split-protein")).toBe(`${1 / 3}fr`);
  });

  it("os nomes, a unidade e o número se trocam pelo do app", () => {
    render(
      <MacroSplit
        protein={128.4}
        carb={25}
        fat={150}
        unit="gramas"
        labels={{ protein: "Proteína", carb: "Carb. líquido", fat: "Gordura" }}
        format={(g) => g.toFixed(1)}
        className="x"
      />,
    );
    const itens = screen.getAllByRole("listitem").map((item) => item.textContent);
    expect(itens).toEqual(["Proteína128.4 gramas", "Carb. líquido25.0 gramas", "Gordura150.0 gramas"]);
    expect(screen.getByRole("list").parentElement).toHaveClass("co-macro-split", "x");
  });

  it.each(TEMAS)("no tema %s, passa no axe", async (tema) => {
    expect(await violacoes(<MacroSplit protein={135} carb={210} fat={62} label="Como a meta se reparte" />, tema)).toEqual(
      [],
    );
  });
});

// ------------------------------------------- a seção sempre aberta no largo --

/** Faz o largo casar ou não, no `matchMedia` do teste. */
function largo(casa: boolean) {
  const original = window.matchMedia;
  const ouvintes = new Set<() => void>();
  let agora = casa;
  window.matchMedia = ((consulta: string) => {
    if (consulta !== DISCLOSURE_WIDE_QUERY) return original(consulta);
    return {
      media: consulta,
      get matches() {
        return agora;
      },
      addEventListener: (_: string, ouvinte: () => void) => ouvintes.add(ouvinte),
      removeEventListener: (_: string, ouvinte: () => void) => ouvintes.delete(ouvinte),
    } as unknown as MediaQueryList;
  }) as typeof window.matchMedia;
  return {
    mudar(casaAgora: boolean) {
      agora = casaAgora;
      act(() => {
        for (const ouvinte of ouvintes) ouvinte();
      });
    },
    ouvintes,
  };
}

describe("a seção sempre aberta no largo", () => {
  it("a prop liga o atributo e a classe; sem ela, a revelação é a de sempre", () => {
    const { container, rerender } = render(<Disclosure summary="O que guardamos">Texto.</Disclosure>);
    const detalhe = container.querySelector("details");
    expect(detalhe).not.toHaveAttribute("data-wide-open");
    expect(detalhe).not.toHaveClass("co-disclosure--wide-open");
    expect(container.querySelector(".co-disclosure__wide-title")).toBeNull();
    rerender(
      <Disclosure summary="O que guardamos" wideOpen>
        Texto.
      </Disclosure>,
    );
    expect(detalhe).toHaveAttribute("data-wide-open", "true");
    expect(detalhe).toHaveClass("co-disclosure", "co-disclosure--wide-open");
  });

  it("no largo, abre sozinha e marca data-wide; o convite vira o título", () => {
    largo(true);
    const aoAbrir = vi.fn();
    const { container } = render(
      <Disclosure summary="O que guardamos" wideOpen onToggle={aoAbrir}>
        Texto.
      </Disclosure>,
    );
    const detalhe = container.querySelector("details");
    expect(detalhe).toHaveAttribute("data-wide", "true");
    expect(detalhe?.open).toBe(true);
    expect(container.querySelector(".co-disclosure__wide-title")).toHaveTextContent("O que guardamos");
    expect(container.querySelector(".co-disclosure__wide-title")?.tagName).toBe("H2");
  });

  it("no toque, fica fechada, com o convite; e abre quando a janela passa a ser larga", () => {
    const controle = largo(false);
    const { container, unmount } = render(
      <Disclosure summary="O que guardamos" wideOpen>
        Texto.
      </Disclosure>,
    );
    const detalhe = container.querySelector("details");
    expect(detalhe).not.toHaveAttribute("data-wide");
    expect(detalhe?.open).toBe(false);
    controle.mudar(true);
    expect(detalhe).toHaveAttribute("data-wide", "true");
    expect(detalhe?.open).toBe(true);
    controle.mudar(false);
    expect(detalhe).not.toHaveAttribute("data-wide");
    unmount();
    expect(controle.ouvintes.size).toBe(0);
  });

  it("sem matchMedia, fica a de sempre, e nada some", () => {
    const original = window.matchMedia;
    // @ts-expect-error — o ambiente sem a API.
    delete window.matchMedia;
    try {
      const { container } = render(
        <Disclosure summary="O que guardamos" wideOpen>
          Texto.
        </Disclosure>,
      );
      expect(container.querySelector("details")).not.toHaveAttribute("data-wide");
    } finally {
      window.matchMedia = original;
    }
  });

  it("a folha esconde o convite e mostra o título só com data-wide, e não pela classe", () => {
    expect(declarado(".co-disclosure__wide-title", "display")).toBe("none");
    expect(declarado('.co-disclosure[data-wide="true"] > .co-disclosure__summary', "display")).toBe("none");
    expect(declarado('.co-disclosure[data-wide="true"] .co-disclosure__wide-title', "display")).toBe("block");
  });

  it("a consulta do largo é a do ponteiro fino, a mesma do título e do número", () => {
    expect(DISCLOSURE_WIDE_QUERY).toBe("(pointer: fine)");
    expect(sistema.escuro).toBe(false);
  });

  it.each(TEMAS)("no tema %s, aberta no largo, passa no axe", async (tema) => {
    largo(true);
    expect(
      await violacoes(
        <Disclosure summary="O que guardamos" wideOpen>
          O perfil e a rotina.
        </Disclosure>,
        tema,
      ),
    ).toEqual([]);
  });
});

// ------------------------------------------------------ o número grande --

describe("o número grande", () => {
  it("o display não escreve a letra pelo CSSOM: ela mora na folha, 64px e 80px com ponteiro fino", () => {
    const { container } = render(<Stat label="Meta do dia" value="1.950" unit="kcal" size="display" />);
    expect(container.firstElementChild).toHaveAttribute("data-size", "display");
    const numero = container.querySelector<HTMLElement>(".co-stat__number");
    expect(numero?.style.fontSize).toBe("");
    expect(noTopo('.co-stat[data-size="display"] .co-stat__number', "font-size")).toBe("var(--co-text-64)");
    const fino = dentroDe("@media (pointer: fine)").filter(
      (r) => r.seletores.join(", ") === '.co-stat[data-size="display"] .co-stat__number',
    );
    expect(fino.map((r) => Object.fromEntries(r.declaracoes)["font-size"])).toEqual(["var(--co-text-80)"]);
  });

  it("a unidade do número grande acompanha o número, a 26px", () => {
    const { container } = render(<Stat label="Meta" value="1.950" unit="kcal" size="display" />);
    expect(container.querySelector(".co-stat__unit")).toHaveTextContent("kcal");
    expect(declarado('.co-stat[data-size="display"] .co-stat__unit', "font-size")).toBe("var(--co-text-26)");
  });

  it("os outros tamanhos continuam pelo CSSOM, como antes", () => {
    const { container } = render(<Stat label="Restante" value="995" size="hero" />);
    expect(container.firstElementChild).toHaveAttribute("data-size", "hero");
    expect(container.querySelector<HTMLElement>(".co-stat__number")?.style.fontSize).toBe("var(--co-text-56)");
  });
});

// -------------------------------------------------------- o interruptor --

describe("o interruptor", () => {
  it("é um switch com aria-checked, nomeado pelo rótulo à vista e descrito pela nota", () => {
    render(<Switch label="Ajuste automático" hint="Ajustar sozinho quando o peso parar" defaultChecked />);
    const interruptor = screen.getByRole("switch", { name: "Ajuste automático" });
    expect(interruptor).toBeChecked();
    expect(interruptor).toHaveAttribute("aria-checked", "true");
    expect(interruptor).toHaveAccessibleDescription("Ajustar sozinho quando o peso parar");
  });

  it("o Espaço alterna, e o nome não muda com o estado", async () => {
    const aoMudar = vi.fn();
    render(<Switch label="Lembrete" onChange={aoMudar} />);
    const interruptor = screen.getByRole("switch", { name: "Lembrete" });
    const usuario = userEvent.setup();
    await usuario.tab();
    expect(interruptor).toHaveFocus();
    await usuario.keyboard(" ");
    expect(interruptor).toHaveAttribute("aria-checked", "true");
    expect(aoMudar).toHaveBeenLastCalledWith(true);
    expect(screen.getByRole("switch", { name: "Lembrete" })).toBe(interruptor);
    await usuario.keyboard(" ");
    expect(interruptor).toHaveAttribute("aria-checked", "false");
    expect(aoMudar).toHaveBeenLastCalledWith(false);
  });

  it("o estado está escrito ao lado, aria-hidden, e troca com ele", async () => {
    const { container } = render(<Switch label="Lembrete" stateLabels={{ on: "Sim", off: "Não" }} />);
    const estado = container.querySelector(".co-switch__state");
    expect(estado).toHaveAttribute("aria-hidden", "true");
    expect(estado).toHaveTextContent("Não");
    await userEvent.setup().click(screen.getByText("Lembrete"));
    expect(estado).toHaveTextContent("Sim");
  });

  it("controlado, o estado é o de quem usa", () => {
    const aoMudar = vi.fn();
    const { rerender } = render(<Switch label="Lembrete" checked={false} onChange={aoMudar} />);
    const interruptor = screen.getByRole("switch");
    fireEvent.click(interruptor);
    expect(aoMudar).toHaveBeenCalledWith(true);
    expect(interruptor).toHaveAttribute("aria-checked", "false");
    rerender(<Switch label="Lembrete" checked onChange={aoMudar} />);
    expect(interruptor).toHaveAttribute("aria-checked", "true");
  });

  it("desligado, não alterna e se vê desligado", () => {
    const aoMudar = vi.fn();
    const { container } = render(<Switch label="Lembrete" disabled onChange={aoMudar} id="lembrete" className="x" />);
    const interruptor = screen.getByRole("switch");
    expect(interruptor).toBeDisabled();
    expect(interruptor).toHaveAttribute("id", "lembrete");
    expect(container.firstElementChild).toHaveAttribute("data-disabled", "true");
    expect(container.firstElementChild).toHaveClass("co-switch", "x");
    expect(declarado('.co-switch[data-disabled="true"]', "opacity")).toBe("0.45");
  });

  it("a linha inteira é o alvo, com pelo menos --co-target-min, e o controle cobre a linha", () => {
    expect(declarado(".co-switch", "min-height")).toBe("var(--co-target-min)");
    expect(declarado(".co-switch__input", "inset")).toBe("0");
    expect(declarado(".co-switch__input", "width")).toBe("100%");
    expect(declarado(".co-switch__input", "height")).toBe("100%");
    // O anel aparece no trilho, que é o que se vê.
    expect(declarado(".co-switch__input:focus-visible + .co-switch__track", "outline")).toBe(
      "2px solid var(--co-focus)",
    );
  });

  it("ligado tem forma além da cor: o botão anda e ganha o visto", () => {
    expect(declarado(".co-switch__thumb", "color")).toBe("transparent");
    expect(declarado(".co-switch__input:checked + .co-switch__track .co-switch__thumb", "transform")).toBe(
      "translateX(20px)",
    );
    expect(declarado(".co-switch__input:checked + .co-switch__track .co-switch__thumb", "color")).toBe(
      "var(--co-ink)",
    );
    const { container } = render(<Switch label="Lembrete" />);
    expect(container.querySelector(".co-switch__thumb svg")).toHaveAttribute("aria-hidden", "true");
  });

  it.each(TEMAS)("no tema %s, ligado, desligado e sem rótulo nenhum faltando, passa no axe", async (tema) => {
    expect(
      await violacoes(
        <>
          <Switch label="Ajuste automático" hint="Quando o peso parar" defaultChecked />
          <Switch label="Lembrete" />
          <Switch label="Sincronizar" disabled />
        </>,
        tema,
      ),
    ).toEqual([]);
  });
});
