/**
 * O que passa por baixo da camada de vidro, ponto a ponto (ADR-030).
 *
 * Nada lê pixel: `elementFromPoint` diz quem está naquele ponto, e o estilo
 * computado dele (ou do primeiro ancestral com fundo) diz a cor. A camada sai
 * do caminho por uma CLASSE, enquanto dura a amostra.
 */
import { lerCor, luminancia, sobOVidro, type Cor } from "./vidro-tinta";

/** Um retângulo em coordenadas da janela. */
export interface Caixa {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** O que o vidro de 2px borra: cada ponto é a média da vizinhança a 3px. */
type Vizinhanca = readonly (readonly [dx: number, dy: number])[];
export const EM_LINHA: Vizinhanca = [[0, 0], [-3, 0], [3, 0]];
export const EM_CRUZ: Vizinhanca = [...EM_LINHA, [0, -3], [0, 3]];

/** Um fundo com este alfa para cima cobre o que está atrás dele. */
const ALFA_QUE_COBRE = 0.5;
/** O fundo que não se lê: vale os dois extremos. */
const DESCONHECIDO = "desconhecido";
type Fundo = Cor | typeof DESCONHECIDO;

const SEM_COR = new Set(["none", "transparent", ""]);
const MIDIA = new Set(["IMG", "VIDEO", "CANVAS", "PICTURE", "IFRAME"]);

interface Texto {
  cor: Cor;
  linhas: readonly DOMRect[];
}

/** As linhas de texto do PRÓPRIO elemento (as dos filhos são deles). */
function textoDo(elemento: Element, estilo: CSSStyleDeclaration): Texto | null {
  const linhas = Array.from(elemento.childNodes)
    .filter((no) => no.nodeType === Node.TEXT_NODE && (no.textContent ?? "").trim() !== "")
    .flatMap((no) => {
      const faixa = document.createRange();
      faixa.selectNodeContents(no);
      return Array.from(faixa.getClientRects());
    });
  const cor = linhas.length === 0 ? null : lerCor(estilo.color);
  return cor === null ? null : { cor, linhas };
}

function corDoTraco(forma: SVGGeometryElement, estilo: CSSStyleDeclaration, x: number, y: number): string {
  const matriz = SEM_COR.has(estilo.stroke) ? null : forma.getScreenCTM();
  const noTraco = matriz !== null && forma.isPointInStroke(new DOMPoint(x, y).matrixTransform(matriz.inverse()));
  return noTraco ? estilo.stroke : estilo.fill;
}

/** O fundo que o elemento pinta naquele ponto, ou `null` se deixa ver o de trás. */
function fundoDo(elemento: Element, estilo: CSSStyleDeclaration, x: number, y: number): Fundo | null {
  if (MIDIA.has(elemento.tagName)) return DESCONHECIDO;
  if (elemento instanceof SVGElement) {
    if (!(elemento instanceof SVGGeometryElement)) return null;
    const pintado = corDoTraco(elemento, estilo, x, y);
    return SEM_COR.has(pintado) ? null : opaca(pintado);
  }
  if (!SEM_COR.has(estilo.backgroundImage)) return DESCONHECIDO;
  return SEM_COR.has(estilo.backgroundColor) ? null : opaca(estilo.backgroundColor);
}

function opaca(valor: string): Fundo | null {
  const cor = lerCor(valor);
  if (cor === null) return DESCONHECIDO;
  return cor[3] >= ALFA_QUE_COBRE ? cor : null;
}

const dentro = (r: DOMRect, x: number, y: number) =>
  x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;

const misturar = (fundo: Cor, letra: Cor, parte: number): Cor => [
  fundo[0] * (1 - parte) + letra[0] * parte,
  fundo[1] * (1 - parte) + letra[1] * parte,
  fundo[2] * (1 - parte) + letra[2] * parte,
  1,
];
/** Com 2px de desfoque a letra continua nítida: ela pesa pelo menos isto. */
const PESO_DA_LETRA = 0.6;

/**
 * Uma passada de amostra: o estilo e as linhas de texto de cada elemento são
 * lidos uma vez só, porque são eles que custam.
 */
export function amostrador(escuro: boolean, daTela: Cor) {
  const estilos = new Map<Element, CSSStyleDeclaration>();
  const textos = new Map<Element, Texto | null>();

  const estiloDe = (elemento: Element) => {
    const guardado = estilos.get(elemento) ?? getComputedStyle(elemento);
    estilos.set(elemento, guardado);
    return guardado;
  };
  const textoEm = (elemento: Element, x: number, y: number): Cor | null => {
    if (!textos.has(elemento)) textos.set(elemento, textoDo(elemento, estiloDe(elemento)));
    const texto = textos.get(elemento);
    return texto?.linhas.some((linha) => dentro(linha, x, y)) ? texto.cor : null;
  };

  const noPonto = (x: number, y: number): { fundo: Fundo; letra: Cor | null } => {
    let letra: Cor | null = null;
    for (let no = document.elementFromPoint(x, y); no !== null; no = no.parentElement) {
      letra ??= no instanceof SVGElement ? null : textoEm(no, x, y);
      const fundo = fundoDo(no, estiloDe(no), x, y);
      if (fundo !== null) return { fundo, letra };
    }
    return { fundo: daTela, letra };
  };

  const luz = (cor: Cor) => luminancia(sobOVidro(cor, escuro));

  /** As luminâncias de um ponto: a do fundo e, se há texto atrás, a da letra. */
  const doPonto = (x: number, y: number, vizinhos: Vizinhanca): number[] => {
    const fundos: number[] = [];
    const letras: number[] = [];
    for (const [dx, dy] of vizinhos) {
      const { fundo, letra } = noPonto(x + dx, y + dy);
      if (fundo === DESCONHECIDO) return [0, 1];
      fundos.push(luz(fundo));
      if (letra !== null) letras.push(luz(misturar(fundo, letra, PESO_DA_LETRA)));
    }
    return [fundos.reduce((soma, l) => soma + l, 0) / fundos.length, ...letras];
  };

  /** As luminâncias de uma grade de `colunas` × `linhas` sobre a caixa. */
  return (caixa: Caixa, colunas: number, linhas: number, vizinhos: Vizinhanca): number[] => {
    if (caixa.width <= 0 || caixa.height <= 0) return [];
    return Array.from({ length: colunas * linhas }, (_, i) => {
      const coluna = i % colunas;
      const linha = Math.floor(i / colunas);
      const x = caixa.left + (caixa.width * (coluna + 0.5)) / colunas;
      const y = caixa.top + (caixa.height * (linha + 0.5)) / linhas;
      return doPonto(x, y, vizinhos);
    }).flat();
  };
}
