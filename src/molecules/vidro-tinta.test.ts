import { describe, expect, it } from "vitest";
import {
  escolherTinta,
  intervaloDaAmostra,
  lerCor,
  luminancia,
  sobOVidro,
  type Cor,
} from "./vidro-tinta";

const luz = (valor: string) => {
  const cor = lerCor(valor);
  if (cor === null) throw new Error(`não li ${valor}`);
  return luminancia(cor);
};
const perto = (cor: Cor | null, esperada: Cor) => {
  expect(cor).not.toBeNull();
  esperada.forEach((canal, i) => expect(cor?.[i]).toBeCloseTo(canal, 2));
};

describe("a cor computada", () => {
  it("lê as formas que o navegador devolve, com o alfa", () => {
    perto(lerCor("rgb(255, 128, 0)"), [1, 0.502, 0, 1]);
    perto(lerCor("rgba(0, 0, 0, 0.38)"), [0, 0, 0, 0.38]);
    perto(lerCor("rgb(255 128 0 / 50%)"), [1, 0.502, 0, 0.5]);
    perto(lerCor("color(srgb 0.2 0.4 0.6 / 0.8)"), [0.2, 0.4, 0.6, 0.8]);
    perto(lerCor("#c4552d"), [0.769, 0.333, 0.176, 1]);
    perto(lerCor("transparent"), [0, 0, 0, 0]);
  });

  it("converte OKLCH e OKLab: as âncoras do sRGB", () => {
    perto(lerCor("oklch(1 0 none)"), [1, 1, 1, 1]);
    perto(lerCor("oklch(0.62796 0.25768 29.234)"), [1, 0, 0, 1]);
    perto(lerCor("oklab(0.86644 -0.23389 0.1795)"), [0, 1, 0, 1]);
  });

  it("o que não se lê é null, e nunca preto", () => {
    for (const valor of ["color(display-p3 1 0 0)", "hsl(0 100% 50%)", "rgb(a b c)", "#fff", "CanvasText", ""]) {
      expect(lerCor(valor), valor).toBeNull();
    }
  });
});

describe("a escolha de tinta", () => {
  it("fundo escuro pede a tinta clara, e fundo claro, a escura", () => {
    expect(escolherTinta([luz("#0e1416")], "dark")).toBe("light");
    expect(escolherTinta([luz("#f6f8f6")], "light")).toBe("dark");
  });

  it("o cinza médio, liso, fica com a tinta que o lê: a preta dá mais de 6:1 nele", () => {
    const cinza = luz("#8a8f8a");
    expect((cinza + 0.05) / 0.05).toBeGreaterThan(6);
    expect(escolherTinta([cinza], "light")).toBe("dark");
  });

  it("vale o PIOR ponto, e não a média nem a maioria", () => {
    expect(escolherTinta([0.02, 0.02, 0.02, 0.9], "light")).toBe("dark");
    expect(escolherTinta([0.02, 0.02, 0.02], "dark")).toBe("light");
  });

  it("o empate, e a falta de amostra, ficam com a tinta do tema", () => {
    for (const doTema of ["light", "dark"] as const) {
      expect(escolherTinta([0, 1], doTema)).toBe(doTema);
      expect(escolherTinta([], doTema)).toBe(doTema);
    }
  });
});

describe("o vidro sobre a cor", () => {
  it("escurece no tema escuro e satura nos dois; o cinza continua cinza", () => {
    const cinza: Cor = [0.5, 0.5, 0.5, 1];
    perto(sobOVidro(cinza, true), [0.41, 0.41, 0.41, 1]);
    perto(sobOVidro(cinza, false), [0.52, 0.52, 0.52, 1]);
    const [r, , b] = sobOVidro([0.6, 0.4, 0.3, 1], false);
    expect(r - b).toBeGreaterThan(0.3);
  });

  it("a amostra nunca passa de 1/8 do tempo, e nunca vem antes de 220 ms", () => {
    expect([0, 10, 27.5, 100].map((custo) => intervaloDaAmostra(custo))).toEqual([220, 220, 220, 800]);
  });
});
