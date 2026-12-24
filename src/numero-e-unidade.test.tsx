import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { MacroBar } from "./molecules/MacroBar";
import { MacroSplit } from "./molecules/MacroSplit";
import "./styles.css";

/**
 * O número e a unidade dos macros aparecem inteiros e juntos (adendos do
 * ADR-013 e do ADR-027). "46 g" partia em "46" e "g" com a letra ampliada, na
 * barra empilhada e na legenda da faixa. O happy-dom não faz layout: a prova é
 * o texto do DOM e a regra computada, e a medida em pixel, no navegador, está
 * nos adendos.
 */

const INQUEBRAVEL = "\u00a0";

afterEach(() => {
  for (const isca of document.head.querySelectorAll("style[data-isca]")) isca.remove();
});

function iscar(css: string) {
  const isca = document.createElement("style");
  isca.dataset["isca"] = "";
  isca.textContent = css;
  document.head.append(isca);
}

const LAYOUTS = ["stacked", "inline", "compact"] as const;
const valor = (raiz: HTMLElement) => raiz.querySelector(".co-macro__value") as HTMLElement;

describe.each(LAYOUTS)("MacroBar %s", (layout) => {
  it("o número e a unidade vão presos, e o nome da barra segue com o texto recebido", () => {
    const { container } = render(<MacroBar name="Carboidrato" value={46} target={90} valueText="46 g" layout={layout} />);
    expect(valor(container).textContent).toBe(`46${INQUEBRAVEL}g`);
    expect(screen.getByRole("progressbar")).toHaveAccessibleName("Carboidrato: 46 g");
    expect(screen.getByText("46 g")).toBeInTheDocument();
  });

  it("o número não parte, mesmo dentro de um painel que pede `anywhere`", () => {
    const { container } = render(
      <div style={{ overflowWrap: "anywhere" }}>
        <MacroBar name="Carboidrato" value={46} target={90} layout={layout} />
      </div>,
    );
    expect(getComputedStyle(valor(container)).overflowWrap).toBe("break-word");
  });
});

describe("o que se prende é só a unidade que fecha o texto", () => {
  it.each([
    ["222,2 de 222 g", `222,2 de 222${INQUEBRAVEL}g`],
    ["540 kcal", `540${INQUEBRAVEL}kcal`],
    ["28 %", `28${INQUEBRAVEL}%`],
    ["a TACO não informa", "a TACO não informa"],
    ["4 porções", "4 porções"],
    ["135g", "135g"],
  ])("%s", (texto, esperado) => {
    const { container } = render(<MacroBar name="Proteína" value={1} target={2} valueText={texto} />);
    expect(valor(container).textContent).toBe(esperado);
  });
});

/** O que deixa a linha empilhada ou em linha espremer o número. Vazio é o certo. */
function porQueEspreme(raiz: HTMLElement): string[] {
  const estilo = (seletor: string) => getComputedStyle(raiz.querySelector(seletor) as Element);
  const defeitos: string[] = [];
  if (estilo(".co-macro__head").flexWrap !== "wrap") defeitos.push("o número não desce");
  if (estilo(".co-macro__head .co-macro__name").width !== "min-content") {
    defeitos.push("o nome não cede pela palavra mais longa");
  }
  if (estilo(".co-macro__head .co-macro__value").flexShrink !== "0") defeitos.push("o número encolhe");
  return defeitos;
}

describe("quando não cabe, o número desce inteiro", () => {
  const Barra = () => <MacroBar name="Carboidrato líquido" value={46} target={90} />;

  it("na empilhada", () => {
    const { container } = render(<Barra />);
    expect(porQueEspreme(container)).toEqual([]);
  });

  it("a isca: a linha que não quebra da 2.5.2 reprova", () => {
    iscar(`
      .co-macro__head { flex-wrap: nowrap; }
      .co-macro__head .co-macro__name { width: auto; }
      .co-macro__head .co-macro__value { flex-shrink: 1; }
    `);
    const { container } = render(<Barra />);
    expect(porQueEspreme(container)).toEqual([
      "o número não desce",
      "o nome não cede pela palavra mais longa",
      "o número encolhe",
    ]);
  });

  it("na em linha, a figura desce em vez de o grupo a cortar", () => {
    const { container } = render(<MacroBar name="Proteína" value={46} target={90} layout="inline" />);
    expect(getComputedStyle(container.firstElementChild as Element).flexWrap).toBe("wrap");
  });
});

/** O que separa os gramas da unidade, ou faz um vazar sobre o vizinho. */
function porQueSepara(raiz: HTMLElement): string[] {
  const estilo = (seletor: string) => getComputedStyle(raiz.querySelector(seletor) as Element);
  const defeitos: string[] = [];
  if (estilo(".co-macro-split__grams").whiteSpace !== "nowrap") defeitos.push("o número parte da unidade");
  if (estilo(".co-macro-split__item").minWidth !== "min-content") defeitos.push("a coluna não alarga");
  if (estilo(".co-macro-split__legend").flexWrap !== "wrap") defeitos.push("a terceira não desce");
  return defeitos;
}

describe("MacroSplit", () => {
  const Faixa = () => <MacroSplit protein={135} carb={46} fat={1072} />;

  it("o número e a unidade ficam na mesma linha, e a coluna alarga ou desce", () => {
    const { container } = render(<Faixa />);
    expect(porQueSepara(container)).toEqual([]);
  });

  it("a isca: as três colunas fixas da 2.5.2 reprovam", () => {
    iscar(`
      .co-macro-split__legend { flex-wrap: nowrap; }
      .co-macro-split__item { min-width: 0; }
      .co-macro-split__grams { white-space: normal; }
    `);
    const { container } = render(<Faixa />);
    expect(porQueSepara(container)).toEqual([
      "o número parte da unidade",
      "a coluna não alarga",
      "a terceira não desce",
    ]);
  });
});
