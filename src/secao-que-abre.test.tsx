import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { createRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Disclosure } from "./molecules/Disclosure";
import { ThemeProvider } from "./theme/ThemeProvider";
import "./styles.css";
import { bloco } from "./test/folha";

/**
 * A `Disclosure` como seção de uma tela (slipalison/basalto#214, Privacidade;
 * ADR-027, adendo): o título é um cabeçalho aberta e fechada, o app leva o foco
 * a ele, o corpo sai na letra de texto, e o app a mantém aberta sem depender do
 * ponteiro. O padrão, a dobra, não muda.
 */

const titulo = () => screen.getByRole("heading", { level: 2, name: "Onde os dados ficam" });

describe("a seção que se abre no lugar", () => {
  it("o título é um cabeçalho fechada e aberta, com o botão dentro", async () => {
    const usuario = userEvent.setup();
    const aoAbrir = vi.fn();
    render(
      <Disclosure summary="Onde os dados ficam" titleAs="h2" onToggle={aoAbrir}>
        No servidor.
      </Disclosure>,
    );
    const botao = screen.getByRole("button", { name: "Onde os dados ficam" });
    expect(titulo()).toContainElement(botao);
    expect(botao).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("No servidor.")).not.toBeVisible();

    await usuario.click(botao);
    expect(botao).toHaveAttribute("aria-expanded", "true");
    expect(titulo()).toBeInTheDocument();
    expect(screen.getByText("No servidor.")).toBeVisible();
    expect(aoAbrir).toHaveBeenLastCalledWith(true);
    expect(document.getElementById(botao.getAttribute("aria-controls") ?? "")).toContainElement(
      screen.getByText("No servidor."),
    );

    await usuario.click(botao);
    expect(aoAbrir).toHaveBeenLastCalledWith(false);
    expect(screen.getByText("No servidor.")).not.toBeVisible();
  });

  it("abre e fecha pelo teclado, com uma parada do Tab", async () => {
    const usuario = userEvent.setup();
    render(
      <>
        <Disclosure summary="Onde os dados ficam" titleAs="h2">
          No servidor.
        </Disclosure>
        <button type="button">Depois</button>
      </>,
    );
    await usuario.tab();
    const botao = screen.getByRole("button", { name: "Onde os dados ficam" });
    expect(botao).toHaveFocus();
    await usuario.keyboard("{Enter}");
    expect(botao).toHaveAttribute("aria-expanded", "true");
    await usuario.keyboard(" ");
    expect(botao).toHaveAttribute("aria-expanded", "false");
    await usuario.tab();
    expect(screen.getByRole("button", { name: "Depois" })).toHaveFocus();
  });

  it("o nível do cabeçalho é o pedido", () => {
    render(
      <Disclosure summary="Operadores" titleAs="h3">
        Três.
      </Disclosure>,
    );
    expect(screen.getByRole("heading", { level: 3, name: "Operadores" })).toBeInTheDocument();
  });

  it("o app leva o foco ao título pelo ref, sem pô-lo na ordem do Tab", () => {
    const ref = createRef<HTMLHeadingElement>();
    render(
      <Disclosure summary="Onde os dados ficam" titleAs="h2" titleRef={ref} defaultOpen>
        No servidor.
      </Disclosure>,
    );
    expect(ref.current).toBe(titulo());
    ref.current?.focus();
    expect(titulo()).toHaveFocus();
    expect(titulo()).toHaveAttribute("tabindex", "-1");
  });

  it("uma troca de defaultOpen depois de montada reaplica, como no details", () => {
    const secao = (aberta: boolean) => (
      <Disclosure summary="Onde os dados ficam" titleAs="h2" defaultOpen={aberta}>
        No servidor.
      </Disclosure>
    );
    const { rerender } = render(secao(false));
    rerender(secao(true));
    expect(screen.getByRole("button")).toHaveAttribute("aria-expanded", "true");
    // A pessoa fecha, e a mesma prop não reabre.
    fireEvent.click(screen.getByRole("button"));
    rerender(secao(true));
    expect(screen.getByRole("button")).toHaveAttribute("aria-expanded", "false");
  });

  it("o corpo sai na letra de texto, e não na nota apagada", () => {
    const { container } = render(
      <Disclosure summary="Onde os dados ficam" titleAs="h2" defaultOpen>
        No servidor.
      </Disclosure>,
    );
    const corpo = container.querySelector(".co-disclosure__body > .co-text");
    expect(corpo).toHaveAttribute("data-variant", "body");
    expect(corpo).toHaveAttribute("data-tone", "default");
  });

  it("o botão é o alvo mínimo e herda a fonte", () => {
    const declarado = (p: string) => bloco(".co-disclosure__toggle").filter(([n]) => n === p).at(-1)?.[1];
    expect(declarado("min-height")).toBe("var(--co-target-min)");
    expect(declarado("font")).toBe("inherit");
  });

  it.each(["light", "dark"] as const)("no tema %s, fechada, aberta e sempre aberta passam no axe", async (tema) => {
    const { container } = render(
      <ThemeProvider theme={tema} attachTo="element" storageKey={null}>
        <h1>Privacidade</h1>
        <Disclosure summary="O que guardamos" titleAs="h2">
          Seu perfil.
        </Disclosure>
        <Disclosure summary="Suas autorizações" titleAs="h2" defaultOpen>
          Retire quando quiser.
        </Disclosure>
        <Disclosure summary="Onde os dados ficam" titleAs="h2" alwaysOpen>
          No servidor.
        </Disclosure>
      </ThemeProvider>,
    );
    const resultado = await axe.run(container, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] },
      rules: { "color-contrast": { enabled: false }, region: { enabled: false } },
    });
    expect(resultado.violations.map((v) => v.id)).toEqual([]);
  });
});

describe("a linha de apoio debaixo do título", () => {
  const APOIO = "5 tipos de dado, cada um com a sua finalidade";
  const secao = (props: Readonly<{ defaultOpen?: boolean; alwaysOpen?: boolean }> = {}) => (
    <Disclosure summary="Onde os dados ficam" titleAs="h2" description={APOIO} {...props}>
      No servidor.
    </Disclosure>
  );

  it("fechada, ela está à vista e descreve o botão, fora do botão e do cabeçalho", () => {
    render(secao());
    const botao = screen.getByRole("button", { name: "Onde os dados ficam" });
    expect(screen.getByText(APOIO)).toBeVisible();
    expect(botao).toHaveAccessibleDescription(APOIO);
    expect(botao).not.toContainElement(screen.getByText(APOIO));
    expect(titulo()).not.toContainElement(screen.getByText(APOIO));
  });

  it("aberta, ela sai, e o botão fica sem descrição; fechada de novo, volta", async () => {
    const usuario = userEvent.setup();
    render(secao());
    const botao = screen.getByRole("button", { name: "Onde os dados ficam" });
    await usuario.click(botao);
    expect(botao).toHaveAttribute("aria-expanded", "true");
    expect(screen.queryByText(APOIO)).toBeNull();
    expect(botao).not.toHaveAttribute("aria-describedby");
    await usuario.click(botao);
    expect(botao).toHaveAccessibleDescription(APOIO);
  });

  it("sempre aberta, não há seção fechada para resumir", () => {
    render(secao({ alwaysOpen: true }));
    expect(screen.queryByText(APOIO)).toBeNull();
  });

  it("o toque nela abre: a área do botão cobre o título e o apoio", () => {
    const declarado = (seletor: string, p: string) => bloco(seletor).filter(([n]) => n === p).at(-1)?.[1];
    expect(declarado(".co-disclosure__head", "position")).toBe("relative");
    const area = ".co-disclosure__head .co-disclosure__toggle::after";
    expect(declarado(area, "position")).toBe("absolute");
    expect(declarado(area, "inset")).toBe("0");
  });

  it("sem ela, o botão não muda", () => {
    render(
      <Disclosure summary="Onde os dados ficam" titleAs="h2">
        No servidor.
      </Disclosure>,
    );
    const botao = screen.getByRole("button", { name: "Onde os dados ficam" });
    expect(botao).not.toHaveAttribute("aria-labelledby");
    expect(botao).not.toHaveAttribute("aria-describedby");
  });

  it("quebra onde precisar, sem cortar", () => {
    const declarado = (p: string) => bloco(".co-disclosure__description").filter(([n]) => n === p).at(-1)?.[1];
    expect(declarado("overflow-wrap")).toBe("anywhere");
    expect(declarado("white-space")).toBeUndefined();
    expect(declarado("overflow")).toBeUndefined();
  });

  it("passa no axe", async () => {
    const { container } = render(<main>{secao()}</main>);
    const resultado = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(resultado.violations.map((v) => v.id)).toEqual([]);
  });
});

describe("a seção sempre aberta", () => {
  it("é o título e o corpo, sem botão, sem perguntar pelo ponteiro", () => {
    const consulta = vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
    vi.stubGlobal("matchMedia", consulta);
    render(
      <Disclosure summary="Onde os dados ficam" alwaysOpen>
        No servidor.
      </Disclosure>,
    );
    expect(titulo()).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText("No servidor.")).toBeVisible();
    expect(consulta).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("trocar o valor não remonta o corpo", async () => {
    const usuario = userEvent.setup();
    function Tela() {
      const [largo, definir] = useState(false);
      return (
        <>
          <button type="button" onClick={() => definir(!largo)}>
            Trocar a largura
          </button>
          <Disclosure summary="Onde os dados ficam" alwaysOpen={largo} defaultOpen>
            <input aria-label="Anotação" />
          </Disclosure>
        </>
      );
    }
    render(<Tela />);
    const campo = screen.getByRole("textbox", { name: "Anotação" });
    await usuario.type(campo, "abc");
    await usuario.click(screen.getByRole("button", { name: "Trocar a largura" }));
    expect(screen.getByRole("textbox", { name: "Anotação" })).toBe(campo);
    expect(campo).toHaveValue("abc");
    expect(screen.queryByRole("button", { name: "Onde os dados ficam" })).toBeNull();
    await usuario.click(screen.getByRole("button", { name: "Trocar a largura" }));
    expect(screen.getByRole("button", { name: "Onde os dados ficam" })).toHaveAttribute("aria-expanded", "true");
  });
});

describe("o padrão não muda", () => {
  it("sem as props novas, é o details com o convite e a nota apagada", () => {
    const { container } = render(<Disclosure>Para calcular.</Disclosure>);
    expect(container.querySelector("details > summary")).toHaveTextContent("por quê?");
    expect(screen.queryByRole("heading")).toBeNull();
    const corpo = container.querySelector(".co-disclosure__body > .co-text");
    expect(corpo).toHaveAttribute("data-variant", "footnote");
    expect(corpo).toHaveAttribute("data-tone", "muted");
  });
});
