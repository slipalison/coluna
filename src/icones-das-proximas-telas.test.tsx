/// <reference types="vite/client" />
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Icon, iconNames, type IconName } from "./atoms/Icon";
import textoDoIcon from "./atoms/Icon.tsx?raw";

/**
 * Os ícones das próximas telas do Basalto (slipalison/basalto#214, #224;
 * ADR-027, adendo). O traço, o caminho único e o moveto absoluto de todos os
 * de linha são provados em `cara-do-prototipo.test.tsx`, que varre o conjunto.
 */

const DE_LINHA: IconName[] = ["search-x", "arrow-right-left", "dumbbell", "layers", "layout-grid"];

describe("os ícones das próximas telas", () => {
  it.each([...DE_LINHA, "fill-download" as const])("%s está no conjunto e desenha alguma coisa", (nome) => {
    expect(iconNames).toContain(nome);
    const { container } = render(<Icon name={nome} />);
    expect(container.querySelector("path")?.getAttribute("d")).toMatch(/^M/);
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it.each(DE_LINHA)("%s é do Lucide, e a licença o nomeia", (nome) => {
    expect(textoDoIcon.slice(0, textoDoIcon.indexOf("*/"))).toContain(`\`${nome}\``);
  });

  it("o download cheio é traçado mais grosso que o de linha, sem style", () => {
    const { container } = render(<Icon name="fill-download" />);
    expect(Number(container.querySelector("path")?.getAttribute("stroke-width"))).toBeGreaterThan(1.5);
    expect(container.querySelector("[style]")).toBeNull();
  });
});
