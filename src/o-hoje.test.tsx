/// <reference types="vite/client" />
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { useState, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Roll, rollText } from "./atoms/Roll";
import { DayDial, dayDialDonePosition, dayDialName, type DayDialArc } from "./molecules/DayDial";
import { Deck, DECK_LADO_A_LADO, DECK_LIMIAR, type DeckProps } from "./molecules/Deck";
import { ThemeProvider } from "./theme/ThemeProvider";
import "./styles.css";
import { vigiarCsp } from "./test/csp";
import { bloco } from "./test/folha";

/**
 * O que o Hoje pede à Coluna (cartão slipalison/basalto#215, ADR-028): o número
 * que rola (`Roll`), o selo "Hoje", o card de ação e o lado a lado do `Deck`, e
 * o `done` do `DayDial`. O happy-dom não faz layout nem anima: a largura do
 * carrossel e o `element.animate()` são simulados aqui, e o pixel é do
 * navegador.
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

// ---------------------------------------------------------------- Roll --

interface Pedido {
  el: HTMLElement;
  quadros: Keyframe[];
  opcoes: KeyframeAnimationOptions;
  animacao: { onfinish: (() => void) | null; cancel: () => void };
}

describe("Roll", () => {
  let pedidos: Pedido[];
  const proto = Element.prototype as unknown as { animate?: unknown };
  const animateOriginal = proto.animate;
  const matchMediaOriginal = window.matchMedia;

  beforeEach(() => {
    pedidos = [];
    proto.animate = function (this: HTMLElement, quadros: Keyframe[], opcoes: KeyframeAnimationOptions) {
      const animacao = { onfinish: null, cancel: vi.fn() };
      pedidos.push({ el: this, quadros, opcoes, animacao });
      return animacao;
    };
  });
  afterEach(() => {
    if (animateOriginal) proto.animate = animateOriginal;
    else delete proto.animate;
    window.matchMedia = matchMediaOriginal;
  });

  const reduzirMovimento = () => {
    window.matchMedia = ((consulta: string) =>
      Object.create(matchMediaOriginal(consulta), {
        matches: { get: () => consulta.includes("reduced-motion") },
      }) as MediaQueryList) as typeof window.matchMedia;
  };

  it.each([
    [1950, "int", undefined, "1.950"],
    [1950.6, "int", undefined, "1.951"],
    [-15, "int", undefined, "−15"],
    [1.55, "dec", undefined, "1,6"],
    [1.375, "dec", 3, "1,375"],
    [2, "dec", undefined, "2,0"],
    [120, "signed", undefined, "+120"],
    [-1200, "signed", undefined, "−1.200"],
    [0, "signed", undefined, "0"],
    [-0.3, "signed", undefined, "0"],
    [0.25, "signed", 2, "+0,25"],
    [Number.NaN, "int", undefined, "—"],
  ] as const)("%s em %s (%s casas) é %s", (valor, formato, casas, texto) => {
    expect(rollText(valor, formato, casas)).toBe(texto);
  });

  it("o nome acessível é o número final, e o único texto da peça, também enquanto rola", () => {
    const Botao = ({ v }: { v: number }) => (
      <button type="button">
        <Roll value={v} /> kcal
      </button>
    );
    const { container, rerender } = render(<Botao v={1950} />);
    expect(screen.getByRole("button")).toHaveAccessibleName("1.950 kcal");
    rerender(<Botao v={2140} />);
    expect(container.querySelector(".co-roll")).toHaveAttribute("data-rolling", "true");
    expect(screen.getByRole("button")).toHaveAccessibleName("2.140 kcal");
    expect(container.textContent).toBe("2.140 kcal");
    expect(container.querySelector(".co-roll__art")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector("[aria-live]")).toBeNull();
  });

  it("não rola ao abrir; quando muda, cada dígito desliza do velho ao novo em 700 ms, e o desenho sai no fim", () => {
    const { container, rerender } = render(<Roll value={950} />);
    expect(pedidos).toEqual([]);
    expect(container.querySelector(".co-roll__art")).toBeNull();

    rerender(<Roll value={1250} />);
    // 950 → 1.250: o 1 é novo (parte do 0), 9 → 2; o 5 e o 0 não mudam.
    expect(pedidos.map((p) => p.quadros)).toEqual([
      [{ transform: "translateY(0%)" }, { transform: "translateY(-10%)" }],
      [{ transform: "translateY(-90%)" }, { transform: "translateY(-20%)" }],
    ]);
    expect(pedidos[0]?.opcoes).toEqual({ duration: 700, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });
    // Em repouso a faixa já está no dígito final: não pisca quando a animação acaba.
    expect(pedidos[1]?.el.style.transform).toBe("translateY(-20%)");
    // O ponto é da folha, e não rola.
    expect([...container.querySelectorAll<HTMLElement>(".co-roll__cell")].map((c) => c.dataset["char"]).join("")).toBe("1.250");
    expect(container.querySelectorAll(".co-roll__strip")).toHaveLength(4);

    act(() => pedidos[0]?.animacao.onfinish?.());
    expect(container.querySelector(".co-roll__art")).toBeNull();
    expect(container.querySelector(".co-roll")).not.toHaveAttribute("data-rolling");
  });

  it("se o valor muda no meio, a coluna segue de onde está, e a animação velha para", () => {
    const { rerender } = render(<Roll value={10} />);
    rerender(<Roll value={50} />);
    const velha = pedidos[0];
    // Onde o navegador diria que a faixa está, no meio do caminho.
    const espiao = vi.spyOn(window, "getComputedStyle").mockImplementation(
      () => ({ transform: "matrix(1, 0, 0, 1, 0, -30)", getPropertyValue: () => "" }) as unknown as CSSStyleDeclaration,
    );
    rerender(<Roll value={70} />);
    espiao.mockRestore();
    expect(velha?.animacao.cancel).toHaveBeenCalled();
    expect(pedidos.at(-1)?.quadros).toEqual([
      { transform: "matrix(1, 0, 0, 1, 0, -30)" },
      { transform: "translateY(-70%)" },
    ]);
  });

  it("quando só o sinal muda, não há o que rolar, e o desenho não fica", () => {
    const { container, rerender } = render(<Roll value={5} format="signed" />);
    rerender(<Roll value={-5} format="signed" />);
    expect(pedidos).toEqual([]);
    expect(container.querySelector(".co-roll__art")).toBeNull();
    expect(container).toHaveTextContent("−5");
  });

  it("com prefers-reduced-motion, a troca não rola: o número esmaece em 120 ms", () => {
    reduzirMovimento();
    const { container, rerender } = render(<Roll value={1950} />);
    rerender(<Roll value={2140} />);
    expect(container.querySelector(".co-roll__art")).toBeNull();
    expect(pedidos).toHaveLength(1);
    expect(pedidos[0]?.el).toHaveClass("co-roll__text");
    expect(pedidos[0]?.quadros).toEqual([{ opacity: 0 }, { opacity: 1 }]);
    expect(pedidos[0]?.opcoes.duration).toBe(120);
    expect(container).toHaveTextContent("2.140");
  });

  it("sem element.animate, troca de uma vez", () => {
    delete proto.animate;
    const { container, rerender } = render(<Roll value={1} className="minha" />);
    rerender(<Roll value={2} className="minha" />);
    expect(container.querySelector(".co-roll__art")).toBeNull();
    expect(container.querySelector(".co-roll")).toHaveClass("minha");
    expect(container).toHaveTextContent("2");
  });

  it("algarismos tabulares, e o texto e as colunas com a mesma largura", () => {
    expect(Object.fromEntries(bloco(".co-roll"))).toMatchObject({
      "font-variant-numeric": "tabular-nums",
      "font-kerning": "none",
      "white-space": "nowrap",
    });
  });

  it("rolando, passa pela vigia da CSP", () => {
    const vigia = vigiarCsp();
    const { rerender } = render(<Roll value={1950} />);
    rerender(<Roll value={2140} />);
    expect(pedidos.length).toBeGreaterThan(0);
    expect(vigia.parar()).toEqual([]);
  });

  it.each(TEMAS)("no tema %s, os três formatos passam no axe", async (tema) => {
    expect(
      await violacoes(
        <p>
          <Roll value={1950} /> <Roll value={1.6} format="dec" /> <Roll value={-15} format="signed" />
        </p>,
        tema,
      ),
    ).toEqual([]);
  });
});

// ---------------------------------------------------------------- Deck --

const ACAO = {
  label: "Adicionar opção",
  content: <button type="button">Adicionar opção</button>,
};

function Opcoes({ n, ...resto }: { n: number } & Partial<DeckProps>) {
  return (
    <Deck label="Opções do almoço" cardLabel={(i, total) => `Opção ${i + 1} de ${total}`} action={ACAO} {...resto}>
      {Array.from({ length: n }, (_, i) => (
        <div key={i}>
          <button type="button">Trocar {i + 1}</button>
        </div>
      ))}
    </Deck>
  );
}

const naTela = () => screen.getAllByRole("group").map((g) => g.getAttribute("aria-label"));
const vagas = (c: HTMLElement) => [...c.querySelectorAll<HTMLElement>(".co-deck__dot")].map((d) => d.dataset["current"] === "true");
const focado = (nome: string) => waitFor(() => expect(document.activeElement).toHaveAccessibleName(nome));

describe("Deck, o selo Hoje", () => {
  it("entra no nome do card de hoje, e à vista tem ícone, texto e borda", () => {
    const { container } = render(<Opcoes n={3} today={1} defaultIndex={1} />);
    const card = screen.getByRole("group", { name: "Opção 2 de 3, hoje" });
    expect(card).toHaveAttribute("data-today", "true");
    const selo = card.querySelector(".co-deck__today");
    expect(selo).toHaveTextContent("Hoje");
    expect(selo?.querySelector("svg")).not.toBeNull();
    expect(container.querySelectorAll(".co-deck__today")).toHaveLength(1);
    expect(Object.fromEntries(bloco(".co-deck__today"))["border"]).toBe("var(--co-control-width) solid var(--co-ink)");
    expect(Object.fromEntries(bloco('.co-deck__card[data-today="true"]:not([hidden])'))["border"]).toBe(
      "calc(var(--co-border-width) * 2) solid var(--co-ink)",
    );
  });

  it("os outros têm só a posição à vista; `null` é nenhum de hoje; sem `today`, nada muda", () => {
    const { container, rerender } = render(<Opcoes n={2} today={null} />);
    expect(naTela()).toEqual(["Opção 1 de 2"]);
    expect(container.querySelector(".co-deck__today")).toBeNull();
    expect([...container.querySelectorAll(".co-deck__position")].map((p) => p.textContent)).toEqual(["1 de 2", "2 de 2"]);
    rerender(<Opcoes n={2} />);
    expect(container.querySelector(".co-deck__top")).toBeNull();
    expect(container.querySelector("[data-framed]")).toBeNull();
  });

  it("o texto do selo é de quem usa", () => {
    render(<Opcoes n={1} today={0} todayLabel="Agora" />);
    expect(naTela()).toEqual(["Opção 1 de 1, agora"]);
  });
});

describe("Deck, o card de ação", () => {
  it.each([1, 2, 3])("com %i opções: a seta chega a ele, e nem a posição nem o indicador o contam", async (n) => {
    const usuario = userEvent.setup();
    const aoTrocar = vi.fn();
    const { container } = render(<Opcoes n={n} defaultIndex={n - 1} onIndexChange={aoTrocar} />);
    expect(naTela()).toEqual([`Opção ${n} de ${n}`]);
    expect(vagas(container)).toHaveLength(n);
    expect(vagas(container).at(-1)).toBe(true);

    const proximo = screen.getByRole("button", { name: "Próximo card" });
    await usuario.click(proximo);
    await focado("Adicionar opção");
    expect(document.activeElement).toHaveAttribute("role", "group");
    expect(naTela()).toEqual(["Adicionar opção"]);
    expect(vagas(container)).toEqual(Array.from({ length: n }, () => false));
    expect(proximo).toHaveAttribute("aria-disabled", "true");
    // A opção vista não mudou.
    expect(aoTrocar).not.toHaveBeenCalled();

    await usuario.keyboard("{ArrowLeft}");
    await focado(`Opção ${n} de ${n}`);
    expect(aoTrocar).not.toHaveBeenCalled();
  });

  it("pelo teclado: End vai a ele, Home volta à primeira, e não dá a volta", async () => {
    const usuario = userEvent.setup();
    const aoTrocar = vi.fn();
    render(<Opcoes n={3} onIndexChange={aoTrocar} defaultIndex={1} />);
    screen.getByRole("button", { name: "Próximo card" }).focus();
    await usuario.keyboard("{End}");
    await focado("Adicionar opção");
    await usuario.keyboard("{ArrowRight}");
    expect(naTela()).toEqual(["Adicionar opção"]);
    await usuario.keyboard("{Home}");
    await focado("Opção 1 de 3");
    expect(aoTrocar.mock.calls).toEqual([[0]]);
  });

  it("o arrasto também chega a ele e volta, com uma opção só", () => {
    render(<Opcoes n={1} />);
    const arrastar = (dx: number) => {
      const card = screen.getByRole("group");
      fireEvent.pointerDown(card, { pointerId: 1, button: 0, clientX: 200 });
      fireEvent.pointerMove(card, { pointerId: 1, clientX: 200 + dx });
      fireEvent.pointerUp(card, { pointerId: 1, clientX: 200 + dx });
    };
    arrastar(-DECK_LIMIAR - 5);
    expect(naTela()).toEqual(["Adicionar opção"]);
    arrastar(DECK_LIMIAR + 5);
    expect(naTela()).toEqual(["Opção 1 de 1"]);
  });

  it("o arrasto do dedo, que não gera clique, não engole o primeiro Enter no botão da ação", async () => {
    const aoAdicionar = vi.fn();
    render(
      <Opcoes
        n={1}
        action={{
          label: "Adicionar opção",
          content: (
            <button type="button" onClick={aoAdicionar}>
              Adicionar opção
            </button>
          ),
        }}
      />,
    );
    const card = screen.getByRole("group");
    fireEvent.pointerDown(card, { pointerId: 1, button: 0, clientX: 300 });
    fireEvent.pointerMove(card, { pointerId: 1, clientX: 200 });
    fireEvent.pointerUp(card, { pointerId: 1, clientX: 200 });
    await focado("Adicionar opção");
    const usuario = userEvent.setup();
    screen.getByRole("button", { name: "Adicionar opção" }).focus();
    await usuario.keyboard("{Enter}");
    expect(aoAdicionar).toHaveBeenCalledTimes(1);
  });

  it("fica com a altura do card que saiu, para as setas não fugirem do dedo", async () => {
    const altura = vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(484);
    render(<Opcoes n={1} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Próximo card" }));
    expect(screen.getByRole("group", { name: "Adicionar opção" }).style.minHeight).toBe("484px");
    altura.mockRestore();
  });

  it("a opção que entra, ou o `index` que muda por fora, devolve às opções, e não volta sozinho à ação", async () => {
    const usuario = userEvent.setup();
    function Tela() {
      const [n, definirN] = useState(1);
      const [i, definirI] = useState(0);
      return (
        <>
          <Opcoes n={n} index={i} onIndexChange={definirI} />
          <button type="button" onClick={() => definirN(2)}>
            entrou
          </button>
          <button type="button" onClick={() => definirI((v) => 1 - v)}>
            por fora
          </button>
        </>
      );
    }
    render(<Tela />);
    await usuario.click(screen.getByRole("button", { name: "Próximo card" }));
    expect(naTela()).toEqual(["Adicionar opção"]);
    await usuario.click(screen.getByRole("button", { name: "entrou" }));
    expect(naTela()).toEqual(["Opção 1 de 2"]);

    await usuario.keyboard("{Tab}");
    screen.getByRole("button", { name: "Próximo card" }).focus();
    await usuario.keyboard("{End}");
    expect(naTela()).toEqual(["Adicionar opção"]);
    await usuario.click(screen.getByRole("button", { name: "por fora" }));
    expect(naTela()).toEqual(["Opção 2 de 2"]);
    await usuario.click(screen.getByRole("button", { name: "por fora" }));
    expect(naTela()).toEqual(["Opção 1 de 2"]);
  });

  it("sem opção nenhuma, é ele que aparece, sem setas", () => {
    render(<Opcoes n={0} />);
    expect(naTela()).toEqual(["Adicionar opção"]);
    expect(screen.queryByRole("button", { name: "Próximo card" })).toBeNull();
  });
});

describe("Deck, lado a lado", () => {
  let largura = 0;
  let avisar: () => void = () => {};
  const desligar = vi.fn();

  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(() => largura);
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(aviso: () => void) {
          avisar = aviso;
        }
        observe() {}
        disconnect = desligar;
      },
    );
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("no largo, nenhum card fica hidden, na ordem do documento, sem setas nem indicador, com o selo", () => {
    largura = 1000;
    const { container } = render(<Opcoes n={3} today={1} sideBySideFrom={DECK_LADO_A_LADO} />);
    expect(container.querySelectorAll("[hidden]")).toHaveLength(0);
    expect(naTela()).toEqual(["Opção 1 de 3", "Opção 2 de 3, hoje", "Opção 3 de 3", "Adicionar opção"]);
    expect(container.querySelector(".co-deck__controls")).toBeNull();
    expect(container.querySelector(".co-deck__today")).toHaveTextContent("Hoje");
    const regiao = screen.getByRole("region", { name: "Opções do almoço" });
    expect(regiao).not.toHaveAttribute("aria-roledescription");
    expect(regiao).toHaveAttribute("data-layout", "side-by-side");
  });

  it("no largo, o foco anda pelo Tab, e nem a tecla nem o arrasto trocam nada", async () => {
    largura = 1000;
    const usuario = userEvent.setup();
    const aoTrocar = vi.fn();
    render(<Opcoes n={2} sideBySideFrom={760} onIndexChange={aoTrocar} />);
    for (const nome of ["Trocar 1", "Trocar 2", "Adicionar opção"]) {
      await usuario.tab();
      expect(document.activeElement).toBe(screen.getByRole("button", { name: nome }));
    }
    const card = screen.getByRole("group", { name: "Opção 1 de 2" });
    fireEvent.keyDown(card, { key: "ArrowRight" });
    fireEvent.pointerDown(card, { pointerId: 1, button: 0, clientX: 300 });
    fireEvent.pointerMove(card, { pointerId: 1, clientX: 100 });
    fireEvent.pointerUp(card, { pointerId: 1, clientX: 100 });
    expect(aoTrocar).not.toHaveBeenCalled();
    expect(card).not.toHaveAttribute("data-dragging");
  });

  it("a largura que muda troca o modo, e o arrasto do meio do caminho não sobra", () => {
    largura = 400;
    const { container, unmount } = render(<Opcoes n={3} sideBySideFrom={760} />);
    expect(naTela()).toEqual(["Opção 1 de 3"]);
    const card = screen.getByRole("group");
    fireEvent.pointerDown(card, { pointerId: 1, button: 0, clientX: 300 });
    fireEvent.pointerMove(card, { pointerId: 1, clientX: 250 });
    expect(card).toHaveAttribute("data-dragging", "true");

    largura = 760;
    act(() => avisar());
    expect(naTela()).toHaveLength(4);
    largura = 735;
    act(() => avisar());
    expect(naTela()).toEqual(["Opção 1 de 3"]);
    expect(container.querySelector("[data-dragging]")).toBeNull();
    unmount();
    expect(desligar).toHaveBeenCalled();
  });

  it("a barra de rolagem que aparece e some não faz o modo piscar", () => {
    largura = 764;
    render(<Opcoes n={3} sideBySideFrom={760} />);
    const modos: number[] = [];
    for (let volta = 0; volta < 3; volta++) {
      for (const l of [749, 764]) {
        largura = l;
        act(() => avisar());
        modos.push(naTela().length);
      }
    }
    expect(modos).toEqual([4, 4, 4, 4, 4, 4]);
  });

  it("ao estreitar, fica na tela o card que tem o foco, e o foco com ele", async () => {
    largura = 1000;
    const aoTrocar = vi.fn();
    render(<Opcoes n={3} sideBySideFrom={760} onIndexChange={aoTrocar} />);
    const estreitar = (alvo: HTMLElement) => {
      largura = 1000;
      act(() => avisar());
      alvo.focus();
      largura = 400;
      act(() => avisar());
    };
    const acao = screen.getByRole("button", { name: "Adicionar opção" });
    estreitar(acao);
    expect(naTela()).toEqual(["Adicionar opção"]);
    await waitFor(() => expect(document.activeElement).toBe(acao));
    expect(aoTrocar).not.toHaveBeenCalled();

    const trocar = screen.getByRole("button", { name: "Trocar 2", hidden: true });
    estreitar(trocar);
    expect(naTela()).toEqual(["Opção 2 de 3"]);
    await waitFor(() => expect(document.activeElement).toBe(trocar));
    expect(aoTrocar.mock.calls).toEqual([[1]]);
  });

  it("ao alargar, o foco da seta que some vai para o card atual; o foco de fora fica onde está", () => {
    largura = 400;
    render(
      <>
        <Opcoes n={3} defaultIndex={1} sideBySideFrom={760} />
        <button type="button">fora</button>
      </>,
    );
    screen.getByRole("button", { name: "Próximo card" }).focus();
    largura = 1000;
    act(() => avisar());
    expect(document.activeElement).toBe(screen.getByRole("group", { name: "Opção 2 de 3" }));

    const fora = screen.getByRole("button", { name: "fora" });
    fora.focus();
    largura = 400;
    act(() => avisar());
    largura = 1000;
    act(() => avisar());
    expect(document.activeElement).toBe(fora);
  });

  it("sem `sideBySideFrom`, é carrossel em qualquer largura; sem ResizeObserver, vale a primeira medida", () => {
    largura = 2000;
    const { unmount } = render(<Opcoes n={3} />);
    expect(naTela()).toHaveLength(1);
    unmount();
    vi.stubGlobal("ResizeObserver", undefined);
    render(<Opcoes n={3} sideBySideFrom={760} />);
    expect(naTela()).toHaveLength(4);
  });

  it.each(TEMAS)("no tema %s, o selo e a ação passam no axe nas duas larguras", async (tema) => {
    for (const l of [358, 1000]) {
      largura = l;
      for (const n of [1, 2, 3]) {
        expect(await violacoes(<Opcoes n={n} today={0} sideBySideFrom={760} />, tema), `${n} a ${l}px`).toEqual([]);
      }
    }
  });
});

// ------------------------------------------------------------- DayDial --

const ARCOS: DayDialArc[] = [
  { key: "cafe", start: "07:00", end: "10:00", shareBp: 2030, label: "Café da manhã, 07:00, 395 kcal", done: true },
  { key: "almoco", start: "12:30", end: "16:00", shareBp: 2970, label: "Almoço, 12:30, 580 kcal" },
];

describe("DayDial, a refeição feita", () => {
  it('o nome do arco termina em ", feita", e só o dele', () => {
    render(<DayDial label="Meta do dia" arcs={ARCOS} center={["1.950 kcal"]} />);
    expect(
      screen.getByRole("img", {
        name: "Meta do dia: Café da manhã, 07:00, 395 kcal, feita; Almoço, 12:30, 580 kcal",
      }),
    ).toBeInTheDocument();
    expect(dayDialName("Dia", [{ label: "Ceia", done: false }])).toBe("Dia: Ceia");
  });

  it("o sinal é forma: um disco com o visto, em pé, só no arco feito", () => {
    const { container } = render(<DayDial label="Meta do dia" arcs={ARCOS} center={["x"]} />);
    const vistos = [...container.querySelectorAll<SVGGElement>(".co-daydial__done")];
    expect(vistos.map((v) => v.dataset["key"])).toEqual(["cafe"]);
    expect(vistos[0]?.querySelector("circle")).not.toBeNull();
    expect(vistos[0]?.querySelector("path")).not.toBeNull();
    // Por cima de todos os arcos: o seguinte não cobre o disco.
    expect(vistos[0]?.nextElementSibling).toBeNull();
    // Os giros somam zero: 105° do arco, o do lugar, e a volta.
    expect(vistos[0]?.getAttribute("transform")).toBe("rotate(105)");
    const giros = [...(vistos[0]?.firstElementChild?.getAttribute("transform") ?? "").matchAll(/rotate\((-?[\d.]+)\)/g)].map((m) => Number(m[1]));
    expect(105 + giros.reduce((a, b) => a + b, 0)).toBeCloseTo(0, 1);
  });

  it("ao abrir, o disco gira junto do arco dele", () => {
    const pedidos: { classe: string; chave: string | undefined; quadros: Keyframe[]; atraso: unknown }[] = [];
    const proto = Element.prototype as unknown as { animate?: unknown };
    const original = proto.animate;
    proto.animate = function (this: SVGGElement, quadros: Keyframe[], opcoes: KeyframeAnimationOptions) {
      pedidos.push({ classe: this.getAttribute("class") ?? "", chave: this.dataset["key"], quadros, atraso: opcoes.delay });
      return {};
    };
    try {
      render(<DayDial label="Dia" arcs={ARCOS.map((a) => ({ ...a, done: true }))} center={["x"]} />);
    } finally {
      if (original) proto.animate = original;
      else delete proto.animate;
    }
    const de = (classe: string) =>
      pedidos.filter((p) => p.classe === classe).map(({ chave, quadros, atraso }) => ({ chave, quadros, atraso }));
    expect(de("co-daydial__done")).toHaveLength(2);
    expect(de("co-daydial__done")).toEqual(de("co-daydial__arc"));
  });

  it("no arco comprido o disco fica sobre ele; no curto vai para fora do anel, longe do texto do centro", () => {
    expect(dayDialDonePosition(45, 9)).toMatchObject({ distance: 38, radius: 4 });
    for (const [graus, largura] of [[7.5, 6], [15, 6], [15, 3]] as const) {
      const curto = dayDialDonePosition(graus, largura);
      // O disco inteiro para fora da borda de fora do arco, e dentro do desenho (50).
      expect(curto.distance - curto.radius, `${graus}°`).toBeGreaterThan(38 + largura / 2);
      expect(curto.distance + curto.radius).toBeLessThan(50);
      expect(curto.angle).toBeGreaterThan(0);
      expect(curto.angle).toBeLessThan(graus);
    }
  });

  it("dois arcos de meia hora seguidos: os discos não se encostam", () => {
    const { distance, radius } = dayDialDonePosition(7.5, 4);
    // A corda entre os dois centros, contra os dois raios com o contorno (meia unidade cada).
    const entreCentros = 2 * distance * Math.sin((3.75 * Math.PI) / 180);
    expect(entreCentros).toBeGreaterThan(2 * radius + radius / 4);
  });

  it.each(TEMAS)("no tema %s, passa no axe", async (tema) => {
    expect(await violacoes(<DayDial label="Meta do dia" arcs={ARCOS} center={["x"]} />, tema)).toEqual([]);
  });
});
