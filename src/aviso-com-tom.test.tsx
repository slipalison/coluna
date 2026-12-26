import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { describe, expect, it, vi } from "vitest";
import { Button } from "./atoms/Button";
import { Notice } from "./molecules/Notice";
import { bloco } from "./test/folha";
import { ThemeProvider } from "./theme/ThemeProvider";
import "./styles.css";

/**
 * O aviso de atenção e o de falha (ADR-031; cartões slipalison/basalto#207, #211
 * e #242): até a 2.8.1 "não deu para guardar" saía em verde, com o "i" de
 * informação. O tom se diz em três sinais: o desenho do ícone, a palavra e a cor.
 */

const regra = (seletor: string) => Object.fromEntries(bloco(seletor));
const desenho = (container: HTMLElement) => container.querySelector(".co-notice__icon path")?.getAttribute("d");

describe("o tom do aviso", () => {
  it("cada tom tem o próprio ícone: a cor não é o que separa atenção de falha", () => {
    const icones = (["accent", "status", "attention", "error"] as const).map((tone) =>
      desenho(render(<Notice tone={tone}>Texto</Notice>).container),
    );
    const [info, status, atencao, falha] = icones;
    expect(status).toBe(info);
    expect(new Set([info, atencao, falha]).size).toBe(3);
  });

  it.each([
    ["attention", "Atenção: Sem sinal"],
    ["error", "Falha: Sem sinal"],
  ] as const)("no tom %s, o leitor de tela ouve a palavra antes do título", (tone, lido) => {
    render(
      <Notice tone={tone} title="Sem sinal">
        Tente de novo.
      </Notice>,
    );
    expect(screen.getByRole("status")).toHaveTextContent(`${lido}Tente de novo.`);
  });

  it("sem título, a palavra entra no nome da região, junto da frase", () => {
    render(<Notice tone="error">Não deu para guardar.</Notice>);
    expect(screen.getByRole("status", { name: "Falha: Não deu para guardar." })).toBeInTheDocument();
  });

  it("a palavra é de quem usa: `toneLabel` a troca, e vazio a tira", () => {
    const { rerender } = render(<Notice tone="error" toneLabel="Não guardado">Tente de novo.</Notice>);
    expect(screen.getByRole("status")).toHaveTextContent("Não guardado: Tente de novo.");
    rerender(<Notice tone="error" toneLabel="">Tente de novo.</Notice>);
    expect(screen.getByRole("status").textContent).toBe("Tente de novo.");
  });

  it("os tons de antes não ganham palavra nenhuma", () => {
    render(<Notice tone="status">Guardado.</Notice>);
    expect(screen.getByRole("status").textContent).toBe("Guardado.");
  });

  it("cada tom tem o lavado e o ícone na cor do estado", () => {
    expect(regra('.co-notice[data-tone="attention"]')).toEqual({ background: "var(--co-warn-soft)" });
    expect(regra('.co-notice[data-tone="attention"] .co-notice__icon')).toEqual({ color: "var(--co-warn)" });
    expect(regra('.co-notice[data-tone="error"]')).toEqual({ background: "var(--co-bad-soft)" });
    expect(regra('.co-notice[data-tone="error"] .co-notice__icon')).toEqual({ color: "var(--co-bad)" });
  });
});

describe("o tamanho do aviso", () => {
  const variantes = (container: HTMLElement) =>
    [...container.querySelectorAll(".co-notice__body > .co-text")].map((t) => t.getAttribute("data-variant"));

  it("sem `size`, é a nota de 14px de antes", () => {
    expect(variantes(render(<Notice title="Título">Texto</Notice>).container)).toEqual(["callout", "footnote"]);
  });

  it('com `size="body"`, o aviso que é o conteúdo da tela tem a letra de corpo', () => {
    expect(variantes(render(<Notice size="body" title="Título">Texto</Notice>).container)).toEqual(["headline", "body"]);
  });

  it("a linha não passa de 80 caracteres, e o corpo encolhe em vez de vazar", () => {
    expect(regra(".co-notice__body")).toMatchObject({ "min-width": "0" });
    // O limite é do TEXTO, na letra dele. No contêiner, `ch` é o da letra herdada,
    // e a nota de 14px passava de 80 (medido no navegador, ADR-031).
    expect(regra(".co-notice__body > .co-text")).toEqual({ "max-width": "52ch" });
    expect(regra(".co-notice__body")).not.toHaveProperty("max-width");
  });
});

describe("a ação do aviso", () => {
  const comAcao = (aoTocar = vi.fn()) => (
    <Notice tone="error" title="Não deu para guardar" action={<Button onClick={aoTocar}>Tentar de novo</Button>}>
      A rede caiu.
    </Notice>
  );

  it("fica fora da região viva: o leitor de tela lê a falha, e não o botão junto", () => {
    render(comAcao());
    const regiao = screen.getByRole("status");
    expect(regiao).toHaveTextContent("Falha: Não deu para guardarA rede caiu.");
    expect(within(regiao).queryByRole("button")).toBeNull();
    expect(screen.getByRole("button", { name: "Tentar de novo" }).closest(".co-notice")).not.toBeNull();
  });

  it("vem depois do texto, no documento e no Tab, e o teclado a usa", async () => {
    const aoTocar = vi.fn();
    render(comAcao(aoTocar));
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    expect(aoTocar).toHaveBeenCalledTimes(1);
  });

  it("sem ação, a raiz continua sendo a região, como antes", () => {
    const { container } = render(<Notice title="Platô">A meta foi ajustada.</Notice>);
    expect(container.firstElementChild).toHaveAttribute("role", "status");
    expect(container.querySelector(".co-notice__action")).toBeNull();
  });

  it.each(["light", "dark"] as const)("no tema %s, passa no axe", async (tema) => {
    const { container } = render(
      <ThemeProvider theme={tema} attachTo="element" storageKey={null}>
        {comAcao()}
        <Notice tone="attention" size="body">Sem sinal.</Notice>
      </ThemeProvider>,
    );
    const resultado = await axe.run(container, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
      rules: { "color-contrast": { enabled: false } },
    });
    expect(resultado.violations.map((v) => v.id)).toEqual([]);
  });
});
