import { render, screen } from "@testing-library/react";
import axe from "axe-core";
import { describe, expect, it } from "vitest";
import { Notice } from "./molecules/Notice";
import { ThemeProvider } from "./theme/ThemeProvider";
import "./styles.css";

/**
 * O aviso de uma frase só (ADR-003, adendo): sem título, a frase é o conteúdo e
 * o nome da região. Com título, a árvore é a de antes.
 */

const FRASE = "Sem sinal. O que você mudar sobe quando a rede voltar.";

describe("o aviso sem título", () => {
  it("é um status com a frase por nome, sem bloco de título vazio", () => {
    const { container } = render(<Notice>{FRASE}</Notice>);
    expect(screen.getByRole("status", { name: FRASE })).toHaveTextContent(FRASE);
    expect(container.querySelector(".co-notice__body")?.children).toHaveLength(1);
  });

  it("um título vazio conta como sem título", () => {
    render(<Notice title="">{FRASE}</Notice>);
    expect(screen.getByRole("status", { name: FRASE })).toBeInTheDocument();
  });

  it("dois avisos na tela têm cada um o seu nome", () => {
    render(
      <>
        <Notice>Sem sinal.</Notice>
        <Notice tone="status">Guardado.</Notice>
      </>,
    );
    expect(screen.getByRole("status", { name: "Sem sinal." })).toBeInTheDocument();
    expect(screen.getByRole("status", { name: "Guardado." })).toBeInTheDocument();
  });

  it("com título, nada muda: o título e a frase, sem aria-labelledby", () => {
    const { container } = render(<Notice title="Platô">A meta foi ajustada.</Notice>);
    expect(screen.getByRole("status")).not.toHaveAttribute("aria-labelledby");
    expect(container.querySelector(".co-notice__body")?.children).toHaveLength(2);
    expect(container.querySelector("[id]")).toBeNull();
  });

  it.each(["light", "dark"] as const)("no tema %s, passa no axe", async (tema) => {
    const { container } = render(
      <ThemeProvider theme={tema} attachTo="element" storageKey={null}>
        <Notice>{FRASE}</Notice>
      </ThemeProvider>,
    );
    const resultado = await axe.run(container, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
      rules: { "color-contrast": { enabled: false } },
    });
    expect(resultado.violations.map((v) => v.id)).toEqual([]);
  });
});
