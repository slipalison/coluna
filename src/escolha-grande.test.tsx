import { fireEvent, render, screen } from "@testing-library/react";
import axe from "axe-core";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ChoiceCard } from "./molecules/ChoiceCard";
import { Group } from "./molecules/Group";
import { RadioGroup } from "./molecules/RadioGroup";
import { SegmentedControl } from "./molecules/SegmentedControl";
import { bloco, REGRAS } from "./test/folha";
import "./styles.css";

const estilo = (seletor: string) => Object.fromEntries(bloco(seletor));

function Refeicoes({ layout = "tiles" }: Readonly<{ layout?: "cards" | "tiles" }>) {
  const [valor, setValor] = useState(3);
  return (
    <RadioGroup label="Refeições por dia" layout={layout} align="edge">
      {[2, 3, 4].map((n) => (
        <ChoiceCard key={n} figure={n} title="refeições" selected={n === valor} onSelect={() => setValor(n)} />
      ))}
    </RadioGroup>
  );
}

describe("ChoiceCard no RadioGroup", () => {
  it("o número e o nome se leem juntos, e o visto diz qual está marcada", () => {
    render(<Refeicoes />);
    expect(screen.getByRole("radiogroup", { name: "Refeições por dia" })).toHaveAttribute("data-layout", "tiles");
    expect(screen.getByRole("radio", { name: "3 refeições" })).toBeChecked();
    fireEvent.click(screen.getByRole("radio", { name: "4 refeições" }));
    expect(screen.getByRole("radio", { name: "4 refeições" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "3 refeições" })).not.toBeChecked();
  });

  it("um Tab para o grupo, e a seta anda e marca", () => {
    render(<Refeicoes />);
    const opcoes = screen.getAllByRole("radio");
    expect(opcoes.map((o) => o.tabIndex)).toEqual([-1, 0, -1]);
    opcoes[1]?.focus();
    fireEvent.keyDown(opcoes[1] as Element, { key: "ArrowRight" });
    expect(opcoes[2]).toHaveFocus();
    expect(opcoes[2]).toBeChecked();
  });

  it("a indisponível diz o motivo no lugar da frase, recebe o foco e não se marca", () => {
    const marcar = vi.fn();
    render(
      <RadioGroup label="Fórmula" layout="cards">
        <ChoiceCard title="Mifflin" selected onSelect={() => {}} />
        <ChoiceCard
          title="Katch"
          description="Usa a massa magra"
          unavailable="Falta o percentual de gordura."
          selected={false}
          onSelect={marcar}
        />
      </RadioGroup>,
    );
    const opcao = screen.getByRole("radio", { name: /^Katch/ });
    fireEvent.click(opcao);
    expect(marcar).not.toHaveBeenCalled();
    expect(opcao).toHaveAttribute("aria-disabled", "true");
    expect(opcao).toHaveTextContent("Falta o percentual de gordura.");
    expect(opcao).not.toHaveTextContent("massa magra");
  });

  it("a hora pinta o hexágono pelo CSSOM, e sem ela ele é neutro", () => {
    const { container, rerender } = render(
      <ChoiceCard icon="target" hour="12:30" title="Almoço" selected={false} onSelect={() => {}} />,
    );
    expect(container.querySelector(".co-hex-icon")).toHaveAttribute("data-tone", "hora");
    expect((container.firstChild as HTMLElement).style.getPropertyValue("--co-hora-h")).not.toBe("");
    rerender(<ChoiceCard icon="target" title="Almoço" selected={false} onSelect={() => {}} />);
    expect(container.querySelector(".co-hex-icon")).toHaveAttribute("data-tone", "neutral");
  });

  it("marcar não muda tamanho nenhum: só cor, fundo e o visto", () => {
    expect(Object.keys(estilo('.co-choice[aria-checked="true"]')).sort()).toEqual(["background", "border-color"]);
    expect(estilo(".co-choice__mark > .co-icon")["opacity"]).toBe("0");
    expect(estilo('.co-choice[aria-checked="true"] .co-choice__mark > .co-icon')["opacity"]).toBe("1");
  });

  it.each(["cards", "tiles"] as const)("passa no axe em %s", async (layout) => {
    const { container } = render(<Refeicoes layout={layout} />);
    const { violations } = await axe.run(container, { rules: { region: { enabled: false } } });
    expect(violations.map((v) => v.id)).toEqual([]);
  });
});

describe("Group com cartões, e com os textos na borda", () => {
  it("os cartões não têm fio nem corte de canto, e o foco fica inteiro", () => {
    expect(estilo(".co-group[data-layout]")["overflow"]).toBe("visible");
    expect(estilo(".co-group[data-layout] > * + *::before")["content"]).toBe("none");
    expect(estilo(".co-group[data-layout] :focus-visible")["outline-offset"]).toBe("2px");
  });

  it('com `align="edge"`, o rótulo, a nota e o erro perdem o recuo; sem ele, nada muda', () => {
    const { container, rerender } = render(<Group label="Sexo" note="n" error="e" align="edge" />);
    const embrulho = () => container.querySelector(".co-group__wrap");
    expect(embrulho()).toHaveAttribute("data-align", "edge");
    const daBorda = REGRAS.find((r) => r.seletores[0] === '.co-group__wrap[data-align="edge"] > .co-group__label' && r.seletores.length === 3);
    expect(daBorda?.declaracoes).toEqual([["padding-inline", "0"]]);
    rerender(<Group label="Sexo" note="n" error="e" />);
    expect(embrulho()).not.toHaveAttribute("data-align");
  });
});

describe('SegmentedControl size="lg"', () => {
  const OPCOES = [
    { value: "a", label: "Suave" },
    { value: "b", label: "Rápido" },
  ] as const;

  it("a letra e a conta da célula crescem juntas, com e sem a legenda", () => {
    const { container, rerender } = render(
      <SegmentedControl label="Ritmo" size="lg" options={OPCOES} value="a" onChange={() => {}} />,
    );
    expect(container.querySelector(".co-segmented")).toHaveAttribute("data-size", "lg");
    rerender(<SegmentedControl label="Ritmo" legend size="lg" options={OPCOES} value="a" onChange={() => {}} />);
    expect(container.querySelector(".co-segmented-field")).toHaveAttribute("data-size", "lg");
    expect(container.querySelector(".co-segmented")).toHaveAttribute("data-size", "lg");
    expect(estilo('.co-segmented[data-size="lg"] .co-segmented__option')["font-size"]).toBe("var(--co-text-17)");
    const conta = REGRAS.find((r) => r.seletores.join() === '.co-segmented[data-size="lg"],.co-segmented-field[data-size="lg"]');
    expect(conta?.declaracoes).toEqual([["--co-seg-text", "var(--co-text-17)"]]);
  });

  it("a última fileira se enche: a opção que sobra não deixa um buraco ao lado", () => {
    const grande = '.co-segmented[data-size="lg"]';
    expect(estilo(grande)).toEqual({ display: "inline-flex", "flex-wrap": "wrap" });
    expect(estilo(`${grande}[data-full="true"]`)["display"]).toBe("flex");
    // A célula é a mesma conta da grade, num lugar só.
    expect(estilo(`${grande} .co-segmented__option`)["flex"]).toBe("1 1 var(--co-seg-track)");
    expect(estilo(".co-segmented")["grid-template-columns"]).toBe("repeat(auto-fit, minmax(var(--co-seg-track), 1fr))");
  });

  it("sem `size`, o controle é o de antes", () => {
    const { container } = render(<SegmentedControl label="Ritmo" options={OPCOES} value="a" onChange={() => {}} />);
    expect(container.querySelector(".co-segmented")).not.toHaveAttribute("data-size");
  });
});
