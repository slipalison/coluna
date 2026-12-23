/**
 * A escolha de tinta do vidro (ADR-030): a parte que é só conta, sem DOM.
 *
 * O rótulo da camada de baixo se adapta ao que passa por trás: branco ou
 * preto, o que tiver o melhor PIOR contraste nos pontos amostrados. A amostra
 * é aproximada — pontos, e não pixels —, então ela só escolhe o lado e a força
 * do halo. Quem garante o piso é o halo da folha, que sozinho fecha 4,5:1
 * sobre qualquer fundo (`tokens/contraste.test.ts`).
 */

/** `light` é a tinta clara, para fundo escuro; `dark`, a escura, para fundo claro. */
export type Tinta = "light" | "dark";

/** Uma cor em sRGB, de 0 a 1, com o alfa. */
export type Cor = readonly [r: number, g: number, b: number, a: number];

export interface Escolha {
  tinta: Tinta;
  /** O fundo é misto (nenhuma tinta tem folga no pior ponto): o halo cresce. */
  misto: boolean;
}

/** O piso do texto e o do ícone (WCAG 1.4.3 e 1.4.11), como o protótipo os amostra. */
export const PISO_DO_ROTULO = 4.5;
export const PISO_DO_ICONE = 3.2;
/** Abaixo do piso com esta folga, a amostra não basta para dizer "fundo limpo". */
const FOLGA_DA_AMOSTRA = 1.8;

const entre0e1 = (n: number) => Math.min(1, Math.max(0, n));
const paraLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const paraGama = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

/** Os números de `0.7 0.1 200 / 50%`; `none` vale 0. `null` se algum não é número. */
function numeros(dentro: string): number[] | null {
  const partes = dentro
    .replaceAll(",", " ")
    .replaceAll("/", " ")
    .split(" ")
    .filter((parte) => parte !== "");
  const lidos = partes.map((parte) => {
    if (parte === "none") return 0;
    const numero = Number.parseFloat(parte);
    return parte.endsWith("%") ? numero / 100 : numero;
  });
  return lidos.length >= 3 && lidos.every(Number.isFinite) ? lidos : null;
}

/** OKLab → sRGB (CSS Color 4), cortado em cada canal. */
function deOklab(l: number, a: number, b: number, alfa: number): Cor {
  const x = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const y = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const z = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const canal = (v: number) => paraGama(entre0e1(v));
  return [
    canal(4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z),
    canal(-1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z),
    canal(-0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z),
    alfa,
  ];
}

function deHex(valor: string): Cor | null {
  if (!/^#[\da-f]{6}$/i.test(valor)) return null;
  const n = Number.parseInt(valor.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, 1];
}

/**
 * Lê uma cor computada: `rgb()`, `oklch()`, `oklab()`, `color(srgb …)` ou
 * `#rrggbb`, que é o que os navegadores devolvem para as cores desta folha.
 * Qualquer outra é `null`, e quem amostra a trata como fundo desconhecido.
 */
export function lerCor(valor: string): Cor | null {
  const texto = valor.trim();
  if (texto === "transparent") return [0, 0, 0, 0];
  if (texto.startsWith("#")) return deHex(texto);
  const abre = texto.indexOf("(");
  if (abre < 0 || !texto.endsWith(")")) return null;
  const nome = texto.slice(0, abre);
  const dentro = texto.slice(abre + 1, -1);
  const lidos = numeros(nome === "color" ? dentro.replace("srgb ", "") : dentro);
  if (lidos === null) return null;
  const [p = 0, q = 0, r = 0, alfa = 1] = lidos;
  if (nome === "rgb" || nome === "rgba") return [p / 255, q / 255, r / 255, alfa];
  if (nome === "color") return dentro.startsWith("srgb ") ? [p, q, r, alfa] : null;
  if (nome === "oklab") return deOklab(p, q, r, alfa);
  if (nome !== "oklch") return null;
  const angulo = (r * Math.PI) / 180;
  return deOklab(p, q * Math.cos(angulo), q * Math.sin(angulo), alfa);
}

/** A luminância relativa do WCAG. */
export function luminancia([r, g, b]: Cor): number {
  return 0.2126 * paraLinear(r) + 0.7152 * paraLinear(g) + 0.0722 * paraLinear(b);
}

/**
 * O que o vidro faz com a cor que passa por baixo dele, como a folha
 * (`--co-glass-filter`: a saturação, e então o brilho do tema). O desfoque é a
 * média das amostras vizinhas, e a tinta de 4 a 6% não muda a escolha.
 */
export const VIDRO = { saturacao: 1.7, brilho: { claro: 1.04, escuro: 0.82 } } as const;

export function sobOVidro([r, g, b, a]: Cor, escuro: boolean): Cor {
  const s = VIDRO.saturacao;
  const brilho = escuro ? VIDRO.brilho.escuro : VIDRO.brilho.claro;
  const canal = (v: number) => entre0e1(entre0e1(v) * brilho);
  return [
    canal((0.213 + 0.787 * s) * r + (0.715 - 0.715 * s) * g + (0.072 - 0.072 * s) * b),
    canal((0.213 - 0.213 * s) * r + (0.715 + 0.285 * s) * g + (0.072 - 0.072 * s) * b),
    canal((0.213 - 0.213 * s) * r + (0.715 - 0.715 * s) * g + (0.072 + 0.928 * s) * b),
    a,
  ];
}

const contraste = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/**
 * A tinta de melhor pior caso entre as luminâncias amostradas. Um fundo que
 * não se lê (foto, degradê) entra como os dois extremos: as duas tintas
 * empatam no pior, vale a do tema, e o fundo é misto.
 */
export function escolherTinta(luminancias: readonly number[], piso: number, doTema: Tinta): Escolha {
  if (luminancias.length === 0) return { tinta: doTema, misto: true };
  const clara = Math.min(...luminancias.map((l) => contraste(1, l)));
  const escura = Math.min(...luminancias.map((l) => contraste(0, l)));
  const misto = Math.max(clara, escura) < piso * FOLGA_DA_AMOSTRA;
  if (clara === escura) return { tinta: doTema, misto };
  return { tinta: clara > escura ? "light" : "dark", misto };
}

/**
 * UMA tinta por item: o ícone e o rótulo decidem juntos. Se cada um pediria
 * uma, vale a de melhor pior caso nos pontos dos dois, com o halo forte.
 */
export function tintaDoItem(
  icone: readonly number[],
  rotulo: readonly number[],
  doTema: Tinta,
): Escolha {
  if (icone.length === 0) return escolherTinta(rotulo, PISO_DO_ROTULO, doTema);
  const daLetra = escolherTinta(rotulo, PISO_DO_ROTULO, doTema);
  const doDesenho = escolherTinta(icone, PISO_DO_ICONE, doTema);
  if (daLetra.tinta === doDesenho.tinta) {
    return { tinta: daLetra.tinta, misto: daLetra.misto || doDesenho.misto };
  }
  return { tinta: escolherTinta([...icone, ...rotulo], PISO_DO_ROTULO, doTema).tinta, misto: true };
}

/** O menor intervalo entre duas amostras durante a rolagem, em ms. */
export const INTERVALO_MINIMO = 220;

/** A amostra nunca passa de 1/8 do tempo: aparelho lento, amostra mais rara. */
export function intervaloDaAmostra(custo: number): number {
  return Math.max(INTERVALO_MINIMO, custo * 8);
}
