import { fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { describe, expect, it, vi } from "vitest";
import { Switch } from "./atoms/Switch";
import { ListRow } from "./molecules/ListRow";
import { bloco } from "./test/folha";
import "./styles.css";

describe("ListRow ocupada", () => {
  it("diz que está ocupada, guarda o foco e não repete a ação", () => {
    const sair = vi.fn();
    const { container, rerender } = render(<ListRow onClick={sair}>Sair da conta</ListRow>);
    const linha = screen.getByRole("button");
    linha.focus();
    rerender(
      <ListRow onClick={sair} busy>
        Saindo…
      </ListRow>,
    );
    fireEvent.click(linha);
    expect(sair).not.toHaveBeenCalled();
    expect(linha).toHaveFocus();
    expect(linha).toHaveAttribute("aria-busy", "true");
    expect(container.querySelector(".co-activity")).toHaveAttribute("aria-hidden", "true");
  });

  it("sem `busy`, a linha é a de antes", () => {
    const { container } = render(<ListRow onClick={() => {}}>Sair</ListRow>);
    expect(screen.getByRole("button")).not.toHaveAttribute("aria-busy");
    expect(container.querySelector(".co-activity")).toBeNull();
  });

  it("a linha que não é botão também diz que está ocupada", () => {
    const { container } = render(<ListRow busy>Lendo</ListRow>);
    expect(container.firstChild).toHaveAttribute("aria-busy", "true");
  });
});

describe("Switch: a linha não se mexe ao virar", () => {
  it("o lugar do estado tem a largura do maior texto, e o texto escrito é um só", () => {
    const { container } = render(<Switch label="Menu sólido" />);
    const estado = container.querySelector(".co-switch__state");
    expect(estado).toHaveTextContent(/^Desligado$/);
    expect(estado).toHaveAttribute("data-other", "Ligado");
    fireEvent.click(screen.getByRole("switch"));
    expect(estado).toHaveTextContent(/^Ligado$/);
    expect(estado).toHaveAttribute("data-other", "Desligado");
    expect(Object.fromEntries(bloco(".co-switch__state::after"))).toMatchObject({
      content: "attr(data-other)",
      visibility: "hidden",
      height: "0",
    });
  });

  it("apertado, o controle desce inteiro: o texto reserva a palavra mais longa", () => {
    expect(Object.fromEntries(bloco(".co-switch"))["flex-wrap"]).toBe("wrap");
    const texto = Object.fromEntries(bloco(".co-switch__text"));
    expect([texto["flex"], texto["width"]]).toEqual(["999 1 auto", "min-content"]);
    const { container } = render(<Switch label="Menu sólido" />);
    const controle = container.querySelector(".co-switch__control");
    expect(controle?.querySelector(".co-switch__state")).not.toBeNull();
    expect(controle?.querySelector(".co-switch__input + .co-switch__track")).not.toBeNull();
  });

  it("a descrição soma a nota e o texto de fora, nessa ordem", async () => {
    const { container } = render(
      <>
        <Switch id="liga" label="Ajuste automático" hint="Muda a meta sozinho." describedBy="estado" />
        <p id="estado">Guardado.</p>
      </>,
    );
    expect(screen.getByRole("switch", { name: "Ajuste automático" })).toHaveAccessibleDescription(
      "Muda a meta sozinho. Guardado.",
    );
    const { violations } = await axe.run(container, { rules: { region: { enabled: false } } });
    expect(violations.map((v) => v.id)).toEqual([]);
  });

  it("só o texto de fora também descreve, e sem nenhum dos dois não há descrição", () => {
    render(
      <>
        <Switch label="Um" describedBy="fora" />
        <Switch label="Dois" />
        <p id="fora">De fora.</p>
      </>,
    );
    expect(screen.getByRole("switch", { name: "Um" })).toHaveAccessibleDescription("De fora.");
    expect(screen.getByRole("switch", { name: "Dois" })).not.toHaveAttribute("aria-describedby");
  });
});
