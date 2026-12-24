/// <reference types="vite/client" />
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState, type KeyboardEvent } from "react";
import { describe, expect, it, vi } from "vitest";
import { Dot } from "./atoms/Dot";
import { Roll } from "./atoms/Roll";
import { DayDial } from "./molecules/DayDial";
import { ListRow } from "./molecules/ListRow";
import { MacroBar } from "./molecules/MacroBar";
import { MacroSplit } from "./molecules/MacroSplit";
import { ScreenHeader } from "./molecules/ScreenHeader";
import { RadioGroup } from "./molecules/RadioGroup";
import { bloco, REGRAS } from "./test/folha";
import { hourVars } from "./theme/hour";
import "./styles.css";

/**
 * O que as telas da F4 do Basalto pedem à Coluna (cartões slipalison/basalto#216,
 * #217, #218, #219 e #223). O happy-dom não faz layout: o pixel é do navegador,
 * e aqui se prova a árvore, o nome acessível, o teclado e a regra da folha.
 */

const regra = (seletor: string) => Object.fromEntries(bloco(seletor));

// ------------------------------------------------ a opção indisponível --

describe("a ListRow indisponível diz o motivo (ADR-007, adendo)", () => {
  const linha = (motivo: string | undefined, escolher = vi.fn()) => (
    <ListRow mark="single" unavailable={motivo} onClick={escolher}>
      Almoço
    </ListRow>
  );

  it("mostra o motivo à vista, e ele entra no nome que o leitor de tela ouve", () => {
    render(linha("Já está aqui"));
    const radio = screen.getByRole("radio", { name: /Almoço.*Já está aqui/ });
    expect(radio.querySelector(".co-list-row__reason")?.textContent).toBe("Já está aqui");
  });

  it("fica com aria-disabled, continua no foco e o toque não escolhe", () => {
    const escolher = vi.fn();
    render(linha("Já está aqui", escolher));
    const radio = screen.getByRole("radio");
    expect(radio.getAttribute("aria-disabled")).toBe("true");
    expect((radio as HTMLButtonElement).disabled).toBe(false);
    radio.focus();
    expect(document.activeElement).toBe(radio);
    fireEvent.click(radio);
    expect(escolher).not.toHaveBeenCalled();
  });

  it.each([undefined, ""])("sem motivo (%j) não há desligado: a linha escolhe, como antes", (motivo) => {
    const escolher = vi.fn();
    const { container } = render(linha(motivo, escolher));
    const radio = screen.getByRole("radio");
    expect(radio.hasAttribute("aria-disabled")).toBe(false);
    expect(container.querySelector(".co-list-row__reason")).toBeNull();
    fireEvent.click(radio);
    expect(escolher).toHaveBeenCalledTimes(1);
  });

  it("se vê indisponível sem apagar o texto: tinta 2, moldura tracejada, e nenhuma opacidade", () => {
    expect(regra('.co-list-row[aria-disabled="true"]')).toMatchObject({
      color: "var(--co-ink-2)",
      cursor: "not-allowed",
    });
    expect(regra('.co-list-row[aria-disabled="true"] .co-list-row__mark')).toMatchObject({
      "border-style": "dashed",
    });
    expect(regra('.co-list-row[aria-disabled="true"]')).not.toHaveProperty("opacity");
    // Com o motivo, o que está à direita desce em vez de espremer o texto (ADR-015).
    expect(regra('.co-list-row[aria-disabled="true"]')).toMatchObject({ "flex-wrap": "wrap" });
  });
});

// -------------------------------------------------------- o grupo de rádio --

const REFEICOES = ["Café", "Almoço", "Lanche", "Jantar"] as const;

interface GrupoProps {
  inicial?: string;
  indisponivel?: string;
  arrows?: "select" | "focus";
  aoEscolher?: (nome: string) => void;
}

function Grupo({ inicial, indisponivel, arrows, aoEscolher }: Readonly<GrupoProps>) {
  const [escolhida, definir] = useState(inicial);
  return (
    <>
      <RadioGroup label="Em qual refeição?" {...(arrows ? { arrows } : {})}>
        {REFEICOES.map((nome) => (
          <ListRow
            key={nome}
            mark="single"
            selected={escolhida === nome}
            unavailable={indisponivel === nome ? "Já está aqui" : undefined}
            onClick={() => {
              definir(nome);
              aoEscolher?.(nome);
            }}
          >
            {nome}
          </ListRow>
        ))}
      </RadioGroup>
      <button type="button">Depois</button>
    </>
  );
}

const radio = (nome: string) => screen.getByRole("radio", { name: new RegExp(`^${nome}`) });
/** As refeições que são parada de Tab. */
const paradas = () =>
  screen
    .getAllByRole("radio")
    .filter((r) => r.tabIndex === 0)
    .map((r) => r.textContent);
const marcadas = () =>
  screen
    .getAllByRole("radio")
    .filter((r) => r.getAttribute("aria-checked") === "true")
    .map((r) => r.textContent);

describe("o RadioGroup dá o teclado do radiogroup (ADR-007, adendo)", () => {
  it("é um radiogroup com o nome do rótulo", () => {
    render(<Grupo />);
    expect(screen.getByRole("radiogroup", { name: "Em qual refeição?" })).toBeTruthy();
  });

  it("um Tab só: entra na escolhida, e o seguinte já sai do grupo", async () => {
    const pessoa = userEvent.setup();
    render(<Grupo inicial="Lanche" />);
    expect(paradas()).toEqual(["Lanche"]);
    await pessoa.tab();
    expect(document.activeElement).toBe(radio("Lanche"));
    await pessoa.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Depois" }));
    await pessoa.tab({ shift: true });
    expect(document.activeElement).toBe(radio("Lanche"));
  });

  it("sem escolha, o Tab entra na primeira disponível e não marca nada", async () => {
    const pessoa = userEvent.setup();
    const aoEscolher = vi.fn();
    render(<Grupo indisponivel="Café" aoEscolher={aoEscolher} />);
    await pessoa.tab();
    expect(document.activeElement).toBe(radio("Almoço"));
    expect(marcadas()).toEqual([]);
    expect(aoEscolher).not.toHaveBeenCalled();
  });

  it.each([
    ["{ArrowDown}", "Lanche"],
    ["{ArrowRight}", "Lanche"],
    ["{ArrowUp}", "Café"],
    ["{ArrowLeft}", "Café"],
    ["{Home}", "Café"],
    ["{End}", "Jantar"],
  ])("%s leva o foco e a marca para %s", async (tecla, destino) => {
    const pessoa = userEvent.setup();
    render(<Grupo inicial="Almoço" />);
    await pessoa.tab();
    await pessoa.keyboard(tecla);
    expect(document.activeElement).toBe(radio(destino));
    expect(marcadas()).toEqual([destino]);
    expect(paradas()).toEqual([destino]);
  });

  it("as setas dão a volta nas duas pontas", async () => {
    const pessoa = userEvent.setup();
    render(<Grupo inicial="Jantar" />);
    await pessoa.tab();
    await pessoa.keyboard("{ArrowDown}");
    expect(marcadas()).toEqual(["Café"]);
    await pessoa.keyboard("{ArrowUp}");
    expect(marcadas()).toEqual(["Jantar"]);
  });

  it("a indisponível recebe o foco, para o motivo ser ouvido, e a escolha fica onde estava", async () => {
    const pessoa = userEvent.setup();
    const aoEscolher = vi.fn();
    render(<Grupo inicial="Café" indisponivel="Almoço" aoEscolher={aoEscolher} />);
    await pessoa.tab();
    await pessoa.keyboard("{ArrowDown}");
    expect(document.activeElement).toBe(radio("Almoço"));
    expect(marcadas()).toEqual(["Café"]);
    expect(aoEscolher).not.toHaveBeenCalled();
    // Ela é a parada enquanto tem o foco: o Tab sai do grupo, sem voltar à marcada.
    await pessoa.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Depois" }));
    // Fora do grupo, a parada volta à marcada.
    expect(paradas()).toEqual(["Café"]);
  });

  it('com arrows="focus", as setas só andam, e o Espaço escolhe', async () => {
    const pessoa = userEvent.setup();
    const aoEscolher = vi.fn();
    render(<Grupo arrows="focus" aoEscolher={aoEscolher} />);
    await pessoa.tab();
    await pessoa.keyboard("{ArrowDown}{ArrowDown}");
    expect(document.activeElement).toBe(radio("Lanche"));
    expect(aoEscolher).not.toHaveBeenCalled();
    await pessoa.keyboard(" ");
    expect(aoEscolher).toHaveBeenCalledExactlyOnceWith("Lanche");
  });

  it("a seta com Alt, Ctrl ou Meta é do navegador, e a tecla que não anda passa", () => {
    const aoEscolher = vi.fn();
    render(<Grupo inicial="Almoço" aoEscolher={aoEscolher} />);
    for (const modificador of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }]) {
      expect(fireEvent.keyDown(radio("Almoço"), { key: "ArrowLeft", ...modificador })).toBe(true);
    }
    expect(fireEvent.keyDown(radio("Almoço"), { key: "a" })).toBe(true);
    expect(aoEscolher).not.toHaveBeenCalled();
  });

  it("os ouvintes de quem usa continuam, e o preventDefault dele cala o do grupo", () => {
    const onKeyDown = vi.fn((evento: KeyboardEvent) => evento.preventDefault());
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    const escolher = vi.fn();
    render(
      <RadioGroup aria-label="Tipo" onKeyDown={onKeyDown} onFocus={onFocus} onBlur={onBlur}>
        <ListRow mark="single" onClick={escolher}>
          Um
        </ListRow>
        <ListRow mark="single" onClick={escolher}>
          Dois
        </ListRow>
      </RadioGroup>,
    );
    act(() => radio("Um").focus());
    fireEvent.keyDown(radio("Um"), { key: "ArrowDown" });
    act(() => radio("Um").blur());
    expect([onKeyDown, onFocus, onBlur].map((ouvinte) => ouvinte.mock.calls.length)).toEqual([1, 1, 1]);
    expect(escolher).not.toHaveBeenCalled();
  });

  it("a linha que chega depois, por estado de dentro, não vira uma segunda parada", async () => {
    let chegar = () => {};
    function Depois() {
      const [veio, definir] = useState(false);
      chegar = () => definir(true);
      return veio ? (
        <ListRow mark="single" onClick={vi.fn()}>
          Ceia
        </ListRow>
      ) : null;
    }
    render(
      <RadioGroup aria-label="Refeição">
        <ListRow mark="single" onClick={vi.fn()}>
          Café
        </ListRow>
        <Depois />
      </RadioGroup>,
    );
    act(() => chegar());
    await waitFor(() => expect(paradas()).toEqual(["Café"]));
    expect(radio("Ceia").tabIndex).toBe(-1);
  });

  it("o erro que aparece no grupo sem rótulo não perde o teclado", async () => {
    const pessoa = userEvent.setup();
    function ComErro() {
      const [escolhida, definir] = useState<string>();
      return (
        <RadioGroup aria-label="Refeição" error={escolhida ? "Essa refeição está cheia." : undefined}>
          {REFEICOES.map((nome) => (
            <ListRow key={nome} mark="single" selected={escolhida === nome} onClick={() => definir(nome)}>
              {nome}
            </ListRow>
          ))}
        </RadioGroup>
      );
    }
    render(<ComErro />);
    await pessoa.tab();
    await pessoa.keyboard(" ");
    expect(screen.getByText("Essa refeição está cheia.")).toBeTruthy();
    expect(paradas()).toEqual(["Café"]);
  });
});

// ------------------------------------------- o número que rola nas peças --

/** Os pedidos de animação: o happy-dom não anima. */
function comAnimacao() {
  const pedidos: Element[] = [];
  const proto = Element.prototype as unknown as { animate?: unknown };
  const original = proto.animate;
  proto.animate = function (this: Element) {
    pedidos.push(this);
    return { onfinish: null, cancel: () => {} };
  };
  return {
    pedidos,
    desfazer: () => {
      if (original) proto.animate = original;
      else delete proto.animate;
    },
  };
}

const texto = (no: Element | null) => no?.textContent?.replaceAll("\u00a0", " ");

describe("o número rola dentro das peças de número (ADR-028, adendo)", () => {
  it("o Roll com unidade é uma palavra só: o número e a unidade não se separam", () => {
    const { container, rerender } = render(<Roll value={98} unit="g" />);
    expect(texto(container.querySelector(".co-roll__text"))).toBe("98 g");
    const animacao = comAnimacao();
    try {
      rerender(<Roll value={135} unit="g" />);
      // O texto é o final desde o primeiro quadro, e é ele que dá a largura.
      expect(texto(container.querySelector(".co-roll__text"))).toBe("135 g");
      expect(container.querySelector(".co-roll__art")?.getAttribute("aria-hidden")).toBe("true");
      const celulas = [...container.querySelectorAll(".co-roll__cell")];
      expect(celulas.map((c) => c.getAttribute("data-char")).join("")).toBe("135\u00a0g");
      expect(container.querySelectorAll(".co-roll__strip")).toHaveLength(3);
      expect(animacao.pedidos).toHaveLength(3);
    } finally {
      animacao.desfazer();
    }
  });

  const barra = (gramas: number) => (
    <MacroBar
      name="Proteína"
      value={gramas}
      target={135}
      valueText={`${gramas} g`}
      valueContent={<Roll value={gramas} unit="g" />}
    />
  );

  it.each(["stacked", "inline", "compact"] as const)(
    "MacroBar %s: o que se vê rola, e o nome da barra segue com o texto inteiro",
    (layout) => {
      const { container } = render(
        <MacroBar name="Proteína" value={68} target={135} valueText="68 g" valueContent={<Roll value={68} />} layout={layout} />,
      );
      expect(container.querySelector(".co-macro__value .co-roll")).not.toBeNull();
      expect(screen.getByRole("progressbar").getAttribute("aria-label")).toBe("Proteína: 68 g");
    },
  );

  it("MacroBar: ao mudar, o nome muda uma vez para o valor final, e nada anuncia os quadros", () => {
    const { container, rerender } = render(barra(68));
    const animacao = comAnimacao();
    try {
      rerender(barra(90));
      expect(screen.getByRole("progressbar").getAttribute("aria-label")).toBe("Proteína: 90 g");
      expect(texto(container.querySelector(".co-macro__value .co-roll__text"))).toBe("90 g");
      expect(container.querySelector("[aria-live]")).toBeNull();
    } finally {
      animacao.desfazer();
    }
  });

  it("MacroSplit: o format aceita o Roll, e a legenda continua em texto", () => {
    const divisao = (proteina: number) => (
      <MacroSplit protein={proteina} carb={210} fat={62} format={(gramas) => <Roll value={gramas} />} />
    );
    const { container, rerender } = render(divisao(135));
    const animacao = comAnimacao();
    try {
      rerender(divisao(150));
      const itens = [...container.querySelectorAll(".co-macro-split__item")];
      expect(texto(itens[0]?.querySelector(".co-roll__text") ?? null)).toBe("150");
      expect(itens[0]?.querySelectorAll(".co-roll__strip")).toHaveLength(3);
      expect(itens[1]?.querySelector(".co-roll__art")).toBeNull();
    } finally {
      animacao.desfazer();
    }
  });

  it("DayDial: o centro aceita o Roll, e o nome da figura continua sendo o rótulo", () => {
    const relogio = (kcal: number) => (
      <DayDial
        label={`Meta do dia de ${kcal} kcal`}
        arcs={[]}
        center={["Meta do dia", <Roll value={kcal} unit="kcal" />, "em 5 refeições"]}
      />
    );
    const { container, rerender } = render(relogio(1950));
    const animacao = comAnimacao();
    try {
      rerender(relogio(2140));
      const numero = container.querySelector('.co-daydial__line[data-role="main"]');
      expect(texto(numero?.querySelector(".co-roll__text") ?? null)).toBe("2.140 kcal");
      expect(numero?.closest("[aria-hidden='true']")).not.toBeNull();
      expect(screen.getByRole("img", { name: "Meta do dia de 2140 kcal" })).toBeTruthy();
    } finally {
      animacao.desfazer();
    }
  });

  it("com prefers-reduced-motion nada rola: o valor novo só esmaece", () => {
    const original = window.matchMedia;
    window.matchMedia = ((consulta: string) => ({ matches: consulta.includes("reduce") })) as typeof window.matchMedia;
    const { container, rerender } = render(barra(68));
    const animacao = comAnimacao();
    try {
      rerender(barra(90));
      expect(container.querySelector(".co-roll__art")).toBeNull();
      expect(animacao.pedidos).toHaveLength(1);
    } finally {
      animacao.desfazer();
      window.matchMedia = original;
    }
  });
});

// ------------------------------------------------- os tons do prato no Dot --

const GRUPOS = ["protein", "carb", "veg", "fruit", "dairy", "fat"] as const;

describe("o Dot com os seis grupos do prato (ADR-025, adendo)", () => {
  it.each(GRUPOS)("%s usa a cor do papel do alimento, e continua decorativo", (grupo) => {
    const { container } = render(<Dot tone={grupo} />);
    const ponto = container.querySelector(".co-dot");
    expect(ponto?.getAttribute("data-tone")).toBe(grupo);
    expect(ponto?.getAttribute("aria-hidden")).toBe("true");
    expect(regra(`.co-dot[data-tone="${grupo}"]`)).toMatchObject({ background: `var(--co-role-${grupo})` });
  });

  // No claro, a cor do papel mede de 1,7 a 2,7:1 sobre os fundos: quem faz o
  // ponto se ver é o contorno, provado a 3:1 em `tokens/contraste.test.ts`.
  it.each(GRUPOS)("%s tem o contorno que se vê sobre o fundo nos dois temas", (grupo) => {
    const contorno = REGRAS.filter((r) => r.seletores.includes(`.co-dot[data-tone="${grupo}"]`)).flatMap(
      (r) => r.declaracoes,
    );
    expect(contorno).toContainEqual(["box-sizing", "border-box"]);
    expect(contorno).toContainEqual(["border", "var(--co-border-width) solid var(--co-control)"]);
  });
});

// ------------------------------------------- o cabeçalho tingido pela hora --

describe("o ScreenHeader tingido pela cor da hora (ADR-027, adendo)", () => {
  it("com hour, leva o matiz e o croma da hora pelo CSSOM", () => {
    const { container } = render(<ScreenHeader title="Almoço" eyebrow="12:30 · alvo 580 kcal" hour="12:30" />);
    const cabecalho = container.querySelector("header") as HTMLElement;
    expect(cabecalho.getAttribute("data-tint")).toBe("hora");
    const { h, c } = hourVars("12:30");
    expect(cabecalho.style.getPropertyValue("--co-hora-h")).toBe(String(h));
    expect(cabecalho.style.getPropertyValue("--co-hora-c")).toBe(String(c));
  });

  it("sem hour, a árvore é a de antes: nem atributo, nem estilo", () => {
    const { container } = render(<ScreenHeader title="Almoço" />);
    const cabecalho = container.querySelector("header") as HTMLElement;
    expect(cabecalho.hasAttribute("data-tint")).toBe(false);
    expect(cabecalho.hasAttribute("style")).toBe(false);
  });

  it("a hora que não existe é erro, como no resto da Coluna", () => {
    const calado = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ScreenHeader title="Almoço" hour="25:00" />)).toThrow(RangeError);
    calado.mockRestore();
  });

  it("o lavado nasce no canto e some, com respiro em volta do texto", () => {
    expect(regra('.co-screen-header[data-tint="hora"]')).toMatchObject({
      background: "linear-gradient(135deg, var(--co-hora-soft), transparent 75%)",
      padding: "var(--co-space-16)",
      "border-radius": "var(--co-radius-container)",
    });
    expect(regra('.co-screen-header[data-tint="hora"] .co-screen-header__eyebrow')).toMatchObject({
      color: "var(--co-hora-ink)",
    });
  });
});
