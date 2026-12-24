import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { SegmentedControl } from "./molecules/SegmentedControl";
import { ThemeProvider } from "./theme/ThemeProvider";
import "./styles.css";

/**
 * O nome acessível de cada opção do segmentado (slipalison/basalto#207;
 * ADR-010, adendo): a tela mostra "3", e o leitor de tela diz "3 refeições".
 * A dimensão a 320px é a de `pecas-da-f0.test.tsx`: ela lê o texto à vista, e
 * não o nome.
 */

const OPCOES = ["1", "2", "3", "4", "5", "6", "7", "8"].map((n) => ({
  value: n,
  label: n,
  accessibleLabel: n === "1" ? "1 refeição" : `${n} refeições`,
}));

function Refeicoes() {
  const [valor, definir] = useState("");
  return <SegmentedControl legend label="Refeições por dia" options={OPCOES} value={valor} onChange={definir} />;
}

describe("o nome de cada opção do segmentado", () => {
  it("o texto à vista continua curto, e o nome é o dado", () => {
    render(<Refeicoes />);
    const opcao = screen.getByRole("radio", { name: "3 refeições" });
    expect(opcao).toHaveTextContent(/^3$/);
    expect(screen.getAllByRole("radio")).toHaveLength(8);
    expect(screen.queryByRole("radio", { name: "3" })).toBeNull();
  });

  it("um nome sem o texto à vista ganha o texto na frente (WCAG 2.5.3)", () => {
    render(
      <SegmentedControl
        label="Ritmo"
        value="a"
        onChange={() => {}}
        options={[
          { value: "a", label: "Leve", accessibleLabel: "perder devagar" },
          { value: "b", label: "Forte", accessibleLabel: "Ritmo FORTE de perda" },
        ]}
      />,
    );
    expect(screen.getByRole("radio", { name: "Leve, perder devagar" })).toBeInTheDocument();
    // A comparação não liga para a caixa.
    expect(screen.getByRole("radio", { name: "Ritmo FORTE de perda" })).toBeInTheDocument();
  });

  it("sem o nome, a opção não ganha aria-label", () => {
    render(<SegmentedControl label="Dia" value="h" onChange={() => {}} options={[{ value: "h", label: "Hoje" }]} />);
    expect(screen.getByRole("radio", { name: "Hoje" })).not.toHaveAttribute("aria-label");
  });

  it("sem nada marcado, o Tab entra na primeira, e as setas marcam e dizem o nome", async () => {
    const usuario = userEvent.setup();
    render(<Refeicoes />);
    await usuario.tab();
    expect(screen.getByRole("radio", { name: "1 refeição" })).toHaveFocus();
    await usuario.keyboard("{ArrowRight}");
    expect(screen.getByRole("radio", { name: "2 refeições" })).toHaveFocus();
    expect(screen.getByRole("radio", { name: "2 refeições" })).toBeChecked();
  });

  it.each(["light", "dark"] as const)("no tema %s, passa no axe", async (tema) => {
    const { container } = render(
      <ThemeProvider theme={tema} attachTo="element" storageKey={null}>
        <Refeicoes />
      </ThemeProvider>,
    );
    const resultado = await axe.run(container, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
      rules: { "color-contrast": { enabled: false }, "label-content-name-mismatch": { enabled: true } },
    });
    expect(resultado.violations.map((v) => v.id)).toEqual([]);
  });
});
