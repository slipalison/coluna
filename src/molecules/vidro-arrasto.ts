/**
 * A pílula da cápsula de vidro: desliza de aba em aba e acompanha o dedo
 * (ADR-030). Ela mora DENTRO da aba ativa, então a geometria de repouso é a da
 * aba, sem conta; aqui fica só o caminho, por `transform` no CSSOM e por
 * `element.animate()`.
 */
import { cancelar, milissegundos, movimentoReduzido, podeAnimar, tokenDeMovimento } from "./movimento";
import { camadaSolida } from "./vidro-vigia";

const ABA = ".co-capsule__item";
const PILULA = ".co-capsule__pill";
/** Menos que isto é toque, e não arrasto. */
export const LIMIAR_DO_ARRASTO = 8;

/** Onde uma aba está dentro da cápsula: o centro e a largura, em px. */
export interface Lugar {
  centro: number;
  largura: number;
}

const abasDe = (capsula: HTMLElement) => Array.from(capsula.querySelectorAll<HTMLElement>(ABA));

export const lugarDa = (aba: HTMLElement): Lugar => ({
  centro: aba.offsetLeft + aba.offsetWidth / 2,
  largura: aba.offsetWidth,
});

/** O índice da aba mais perto de um ponto da cápsula. */
export function abaMaisPerto(lugares: readonly Lugar[], x: number): number {
  const distancias = lugares.map((lugar) => Math.abs(lugar.centro - x));
  return distancias.indexOf(Math.min(...distancias));
}

/** Onde a pílula está durante o arrasto, e a aba que está debaixo dela. */
export interface Arrastada extends Lugar {
  indice: number;
}

/** O canto redondo da pílula come a ponta: o rótulo fica inteiro dentro dela com esta folga de cada lado. */
const FOLGA_DO_CANTO = 12;

/**
 * A pílula cobre o rótulo desta aba? Só então ela acende: a cor da hora passa em
 * 4,5:1 sobre a pílula, e não sobre o véu. Acesa antes, ela precisaria de um
 * fundo só dela, e o rótulo andaria numa ilha (ADR-030, adendo 2.9.0). O rótulo
 * que quase enche a aba não tem a folga: ele acende com a pílula no lugar.
 */
function cobre(pilula: Lugar, aba: HTMLElement): boolean {
  const rotulo = aba.querySelector<HTMLElement>(".co-glass-ink")?.offsetWidth ?? 0;
  const folga = (pilula.largura - rotulo) / 2 - FOLGA_DO_CANTO;
  return Math.abs(pilula.centro - lugarDa(aba).centro) <= Math.max(folga, 1);
}

/** Põe a pílula sob o dedo e acende a aba que ela cobre. */
export function seguirODedo(capsula: HTMLElement, ativa: number, clientX: number): Arrastada {
  const abas = abasDe(capsula);
  const lugares = abas.map(lugarDa);
  const dedo = clientX - capsula.getBoundingClientRect().left - capsula.clientLeft;
  const primeira = lugares[0]?.centro ?? 0;
  const ultima = lugares.at(-1)?.centro ?? 0;
  const centro = Math.min(Math.max(dedo, primeira), ultima);
  const perto = abaMaisPerto(lugares, centro);
  // Sólida, a seleção pula de aba em aba: entre duas, ela cobriria metade de
  // cada rótulo, e nenhuma cor serviria nas duas metades.
  const camada = capsula.closest<HTMLElement>(".co-glass-layer");
  const pula = camada !== null && camadaSolida(camada);
  const destino = pula ? (lugares[perto]?.centro ?? centro) : centro;
  const pilula = capsula.querySelector<HTMLElement>(PILULA);
  pilula?.style.setProperty("transform", `translateX(${destino - (lugares[ativa]?.centro ?? 0)}px)`);
  capsula.toggleAttribute("data-dragging", true);
  const onde = { indice: perto, centro: destino, largura: lugares[ativa]?.largura ?? 0 };
  abas.forEach((aba, i) => aba.toggleAttribute("data-hot", i === perto && (pula || cobre(onde, aba))));
  return onde;
}

/** O dedo saiu: a pílula volta a ser da aba ativa. */
export function soltar(capsula: HTMLElement): void {
  capsula.querySelector<HTMLElement>(PILULA)?.style.removeProperty("transform");
  delete capsula.dataset["dragging"];
  for (const aba of abasDe(capsula)) delete aba.dataset["hot"];
}

interface Percurso {
  de: Lugar;
  para: Lugar;
  animacao: Animation;
}

const emCurso = new WeakMap<HTMLElement, Percurso>();

/**
 * Onde a pílula está no meio de uma volta, ou nada, em repouso. O caminho é
 * reto nas duas medidas, então o progresso basta: a troca de aba já tirou do
 * documento a pílula que andava, e dela não se lê mais posição nenhuma.
 */
export function pilulaNoCaminho(capsula: HTMLElement): Lugar | null {
  const percurso = emCurso.get(capsula);
  const progresso = percurso?.animacao.effect?.getComputedTiming().progress;
  if (percurso === undefined || typeof progresso !== "number") return null;
  const { de, para } = percurso;
  return {
    centro: de.centro + (para.centro - de.centro) * progresso,
    largura: de.largura + (para.largura - de.largura) * progresso,
  };
}

/**
 * Enquanto a pílula não chega, nenhuma aba acende (`data-arriving`). O quadro lê
 * só o relógio da animação, e nenhuma medida: a posição sai do progresso.
 */
function acenderAoChegar(capsula: HTMLElement, chegou: () => boolean): void {
  if (chegou()) {
    delete capsula.dataset["arriving"];
    return;
  }
  capsula.toggleAttribute("data-arriving", true);
  requestAnimationFrame(() => {
    if (capsula.isConnected) acenderAoChegar(capsula, chegou);
  });
}

/**
 * O dedo pegou a pílula: ela vem até ele em vez de saltar. O que faltava se
 * SOMA ao `transform` que o dedo escreve, e vai a zero; interrompida no meio de
 * uma volta, ela parte de onde estava.
 */
export function pegar(capsula: HTMLElement, ativa: number, clientX: number): Arrastada {
  const pilula = capsula.querySelector<HTMLElement>(PILULA);
  const antes = pilula ? centroNaTela(pilula) : 0;
  const andava = emCurso.get(capsula);
  emCurso.delete(capsula);
  cancelar(andava?.animacao);
  const onde = seguirODedo(capsula, ativa, clientX);
  vencerOQueFalta(capsula, pilula, antes);
  return onde;
}

const centroNaTela = (e: Element) => {
  const { left, width } = e.getBoundingClientRect();
  return left + width / 2;
};

/** Do centro em que a pílula estava (`antes`) até o dedo, sem salto. */
function vencerOQueFalta(capsula: HTMLElement, pilula: HTMLElement | null, antes: number): void {
  const camada = capsula.closest<HTMLElement>(".co-glass-layer");
  if (!podeAnimar(pilula) || !camada || movimentoReduzido() || camadaSolida(camada)) return;
  const falta = antes - centroNaTela(pilula);
  if (Math.abs(falta) < 1) return;
  const animacao = pilula.animate([{ transform: `translateX(${falta}px)` }, { transform: "translateX(0px)" }], {
    duration: milissegundos(pilula, "--co-duration-quick"),
    easing: tokenDeMovimento(pilula, "--co-ease-settle"),
    composite: "add",
  });
  acenderAoChegar(capsula, () => typeof animacao.effect?.getComputedTiming().progress !== "number");
}

/** Desliza a pílula de onde ela estava até a aba ativa. Sólida ou com menos movimento, ela pula. */
export function deslizar(capsula: HTMLElement, de: Lugar): void {
  const pilula = capsula.querySelector<HTMLElement>(PILULA);
  const aba = pilula?.closest<HTMLElement>(ABA);
  const camada = capsula.closest<HTMLElement>(".co-glass-layer");
  const andava = emCurso.get(capsula);
  emCurso.delete(capsula);
  cancelar(andava?.animacao);
  if (!podeAnimar(pilula) || !aba || !camada) return;
  if (movimentoReduzido() || camadaSolida(camada)) return;
  const para = lugarDa(aba);
  if (para.largura === 0 || de.largura === 0 || para.centro === de.centro) return;
  const animacao = pilula.animate(
    [
      { transform: `translateX(${de.centro - para.centro}px) scaleX(${de.largura / para.largura})` },
      { transform: "none" },
    ],
    {
      duration: milissegundos(pilula, "--co-duration-slow"),
      easing: tokenDeMovimento(pilula, "--co-ease-settle"),
    },
  );
  emCurso.set(capsula, { de, para, animacao });
  acenderAoChegar(capsula, () => {
    const onde = pilulaNoCaminho(capsula);
    return onde === null || cobre(onde, aba);
  });
}
