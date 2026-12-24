/// <reference types="vite/client" />
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ListRow } from "./molecules/ListRow";
import { bloco } from "./test/folha";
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
