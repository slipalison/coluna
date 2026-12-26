import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import axe from "axe-core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Reckoning } from "./molecules/Reckoning";
import { ScreenHeader } from "./molecules/ScreenHeader";
import { StepProgress } from "./molecules/StepProgress";
import { SummaryBand } from "./molecules/SummaryBand";
import { bloco, REGRAS } from "./test/folha";
import "./styles.css";

const estilo = (seletor: string) => Object.fromEntries(bloco(seletor));
const semFalha = async (container: Element) => {
  const { violations } = await axe.run(container, { rules: { region: { enabled: false } } });
  expect(violations.map((v) => v.id)).toEqual([]);
};

describe("ScreenHeader: o fluxo e a tarefa", () => {
  it("com a linha de cima, o voltar sobe para ela e o título fica sozinho na coluna", async () => {
    const voltar = vi.fn();
    const { container } = render(
      <ScreenHeader
        title="Sobre o seu corpo"
        subtitle="A fórmula usa estes dados."
        subtitleSize="body"
        align="edge"
        back={{ onClick: voltar, variant: "surface" }}
        top={<StepProgress step={2} total={5} />}
      />,
    );
    const linha = container.querySelector(".co-screen-header__top") as HTMLElement;
    const botao = within(linha).getByRole("button", { name: "Voltar" });
    expect(botao).not.toHaveAttribute("data-variant");
    fireEvent.click(botao);
    expect(voltar).toHaveBeenCalledOnce();
    expect(within(linha).getByRole("progressbar")).toHaveAttribute("aria-valuetext", "Passo 2 de 5");
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.getByText("A fórmula usa estes dados.")).toHaveAttribute("data-variant", "body");
    expect(container.querySelector("header")).toHaveAttribute("data-align", "edge");
    await semFalha(container);
  });

  it("sem as props novas, o cabeçalho é o de antes", () => {
    const { container } = render(<ScreenHeader title="Você" subtitle="Hoje" back={{ onClick: () => {} }} />);
    const cabecalho = container.querySelector("header");
    expect(cabecalho?.getAttributeNames()).toEqual(["class"]);
    expect(cabecalho?.firstElementChild).toHaveAttribute("data-variant", "ghost");
    expect(screen.getByText("Hoje")).toHaveAttribute("data-variant", "subhead");
  });

  it("o par de ações do computador: a segunda vem antes, e cada uma aceita o que o botão aceita", () => {
    const [descartar, guardar] = [vi.fn(), vi.fn()];
    render(
      <ScreenHeader
        title="Objetivo e ritmo"
        secondaryAction={{ label: "Descartar", onClick: descartar }}
        screenAction={{ label: "Guardar", onClick: guardar, "aria-disabled": true, icon: "check" }}
      />,
    );
    const botoes = screen.getAllByRole("button");
    expect(botoes.map((b) => [b.textContent, b.dataset["variant"] ?? "primary"])).toEqual([
      ["Descartar", "secondary"],
      ["Guardar", "primary"],
    ]);
    fireEvent.click(botoes[0] as Element);
    expect(descartar).toHaveBeenCalledOnce();
    expect(botoes[1]).toHaveAttribute("aria-disabled", "true");
  });

  it("só a segunda ação também cabe", () => {
    render(<ScreenHeader title="Receita" secondaryAction={{ label: "Editar", onClick: () => {} }} />);
    expect(screen.getByRole("button", { name: "Editar" })).toHaveAttribute("data-variant", "secondary");
  });
});

describe("o que fica preso no topo", () => {
  let medidas: (() => void)[] = [];
  let altura = 80;
  beforeEach(() => {
    medidas = [];
    altura = 80;
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(aviso: () => void) {
          medidas.push(aviso);
        }
        observe() {}
        disconnect() {}
      },
    );
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(() => new DOMRect(0, 0, 300, altura));
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("a faixa é uma região com nome, e escreve a altura no pai, e só quando ela muda", () => {
    const { container, unmount } = render(
      <SummaryBand label="A sua meta">
        <p>2.100 kcal</p>
      </SummaryBand>,
    );
    expect(screen.getByRole("region", { name: "A sua meta" })).toHaveTextContent("2.100 kcal");
    expect(container.style.getPropertyValue("--co-band-height")).toBe("80px");
    const escrever = vi.spyOn(container.style, "setProperty");
    act(() => medidas[0]?.());
    expect(escrever).not.toHaveBeenCalled();
    altura = 121.3;
    act(() => medidas[0]?.());
    expect(container.style.getPropertyValue("--co-band-height")).toBe("122px");
    unmount();
    expect(container.style.getPropertyValue("--co-band-height")).toBe("");
  });

  it("o cabeçalho só mede quando fica preso", () => {
    const { container, rerender } = render(<ScreenHeader title="Objetivo" />);
    expect(medidas).toHaveLength(0);
    rerender(<ScreenHeader title="Objetivo" sticky />);
    expect(container.querySelector("header")).toHaveAttribute("data-sticky", "true");
    expect(container.style.getPropertyValue("--co-header-height")).toBe("80px");
    rerender(<ScreenHeader title="Objetivo" />);
    expect(container.style.getPropertyValue("--co-header-height")).toBe("");
  });

  it("passou de 35% da janela, desiste de prender; e o foco de baixo para depois do que está preso", () => {
    expect(estilo(".co-summary-band")["top"]).toContain("(35svh - var(--co-band-height, 0px)) * 1000");
    // O texto que rola não aparece cortado entre o cabeçalho e a faixa, e some
    // aos poucos embaixo dela. Um fundo na própria faixa taparia o esfumado.
    expect(estilo(".co-summary-band::after")).toMatchObject({
      inset: "calc(-1 * var(--co-space-8)) 0",
      "z-index": "-2",
      background: "linear-gradient(to top, transparent, var(--co-bg) var(--co-space-8))",
      "pointer-events": "none",
    });
    expect(estilo(".co-summary-band")).not.toHaveProperty("background");
    // O cabeçalho grande demais rola embora, e a faixa não guarda o lugar dele.
    expect(estilo(".co-summary-band")["--co-band-under"]).toContain("clamp(0px, calc((35svh - var(--co-header-height, 0px)) * 1000)");
    expect(estilo('.co-screen-header[data-sticky="true"]')["top"]).toContain("(35svh - var(--co-header-height, 0px)) * 1000");
    const recuo = REGRAS.find((r) => r.declaracoes.some(([p, v]) => p === "scroll-margin-top" && v.includes("--co-band-height")));
    expect(recuo?.seletores.some((s) => s.includes("co-screen-header"))).toBe(true);
  });
});

describe("ScreenHeader preso e tingido pela hora", () => {
  const PRESO = '.co-screen-header[data-sticky="true"][data-tint="hora"]';

  it("o fundo é opaco até a quina, e o lavado da hora fica por cima com o canto dele", async () => {
    const { container } = render(<ScreenHeader title="Objetivo" sticky hour="12:30" />);
    expect(container.querySelector("header")?.matches(PRESO)).toBe(true);
    // Com o canto redondo no próprio fundo, o que rola aparecia nas quinas.
    expect(estilo(PRESO)).toEqual({ "border-radius": "0", background: "var(--co-bg)" });
    const lavado = estilo(`${PRESO}::before`);
    expect(lavado).toMatchObject({ inset: "0", "z-index": "-1", "border-radius": "var(--co-radius-container)" });
    expect(lavado["background"], "o mesmo lavado do solto").toBe(estilo('.co-screen-header[data-tint="hora"]')["background"]);
    await semFalha(container);
  });

  it('"Descartar" fica à distância da `TaskBar` do "Guardar", nos dois eixos', () => {
    expect(estilo(".co-screen-header__screen-action")["gap"]).toBe("var(--co-space-16)");
  });
});

describe("Reckoning: a letra e os passos", () => {
  const LINHAS = [
    { label: "Gasto basal", expression: "10 × 83,1 + 6,25 × 178", value: "1.759 kcal" },
    { label: "Meta do dia", value: "2.100 kcal", total: true },
  ];

  it("numerada, é uma lista ordenada, e o número do desenho não é lido duas vezes", async () => {
    const { container } = render(<Reckoning lines={LINHAS} numbered size="body" note="Arredondada." />);
    const itens = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(itens).toHaveLength(2);
    expect([...container.querySelectorAll(".co-reckoning__number")].map((n) => [n.textContent, n.getAttribute("aria-hidden")])).toEqual([
      ["1", "true"],
      ["2", "true"],
    ]);
    expect(screen.getByText("Gasto basal")).toHaveAttribute("data-variant", "body");
    expect(screen.getByText("1.759 kcal")).toHaveAttribute("data-variant", "body");
    await semFalha(container);
  });

  it("o número do passo fica na primeira linha do rótulo, e não no meio das duas", () => {
    expect(estilo(".co-reckoning__step > .co-reckoning__line")["align-self"]).toBe("start");
    const primeira = ".co-reckoning__step .co-reckoning__label > .co-text:first-child";
    expect(estilo(primeira)["padding-top"]).toBe("max(0px, calc((2.2 * var(--co-text-17) - 1lh) / 2))");
    // A altura do hexágono é a mesma da conta.
    expect(estilo(".co-reckoning__number")["height"]).toBe("calc(2.2 * var(--co-text-17))");
    const { container } = render(<Reckoning lines={LINHAS} numbered />);
    expect(container.querySelectorAll(primeira)).toHaveLength(2);
  });

  it("sem as props novas, a árvore e a letra são as de antes", () => {
    const { container } = render(<Reckoning lines={LINHAS} />);
    expect(screen.queryByRole("list")).toBeNull();
    expect(container.querySelectorAll(".co-reckoning > .co-reckoning__line")).toHaveLength(2);
    expect(screen.getByText("Gasto basal")).toHaveAttribute("data-variant", "subhead");
    expect(screen.getByText("2.100 kcal")).toHaveAttribute("data-variant", "body");
  });

  it("apertado, o número desce inteiro em vez de o rótulo quebrar no meio da palavra", () => {
    expect(estilo(".co-reckoning__line")["flex-wrap"]).toBe("wrap");
    const rotulo = estilo(".co-reckoning__label");
    expect([rotulo["flex"], rotulo["width"]]).toEqual(["999 1 auto", "min-content"]);
    expect(estilo(".co-reckoning__value")["flex"]).toBe("1 0 auto");
  });
});
