import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HexIcon } from "./atoms/HexIcon";
import { Group } from "./molecules/Group";
import { ListRow } from "./molecules/ListRow";
import "./styles.css";
import { avaliar, REGRAS, type Valores } from "./test/folha";
import tokensCss from "./tokens/tokens.css?raw";

/**
 * O fio do grupo de linhas que abrem com o `HexIcon` (slipalison/basalto#212;
 * ADR-027, adendo): ele começa onde o texto começa. O happy-dom não tem layout,
 * então a conta é a da folha: a calha da linha, mais o hexágono, mais o vão. Se
 * um dos três mudar, o recuo tem de mudar junto.
 */

const TOKENS: Valores = Object.fromEntries(
  [...tokensCss.matchAll(/(--co-[\w-]+)\s*:\s*([^;]+);/g)].reverse().map((achado) => [achado[1] ?? "", (achado[2] ?? "").trim()]),
);

/** O valor declarado no nível de cima da folha para o seletor, sozinho. */
function declarado(seletor: string, propriedade: string): string {
  const valor = REGRAS.filter((r) => r.profundidade === 0 && r.seletores.join() === seletor)
    .flatMap((r) => r.declaracoes)
    .filter(([p]) => p === propriedade)
    .at(-1)?.[1];
  if (valor === undefined) throw new Error(`${seletor} sem ${propriedade}`);
  return valor;
}

describe("o recuo do fio depois do ícone em hexágono", () => {
  it("é onde o texto da linha começa: a calha, o hexágono e o vão", () => {
    const calha = declarado(".co-list-row", "padding").split(" ").at(-1) ?? "";
    const inicioDoTexto =
      avaliar(calha, TOKENS) +
      avaliar(declarado(".co-hex-icon", "width"), TOKENS) +
      avaliar(declarado(".co-list-row", "gap"), TOKENS);
    const recuo = declarado('.co-group[data-inset="hex"]', "--co-group-inset");
    expect(avaliar(recuo, TOKENS)).toBe(inicioDoTexto);
    expect(inicioDoTexto).toBe(72);
  });

  it("o grupo marca o recuo, e o fio o lê", () => {
    const { container } = render(
      <Group inset="hex">
        <ListRow leading={<HexIcon icon="target" />}>Objetivo</ListRow>
        <ListRow leading={<HexIcon icon="ruler" />}>Corpo</ListRow>
      </Group>,
    );
    expect(container.querySelector(".co-group")).toHaveAttribute("data-inset", "hex");
    expect(declarado(".co-group > * + *::before", "left")).toBe("var(--co-group-inset)");
  });
});

describe("o grupo com rótulo dentro de um grid", () => {
  it("o embrulho encolhe, e a linha de baixo corta em vez de alargar a página", () => {
    const { container } = render(
      <Group label="Você" inset="hex">
        <ListRow leading={<HexIcon icon="target" />} description="Perder peso · ritmo moderado">
          Objetivo
        </ListRow>
      </Group>,
    );
    expect(container.firstElementChild).toHaveClass("co-group__wrap");
    expect(declarado(".co-group__wrap", "min-width")).toBe("0");
  });
});
