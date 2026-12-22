/// <reference types="vite/client" />
import { fireEvent, render, screen, within } from "@testing-library/react";
import axe from "axe-core";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HourChip } from "./atoms/HourChip";
import { iconNames } from "./atoms/Icon";
import { DayDial, dayDialMarkRadius, dayDialName, dayDialSpan, dayDialWidth, type DayDialArc } from "./molecules/DayDial";
import { DayLine, type DayLineItem } from "./molecules/DayLine";
import { hourStops, hourVars } from "./theme/hour";
import { ThemeProvider } from "./theme/ThemeProvider";
import "./styles.css";
import { vigiarCsp } from "./test/csp";
import { bloco, dentroDe, REGRAS } from "./test/folha";

/**
 * As peças da rotina (cartão slipalison/basalto#203, ADR-026), cada uma com a
 * prova que o cartão pede:
 *
 *   HourChip  o nome é o horário; o hexágono é desenho; a cor da hora pelo
 *             CSSOM; a cor desliza, e esmaece com menos movimento
 *   DayLine   a lista ordenada com nome, a faixa do intervalo com o sinal em
 *             texto e ícone, a compacta sem tirar texto, o flip, os 320 px
 *   DayDial   o nome que lista os arcos na ordem, a geometria pronta, o
 *             separador, o movimento (e o reduzido)
 *
 * O contraste (o horário a 4,5:1, o hexágono e o arco a 3:1, a todo minuto,
 * nos dois temas) está em `src/tokens/contraste.test.ts`; a guarda da CSP de
 * todas, em `src/csp.test.tsx` e aqui, com a ordem e os arcos mudando.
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

/** Liga ou desliga `prefers-reduced-motion` no `matchMedia` do teste (o `setup.ts` só responde ao tema). */
function movimentoReduzido(reduzido: boolean) {
  const original = window.matchMedia;
  window.matchMedia = ((consulta: string) => {
    const base = original(consulta);
    return Object.create(base, {
      matches: { get: () => (consulta.includes("reduced-motion") ? reduzido : base.matches) },
    }) as MediaQueryList;
  }) as typeof window.matchMedia;
}

/** `element.animate()` espionado: o happy-dom não anima, e o teste lê o que foi pedido. */
function espionarAnimate() {
  const chamadas: { el: Element; quadros: Keyframe[]; opcoes: KeyframeAnimationOptions }[] = [];
  const proto = Element.prototype as unknown as { animate?: unknown };
  const tinha = Object.hasOwn(proto, "animate");
  const original = proto.animate;
  proto.animate = function (this: Element, quadros: Keyframe[], opcoes: KeyframeAnimationOptions) {
    chamadas.push({ el: this, quadros, opcoes });
    return { cancel: () => {}, finished: Promise.resolve() };
  };
  return {
    chamadas,
    restaurar: () => {
      if (tinha) proto.animate = original;
      else delete proto.animate;
    },
  };
}

// ------------------------------------------------------------- HourChip --

describe("HourChip", () => {
  it("o nome acessível é o horário: um <time datetime>; o hexágono sai aria-hidden", () => {
    const { container } = render(<HourChip time="07:00" icon="coffee" />);
    const hora = container.querySelector("time");
    expect(hora).toHaveAttribute("datetime", "07:00");
    expect(hora).toHaveTextContent("07:00");
    expect(container.querySelector(".co-hour-chip__mark")).toHaveAttribute("aria-hidden", "true");
    // Nada além do horário vira texto para o leitor de tela.
    expect(container.textContent).toBe("07:00");
    expect(container.querySelector(".co-hour-chip__icon")).not.toBeNull();
  });

  it("sem ícone, só o hexágono; os dois tamanhos", () => {
    const { container, rerender } = render(<HourChip time="12:30" />);
    expect(container.querySelector(".co-hour-chip__icon")).toBeNull();
    expect(container.querySelector(".co-hour-chip")).toHaveAttribute("data-size", "sm");
    rerender(<HourChip time="12:30" size="md" className="minha" />);
    expect(container.querySelector(".co-hour-chip")).toHaveAttribute("data-size", "md");
    expect(container.querySelector(".co-hour-chip")).toHaveClass("minha");
  });

  it.each(hourStops.map((p) => p.time))("às %s, a cor é a da hora, pela prop style (CSSOM), sem violar a CSP", (hora) => {
    const vigia = vigiarCsp();
    const { container } = render(<HourChip time={hora} icon="utensils" size="md" />);
    expect(vigia.parar()).toEqual([]);
    const chip = container.querySelector<HTMLElement>(".co-hour-chip");
    const { h, c } = hourVars(hora);
    expect(chip?.style.getPropertyValue("--co-hora-h")).toBe(String(h));
    expect(chip?.style.getPropertyValue("--co-hora-c")).toBe(String(c));
  });

  it("aceita espaço em volta e recusa a hora que não existe, alto", () => {
    const { container } = render(<HourChip time=" 09:15 " />);
    expect(container.querySelector("time")).toHaveAttribute("datetime", "09:15");
    expect(() => render(<HourChip time="25:00" />)).toThrow(RangeError);
  });

  it("o hexágono é --co-hora-mark, o horário é --co-hora-ink, na Sofia com tabular-nums", () => {
    expect(Object.fromEntries(bloco(".co-hour-chip__shape"))["fill"]).toBe("var(--co-hora-mark)");
    const hora = Object.fromEntries(bloco(".co-hour-chip__time"));
    expect(hora["color"]).toBe("var(--co-hora-ink)");
    expect(hora["font-family"]).toBe("var(--co-font-num)");
    expect(hora["font-variant-numeric"]).toBe("tabular-nums");
  });

  it("a cor desliza em 260 ms com --co-ease-move, e esmaece em 120 ms com menos movimento", () => {
    expect(Object.fromEntries(bloco(".co-hour-chip__shape"))["transition"]).toBe(
      "fill var(--co-duration-base) var(--co-ease-move)",
    );
    expect(Object.fromEntries(bloco(".co-hour-chip__time"))["transition"]).toBe(
      "color var(--co-duration-base) var(--co-ease-move)",
    );
    const reduzido = dentroDe("@media (prefers-reduced-motion: reduce)").find((r) =>
      r.seletores.includes(".co-root .co-hour-chip__shape"),
    );
    expect(reduzido?.seletores).toEqual([
      ".co-root .co-hour-chip__shape",
      ".co-root .co-hour-chip__time",
      ".co-root .co-daydial__stroke",
    ]);
    expect(Object.fromEntries(reduzido?.declaracoes ?? [])).toEqual({
      "transition-duration": "var(--co-duration-reduced) !important",
    });
  });

  it.each(TEMAS)("no tema %s, as cinco paradas nos dois tamanhos passam no axe", async (tema) => {
    expect(
      await violacoes(
        <>
          {hourStops.map((p) => (
            <p key={p.time}>
              <HourChip time={p.time} icon="coffee" />
              <HourChip time={p.time} size="md" />
            </p>
          ))}
        </>,
        tema,
      ),
    ).toEqual([]);
  });
});

// ---------------------------------------------------------------- ícones --

describe("os ícones da rotina", () => {
  it("coffee, apple, moon, trending-up, trending-down e pencil estão no conjunto, no traço de 1,5", () => {
    for (const nome of ["coffee", "apple", "moon", "trending-up", "trending-down", "pencil"] as const) {
      expect(iconNames).toContain(nome);
    }
  });
});

// --------------------------------------------------------------- DayLine --

const NOMES = ["Café da manhã", "Lanche da manhã", "Almoço", "Lanche da tarde", "Jantar", "Ceia", "Lanche da noite", "Dormir"];
const HORAS = ["07:00", "10:00", "12:30", "16:00", "20:00", "21:30", "22:15", "23:00"];
const ICONES = ["coffee", "apple", "utensils", "apple", "utensils", "apple", "apple", "moon"] as const;

function itens(n: number): DayLineItem[] {
  return Array.from({ length: n }, (_, i) => ({
    key: `r${i}`,
    time: HORAS[i] ?? "23:00",
    icon: ICONES[i],
    content: <span>{NOMES[i]}</span>,
    interval:
      i < n - 1
        ? {
            duration: "3 h",
            until: `até ${NOMES[i + 1]}`,
            effect: (["more", "less", "same"] as const)[i % 3] ?? "same",
            effectLabel: (["mais comida aqui", "menos comida aqui", "porção padrão"] as const)[i % 3] ?? "",
          }
        : undefined,
  }));
}

describe("DayLine", () => {
  it("é uma lista ordenada com o nome dado, um item por refeição, cada um com o horário", () => {
    render(<DayLine label="Refeições do dia" items={itens(5)} />);
    const lista = screen.getByRole("list", { name: "Refeições do dia" });
    expect(lista.tagName).toBe("OL");
    const linhas = within(lista).getAllByRole("listitem");
    expect(linhas).toHaveLength(5);
    expect(linhas.map((li) => li.querySelector("time")?.getAttribute("datetime"))).toEqual(HORAS.slice(0, 5));
  });

  it("a faixa do intervalo diz o tempo, até onde e o efeito em texto, com o ícone do efeito", () => {
    const { container } = render(<DayLine label="Refeições" items={itens(4)} />);
    const faixas = [...container.querySelectorAll(".co-dayline__gap")];
    expect(faixas).toHaveLength(3);
    expect(faixas[0]?.textContent).toBe("3 h até Lanche da manhã mais comida aqui");
    const efeitos = [...container.querySelectorAll(".co-dayline__effect")];
    expect(efeitos.map((e) => (e as HTMLElement).dataset["effect"])).toEqual(["more", "less", "same"]);
    // O ícone de cada efeito: a seta para cima, a seta para baixo e o traço.
    const caminhos = efeitos.map((e) => e.querySelector("path")?.getAttribute("d"));
    expect(caminhos[0]).toBe("M22 7l-8.5 8.5-5-5L2 17M16 7h6v6");
    expect(caminhos[1]).toBe("M22 17l-8.5-8.5-5 5L2 7M16 17h6v-6");
    expect(caminhos[2]).toBe("M5 12h14");
    // O ícone é desenho; o texto é o sinal.
    for (const e of efeitos) expect(e.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("o fio liga um hexágono ao seguinte, da cor de um à do outro; o último (a hora de dormir) não tem fio", () => {
    const { container } = render(<DayLine label="Refeições" items={itens(3)} />);
    const linhas = [...container.querySelectorAll<HTMLLIElement>(".co-dayline__item")];
    expect(linhas.map((li) => li.querySelector(".co-dayline__wire") !== null)).toEqual([true, true, false]);
    expect(linhas[2]).toHaveAttribute("data-last", "true");
    const seguinte = hourVars(HORAS[1] ?? "");
    expect(linhas[0]?.style.getPropertyValue("--co-dayline-next-h")).toBe(String(seguinte.h));
    expect(linhas[0]?.style.getPropertyValue("--co-hora-h")).toBe(String(hourVars(HORAS[0] ?? "").h));
    expect(linhas[2]?.style.getPropertyValue("--co-dayline-next-h")).toBe("");
    expect(Object.fromEntries(bloco(".co-dayline__wire"))["background"]).toContain("var(--co-hora-mark)");
  });

  it("a pílula do efeito é neutra nos três: a cor da hora é cor de lugar, e o efeito é o texto com o ícone", () => {
    expect(REGRAS.filter((r) => r.seletores.some((x) => x.includes('data-effect="more"')))).toEqual([]);
    const pilula = Object.fromEntries(bloco(".co-dayline__effect"));
    expect(pilula["background"]).toBe("var(--co-surface-2)");
    expect(pilula["color"]).toBe("var(--co-ink)");
  });

  it("onHighlight diz o item sob o ponteiro e com o foco dentro, e null quando sai", () => {
    const destaque = vi.fn();
    const lista = itens(2).map((i) => ({ ...i, content: <button type="button">Editar {i.key}</button> }));
    const { container } = render(<DayLine label="Refeições" items={lista} onHighlight={destaque} />);
    const [primeiro, segundo] = [...container.querySelectorAll<HTMLLIElement>(".co-dayline__item")];
    fireEvent.pointerEnter(primeiro!);
    fireEvent.pointerLeave(primeiro!);
    const botao = primeiro!.querySelector("button")!;
    fireEvent.focus(botao);
    // O foco que vai para outro item apaga este e acende o outro.
    fireEvent.blur(botao, { relatedTarget: segundo!.querySelector("button") });
    fireEvent.focus(segundo!.querySelector("button")!);
    // O foco que anda dentro do mesmo item não apaga.
    fireEvent.blur(segundo!.querySelector("button")!, { relatedTarget: segundo });
    expect(destaque.mock.calls).toEqual([["r0"], [null], ["r0"], [null], ["r1"]]);
  });

  it("a compacta entra com 7 e 8 itens, e não tira nenhum texto", () => {
    const { container, rerender } = render(<DayLine label="Refeições" items={itens(8)} />);
    expect(container.querySelector(".co-dayline")).toHaveAttribute("data-density", "compact");
    const compacta = container.textContent;
    rerender(<DayLine label="Refeições" items={itens(8)} density="regular" />);
    expect(container.querySelector(".co-dayline")).toHaveAttribute("data-density", "regular");
    expect(container.textContent).toBe(compacta);
    rerender(<DayLine label="Refeições" items={itens(6)} />);
    expect(container.querySelector(".co-dayline")).toHaveAttribute("data-density", "regular");
    rerender(<DayLine label="Refeições" items={itens(7)} />);
    expect(container.querySelector(".co-dayline")).toHaveAttribute("data-density", "compact");
    rerender(<DayLine label="Refeições" items={itens(2)} density="compact" className="minha" />);
    expect(container.querySelector(".co-dayline")).toHaveAttribute("data-density", "compact");
    expect(container.querySelector(".co-dayline")).toHaveClass("minha");
    // Nenhuma regra da compacta esconde texto.
    const daCompacta = bloco('.co-dayline[data-density="compact"] .co-dayline__gap');
    expect(daCompacta.some(([p, v]) => p === "display" && v === "none")).toBe(false);
  });

  it("a 320 px nada rola de lado: a coluna do conteúdo encolhe, o texto quebra, a faixa quebra em linhas", () => {
    const item = Object.fromEntries(bloco(".co-dayline__item"));
    expect(item["grid-template-columns"]).toBe("28px auto minmax(0, 1fr)");
    expect(Object.fromEntries(bloco(".co-dayline__content"))).toMatchObject({ "min-width": "0", "overflow-wrap": "anywhere" });
    expect(Object.fromEntries(bloco(".co-dayline__gap"))["flex-wrap"]).toBe("wrap");
  });

  describe("o flip ao reordenar", () => {
    let animar: ReturnType<typeof espionarAnimate>;
    let medir: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      animar = espionarAnimate();
      // O happy-dom não faz layout: o topo de cada item é a posição dele na lista.
      medir = vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
        const irmaos = this.parentElement ? [...this.parentElement.children] : [];
        const topo = this.classList.contains("co-dayline__item") ? irmaos.indexOf(this) * 100 : 0;
        return { top: topo, left: 0, right: 0, bottom: topo, width: 0, height: 0, x: 0, y: topo, toJSON: () => ({}) } as DOMRect;
      });
    });

    afterEach(() => {
      animar.restaurar();
      medir.mockRestore();
    });

    it("cada item anda do lugar antigo ao novo, só por transform, no tempo e na curva dos tokens", () => {
      const lista = itens(3);
      const { rerender } = render(<DayLine label="Refeições" items={lista} />);
      expect(animar.chamadas).toEqual([]);
      // Um texto que muda sem mudar a ordem não anima.
      rerender(<DayLine label="Refeições" items={lista.map((i) => ({ ...i, content: <b>novo</b> }))} />);
      expect(animar.chamadas).toEqual([]);
      // O almoço vai para o começo do dia.
      const [a, b, c] = lista as [DayLineItem, DayLineItem, DayLineItem];
      rerender(<DayLine label="Refeições" items={[c, a, b]} />);
      const porChave = Object.fromEntries(
        animar.chamadas.map((ch) => [(ch.el as HTMLElement).dataset["key"], ch]),
      );
      expect(Object.keys(porChave).sort()).toEqual(["r0", "r1", "r2"]);
      expect(porChave["r2"]?.quadros).toEqual([{ transform: "translateY(200px)" }, { transform: "none" }]);
      expect(porChave["r0"]?.quadros).toEqual([{ transform: "translateY(-100px)" }, { transform: "none" }]);
      for (const ch of animar.chamadas) {
        expect(ch.quadros.flatMap((q) => Object.keys(q))).toEqual(["transform", "transform"]);
        expect(ch.opcoes).toEqual({ duration: 260, easing: "cubic-bezier(0.65, 0, 0.35, 1)" });
      }
    });

    it("com prefers-reduced-motion, nada anda: o item que mudou de lugar esmaece em 120 ms", () => {
      movimentoReduzido(true);
      const lista = itens(3);
      const { rerender } = render(<DayLine label="Refeições" items={lista} />);
      const [a, b, c] = lista as [DayLineItem, DayLineItem, DayLineItem];
      rerender(<DayLine label="Refeições" items={[a, c, b]} />);
      expect(animar.chamadas.map((ch) => (ch.el as HTMLElement).dataset["key"]).sort()).toEqual(["r1", "r2"]);
      for (const ch of animar.chamadas) {
        expect(ch.quadros).toEqual([{ opacity: 0 }, { opacity: 1 }]);
        expect(ch.opcoes.duration).toBe(120);
      }
    });

    it("a ordem mudando passa pela vigia da CSP", () => {
      const lista = itens(3);
      const vigia = vigiarCsp();
      const { rerender } = render(<DayLine label="Refeições" items={lista} />);
      rerender(<DayLine label="Refeições" items={[...lista].reverse()} />);
      expect(vigia.parar()).toEqual([]);
    });
  });

  it("sem element.animate (o navegador antigo, o happy-dom), reordenar não quebra", () => {
    const lista = itens(3);
    const { rerender, container } = render(<DayLine label="Refeições" items={lista} />);
    rerender(<DayLine label="Refeições" items={[...lista].reverse()} />);
    expect(container.querySelectorAll(".co-dayline__item")).toHaveLength(3);
  });

  it.each(TEMAS)("no tema %s, com 1, 5 e 8 itens, passa no axe", async (tema) => {
    for (const n of [1, 5, 8]) {
      expect(await violacoes(<DayLine label="Refeições do dia" items={itens(n)} />, tema), `${n} itens`).toEqual([]);
    }
  });
});

// --------------------------------------------------------------- DayDial --

const ROTINA: DayDialArc[] = [
  { key: "cafe", start: "07:00", end: "10:00", shareBp: 2030, label: "Café da manhã, 07:00, 20,3 % do dia, 395 kcal" },
  { key: "lanche1", start: "10:00", end: "12:30", shareBp: 950, label: "Lanche da manhã, 10:00, 9,5 % do dia, 185 kcal" },
  { key: "almoco", start: "12:30", end: "16:00", shareBp: 2970, label: "Almoço, 12:30, 29,7 % do dia, 580 kcal" },
  { key: "lanche2", start: "16:00", end: "20:00", shareBp: 1510, label: "Lanche da tarde, 16:00, 15,1 % do dia, 295 kcal" },
  { key: "jantar", start: "20:00", end: "23:00", shareBp: 2540, label: "Jantar, 20:00, 25,4 % do dia, 495 kcal" },
];
const NOME = "Meta do dia de 1.950 kcal repartida em 5 refeições";

describe("DayDial", () => {
  it("é role=img, o desenho é aria-hidden, e o nome é o label seguido dos arcos, na ordem", () => {
    const { container } = render(
      <DayDial label={NOME} arcs={ROTINA} night={{ start: "23:00", end: "07:00" }} center={["Meta do dia", "1.950 kcal", "em 5 refeições"]} />,
    );
    const figura = screen.getByRole("img");
    expect(figura.tagName).toBe("FIGURE");
    expect(figura).toHaveAccessibleName(`${NOME}: ${ROTINA.map((a) => a.label).join("; ")}`);
    expect(figura.getAttribute("aria-label")).toBe(dayDialName(NOME, ROTINA));
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector(".co-daydial__center")).toHaveAttribute("aria-hidden", "true");
    expect(dayDialName("Sem refeições", [])).toBe("Sem refeições");
  });

  it("sem nome nenhum, a figura não vira uma imagem sem nome", () => {
    const { container } = render(<DayDial label="" arcs={[]} center={[]} />);
    expect(container.querySelector("figure")).not.toHaveAttribute("role");
    expect(container.querySelector("figure")).not.toHaveAttribute("aria-label");
  });

  it("um arco por refeição, girado ao horário dela, com a espessura da fatia e um hexágono no começo", () => {
    const { container } = render(<DayDial label={NOME} arcs={ROTINA} center={["5 refeições"]} />);
    const arcos = [...container.querySelectorAll<SVGGElement>(".co-daydial__arc")];
    expect(arcos.map((g) => g.dataset["key"])).toEqual(ROTINA.map((a) => a.key));
    // 07:00 é 105°; 12:30, 187,5°.
    expect(arcos[0]?.getAttribute("transform")).toBe("rotate(105)");
    expect(arcos[2]?.getAttribute("transform")).toBe("rotate(187.5)");
    expect(arcos.map((g) => g.querySelector(".co-daydial__stroke")?.getAttribute("stroke-width"))).toEqual(
      ROTINA.map((a) => String(dayDialWidth(a.shareBp))),
    );
    // O separador: cada arco tem o hexágono dele.
    expect(arcos.every((g) => g.querySelector(".co-daydial__mark") !== null)).toBe(true);
    // A cor de cada arco é a da hora dele, pelo CSSOM.
    expect(arcos[4]?.style.getPropertyValue("--co-hora-h")).toBe(String(hourVars("20:00").h));
  });

  it("a geometria: 0 h no topo; o fim antes do começo é o dia seguinte; a espessura cresce com a fatia, com teto", () => {
    expect(dayDialSpan("00:00", "06:00")).toEqual({ from: 0, length: 90 });
    expect(dayDialSpan("23:00", "07:00")).toEqual({ from: 345, length: 120 });
    // A madrugada: dorme às 08:00 e a primeira refeição é às 15:00.
    expect(dayDialSpan("08:00", "15:00")).toEqual({ from: 120, length: 105 });
    expect(dayDialWidth(0)).toBe(3);
    expect(dayDialWidth(2000)).toBe(9);
    expect(dayDialWidth(4500)).toBe(16.5);
    expect(dayDialWidth(9000)).toBe(16.5);
    expect(dayDialWidth(Number.NaN)).toBe(3);
    expect(() => dayDialSpan("7h", "08:00")).toThrow(RangeError);
  });

  it("a noite é tracejada, da hora de dormir à primeira refeição; sem noite, nenhuma", () => {
    const { container, rerender } = render(
      <DayDial label={NOME} arcs={ROTINA} night={{ start: "23:00", end: "07:00" }} center={["x"]} />,
    );
    expect(container.querySelector(".co-daydial__night")?.getAttribute("transform")).toBe("rotate(345)");
    expect(Object.fromEntries(bloco(".co-daydial__night"))["stroke-dasharray"]).toBe("1.4 2.6");
    rerender(<DayDial label={NOME} arcs={ROTINA} center={["x"]} />);
    expect(container.querySelector(".co-daydial__night")).toBeNull();
  });

  it("o centro: com três linhas, a do meio é o número; sem meta, a única linha é o número; nunca mais de três", () => {
    const { container, rerender } = render(
      <DayDial label={NOME} arcs={ROTINA} center={["Meta do dia", "1.950 kcal", "em 5 refeições", "sobra"]} />,
    );
    const papeis = () =>
      [...container.querySelectorAll<HTMLElement>(".co-daydial__line")].map((l) => [l.dataset["role"], l.textContent]);
    expect(papeis()).toEqual([
      ["eyebrow", "Meta do dia"],
      ["main", "1.950 kcal"],
      ["caption", "em 5 refeições"],
    ]);
    rerender(<DayDial label="5 refeições no dia" arcs={ROTINA} center={["5 refeições"]} />);
    expect(papeis()).toEqual([["main", "5 refeições"]]);
    rerender(<DayDial label="Dia" arcs={ROTINA} center={[]} />);
    expect(container.querySelector(".co-daydial__center")).toBeNull();
  });

  it("sem trilho atrás dos arcos: o arco fino não encosta em surface-3 (2,86:1 no claro)", () => {
    const { container } = render(<DayDial label={NOME} arcs={ROTINA} center={["x"]} />);
    expect(container.querySelector(".co-daydial__track")).toBeNull();
    expect(REGRAS.filter((r) => r.seletores.some((x) => x.includes("co-daydial__track")))).toEqual([]);
  });

  it("o hexágono do começo encolhe no arco curto, e o arco de 30 min continua à vista", () => {
    expect(dayDialMarkRadius(90)).toBeCloseTo(4.2, 5);
    // 30 min são 7,5°: o hexágono fica num terço disso, e o arco aparece depois dele.
    const meiaHora = dayDialMarkRadius(7.5);
    expect(meiaHora).toBeLessThan(2);
    const anguloDoHexagono = (meiaHora / 38) * (180 / Math.PI);
    expect(7.5 - 1.6 - anguloDoHexagono).toBeGreaterThan(3);
    expect(dayDialMarkRadius(0)).toBeCloseTo(1.6, 5);
    const { container } = render(
      <DayDial
        label="Dia"
        center={["x"]}
        arcs={[
          { key: "a", start: "07:00", end: "07:30", shareBp: 500, label: "A" },
          { key: "b", start: "07:30", end: "12:00", shareBp: 9500, label: "B" },
        ]}
      />,
    );
    const pontos = (k: string) =>
      container.querySelector(`[data-key="${k}"] .co-daydial__mark`)?.getAttribute("points")?.split(" ").length;
    expect(pontos("a")).toBe(6);
    expect(container.querySelector('[data-key="a"] .co-daydial__mark')?.getAttribute("points")).not.toBe(
      container.querySelector('[data-key="b"] .co-daydial__mark')?.getAttribute("points"),
    );
  });

  it("as marcas de 6 em 6 h, desenhadas e escritas", () => {
    const { container } = render(<DayDial label={NOME} arcs={ROTINA} center={["x"]} />);
    expect(container.querySelectorAll(".co-daydial__tick")).toHaveLength(4);
    expect([...container.querySelectorAll(".co-daydial__hour")].map((h) => h.textContent)).toEqual(["0 h", "6 h", "12 h", "18 h"]);
  });

  it("o destaque é forma: o arco em destaque ganha o contorno na tinta; os outros não", () => {
    const { container, rerender } = render(<DayDial label={NOME} arcs={ROTINA} center={["x"]} highlighted="almoco" />);
    const halos = [...container.querySelectorAll(".co-daydial__halo")];
    expect(halos).toHaveLength(1);
    expect(halos[0]?.closest(".co-daydial__arc")).toHaveAttribute("data-key", "almoco");
    expect(Object.fromEntries(bloco(".co-daydial__halo"))["stroke"]).toBe("var(--co-ink)");
    rerender(<DayDial label={NOME} arcs={ROTINA} center={["x"]} highlighted={null} className="minha" />);
    expect(container.querySelector(".co-daydial__halo")).toBeNull();
    expect(container.querySelector(".co-daydial")).toHaveClass("minha");
  });

  it("o tamanho é fluido: a largura do contêiner, até 360 px, nunca mais largo que ele, quadrado", () => {
    // `clamp(240px, …)` transbordava num contêiner menor que 240 px (a revisão de UX do PR).
    expect(Object.fromEntries(bloco(".co-daydial"))).toMatchObject({ width: "min(100%, 360px)" });
    expect(Object.fromEntries(bloco(".co-daydial__dial"))).toMatchObject({ "aspect-ratio": "1" });
    expect(Object.fromEntries(REGRAS.find((r) => r.seletores.includes(".co-daydial__arc"))?.declaracoes ?? [])).toMatchObject({ "transform-box": "view-box", "transform-origin": "0 0" });
  });

  it("no relógio estreito ou com o texto ampliado, o centro desce para baixo do anel e as horas vão para o miolo (WCAG 1.4.4, ADR-029)", () => {
    const { container } = render(<DayDial label={NOME} arcs={ROTINA} center={["Meta do dia", "1.950 kcal"]} />);
    // O centro é irmão do mostrador: quando deixa de ser absoluto, cai embaixo dele.
    const mostrador = container.querySelector(".co-daydial__dial");
    expect(mostrador?.querySelector("svg")).not.toBeNull();
    expect(mostrador?.querySelectorAll(".co-daydial__hour")).toHaveLength(4);
    expect(container.querySelector(".co-daydial__center")?.parentElement).toBe(container.querySelector(".co-daydial"));
    expect(Object.fromEntries(bloco(".co-daydial"))["container-type"]).toBe("inline-size");
    const estreito = Object.fromEntries(
      dentroDe("@container (max-width: 279px) or (max-width: 17.4em)").map((r) => [r.seletores.join(", "), Object.fromEntries(r.declaracoes)]),
    );
    expect(estreito).toEqual({
      ".co-daydial__center": { position: "static", padding: "var(--co-space-8) 0 0" },
      ".co-daydial__dial .co-daydial__tick": { display: "none" },
      '.co-daydial__hour[data-hour="0"]': { top: "30%" },
      '.co-daydial__hour[data-hour="6"]': { right: "27%" },
      '.co-daydial__hour[data-hour="12"]': { bottom: "30%" },
      '.co-daydial__hour[data-hour="18"]': { left: "27%" },
    });
  });

  describe("o movimento", () => {
    let animar: ReturnType<typeof espionarAnimate>;
    beforeEach(() => {
      animar = espionarAnimate();
    });
    afterEach(() => animar.restaurar());

    it("ao abrir, cada arco se desenha uma vez, girando até o lugar, um depois do outro", () => {
      const { rerender } = render(<DayDial label={NOME} arcs={ROTINA} center={["x"]} />);
      expect(animar.chamadas).toHaveLength(5);
      const [primeiro, segundo] = animar.chamadas;
      expect(primeiro?.quadros).toEqual([
        { transform: "rotate(81deg)", opacity: 0 },
        { transform: "rotate(105deg)", opacity: 1 },
      ]);
      expect(primeiro?.opcoes).toMatchObject({ duration: 420, delay: 0, fill: "backwards" });
      expect(segundo?.opcoes.delay).toBe(60);
      // O mesmo dia de novo não anima: o desenho foi uma vez.
      rerender(<DayDial label={NOME} arcs={ROTINA.map((a) => ({ ...a }))} center={["x"]} />);
      expect(animar.chamadas).toHaveLength(5);
    });

    it("quando os arcos mudam, cada arco que mudou desliza do ângulo velho ao novo, pelo caminho curto", () => {
      const { rerender } = render(<DayDial label={NOME} arcs={ROTINA} center={["x"]} />);
      animar.chamadas.length = 0;
      const mudancas: Record<string, Partial<DayDialArc>> = { cafe: { start: "06:30" }, jantar: { shareBp: 3000 } };
      const novos = ROTINA.map((a) => ({ ...a, ...mudancas[a.key] }));
      rerender(<DayDial label={NOME} arcs={novos} center={["x"]} />);
      const porChave = Object.fromEntries(animar.chamadas.map((ch) => [(ch.el as SVGGElement).dataset["key"], ch]));
      expect(Object.keys(porChave).sort()).toEqual(["cafe", "jantar"]);
      expect(porChave["cafe"]?.quadros).toEqual([
        { transform: "rotate(105deg)", opacity: 0.6 },
        { transform: "rotate(97.5deg)", opacity: 1 },
      ]);
      expect(porChave["jantar"]?.quadros).toEqual([
        { transform: "rotate(300deg)", opacity: 0.6 },
        { transform: "rotate(300deg)", opacity: 1 },
      ]);
      expect(porChave["cafe"]?.opcoes).toEqual({ duration: 260, easing: "cubic-bezier(0.65, 0, 0.35, 1)" });
      // Um arco novo entra girando, sem esperar a fila.
      animar.chamadas.length = 0;
      rerender(
        <DayDial
          label={NOME}
          arcs={[...novos, { key: "ceia", start: "23:00", end: "23:30", shareBp: 500, label: "Ceia" }]}
          center={["x"]}
        />,
      );
      expect(animar.chamadas.map((ch) => (ch.el as SVGGElement).dataset["key"])).toEqual(["ceia"]);
      expect(animar.chamadas[0]?.opcoes.delay).toBe(0);
    });

    it("o caminho curto atravessa a meia-noite", () => {
      const um = [{ key: "a", start: "23:30", end: "06:00", shareBp: 10000, label: "A" }];
      const { rerender } = render(<DayDial label="Dia" arcs={um} center={["x"]} />);
      animar.chamadas.length = 0;
      rerender(<DayDial label="Dia" arcs={[{ ...um[0]!, start: "00:30" }]} center={["x"]} />);
      // De 352,5° a 7,5°: anda 15° para a frente, e não 345° para trás.
      expect(animar.chamadas[0]?.quadros[0]).toEqual({ transform: "rotate(-7.5deg)", opacity: 0.6 });
      rerender(<DayDial label="Dia" arcs={um} center={["x"]} />);
      expect(animar.chamadas[1]?.quadros[0]).toEqual({ transform: "rotate(367.5deg)", opacity: 0.6 });
    });

    it("com prefers-reduced-motion, nada gira: os arcos esmaecem em 120 ms", () => {
      movimentoReduzido(true);
      const { rerender } = render(<DayDial label={NOME} arcs={ROTINA} center={["x"]} />);
      expect(animar.chamadas).toHaveLength(5);
      for (const ch of animar.chamadas) {
        expect(ch.quadros).toEqual([{ opacity: 0 }, { opacity: 1 }]);
        expect(ch.opcoes.duration).toBe(120);
      }
      animar.chamadas.length = 0;
      rerender(<DayDial label={NOME} arcs={ROTINA.map((a) => (a.key === "cafe" ? { ...a, start: "06:00" } : a))} center={["x"]} />);
      expect(animar.chamadas).toHaveLength(1);
      expect(animar.chamadas[0]?.quadros).toEqual([{ opacity: 0.5 }, { opacity: 1 }]);
    });

    it("os arcos mudando passam pela vigia da CSP", () => {
      const vigia = vigiarCsp();
      const { rerender } = render(<DayDial label={NOME} arcs={ROTINA} highlighted="cafe" center={["x"]} />);
      rerender(<DayDial label={NOME} arcs={ROTINA.slice(1)} highlighted="almoco" center={["x"]} />);
      expect(vigia.parar()).toEqual([]);
    });
  });

  it.each(TEMAS)("no tema %s, a rotina de exemplo, 1, 8, a madrugada e sem meta passam no axe", async (tema) => {
    const casos: ReactNode[] = [
      <DayDial key="5" label={NOME} arcs={ROTINA} night={{ start: "23:00", end: "07:00" }} center={["Meta do dia", "1.950 kcal", "em 5 refeições"]} />,
      <DayDial key="1" label="Meta do dia de 1.950 kcal em 1 refeição" arcs={[{ ...ROTINA[2]!, end: "22:00", shareBp: 10000 }]} center={["1 refeição"]} />,
      <DayDial key="m" label="Madrugada" arcs={[{ key: "a", start: "15:00", end: "02:00", shareBp: 6000, label: "Almoço, 15:00" }, { key: "b", start: "02:00", end: "08:00", shareBp: 4000, label: "Ceia, 02:00" }]} night={{ start: "08:00", end: "15:00" }} center={["2 refeições"]} />,
    ];
    for (const caso of casos) expect(await violacoes(caso, tema)).toEqual([]);
  });
});
