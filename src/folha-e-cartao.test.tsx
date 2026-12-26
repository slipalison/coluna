import { render, screen } from "@testing-library/react";
import axe from "axe-core";
import { describe, expect, it } from "vitest";
import { Badge } from "./atoms/Badge";
import { Button } from "./atoms/Button";
import { Icon } from "./atoms/Icon";
import { RecipeCard } from "./molecules/RecipeCard";
import { Sheet } from "./molecules/Sheet";
import { bloco } from "./test/folha";
import "./styles.css";

const semFalha = async (container: Element) => {
  const { violations } = await axe.run(container, { rules: { region: { enabled: false } } });
  expect(violations.map((v) => v.id)).toEqual([]);
};

describe("o rodapé da folha empilhado", () => {
  const folha = (layout?: "row" | "stack") => (
    <Sheet open mode="inline" onClose={() => {}} title="Descartar o rascunho?" {...(layout ? { footerLayout: layout } : {})} footer={<Button full>Manter</Button>}>
      O que você escreveu some.
    </Sheet>
  );

  it('em `stack`, cada botão tem a largura da folha', async () => {
    const { container } = render(folha("stack"));
    expect(container.querySelector(".co-sheet__footer")).toHaveAttribute("data-layout", "stack");
    expect(Object.fromEntries(bloco('.co-sheet__footer[data-layout="stack"]'))).toEqual({
      "flex-direction": "column",
      "align-items": "stretch",
      gap: "var(--co-space-16)",
    });
    await semFalha(container);
  });

  it("sem a prop, a fileira de antes", () => {
    const { container } = render(folha());
    expect(container.querySelector(".co-sheet__footer")?.getAttributeNames()).toEqual(["class"]);
  });
});

describe("RecipeCard com as refeições e os selos", () => {
  const receita = {
    title: "Omelete",
    href: "#omelete",
    kcal: "320",
    time: "10 min",
    origin: "À mão",
    summary: "Fecha 90% do alvo do café",
    slices: [{ group: "protein" as const, fraction: 1, label: "Ovo · 100 g" }],
  };

  it("os dois são texto à vista, fora do nome do link", async () => {
    const { container } = render(
      <RecipeCard {...receita} meals="No café da manhã" badges={<Badge tone="status">Combina com o seu estilo</Badge>} />,
    );
    expect(screen.getByRole("link", { name: "Omelete" })).toBeInTheDocument();
    expect(screen.getByText("No café da manhã")).toBeVisible();
    expect(container.querySelector(".co-recipe-card__badges")).toHaveTextContent("Combina com o seu estilo");
    await semFalha(container);
  });

  it("sem eles, o cartão é o de antes", () => {
    const { container } = render(<RecipeCard {...receita} />);
    expect(container.querySelector(".co-recipe-card__meals, .co-recipe-card__badges")).toBeNull();
  });

  it("o selo comprido quebra dentro do cartão", () => {
    expect(Object.fromEntries(bloco(".co-recipe-card__badges > .co-badge"))["white-space"]).toBe("normal");
  });
});

it.each(["sliders-horizontal", "list-filter"] as const)("o ícone %s existe", (nome) => {
  const { container } = render(<Icon name={nome} />);
  expect(container.querySelector("path")?.getAttribute("d")).toMatch(/^M/);
});
