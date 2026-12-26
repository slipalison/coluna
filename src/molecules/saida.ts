/**
 * A saída de quem o React já tirou do documento (ADR-032): a folha e o aviso
 * passageiro. Quem consome desmonta na hora, como sempre; o que sai da tela é
 * um FANTASMA — o próprio nó, ou uma cópia, sem papel, sem foco e sem toque —,
 * que anda até fora e se remove.
 *
 * Sem layout (o happy-dom, o jsdom) não há fantasma: os testes de quem consome
 * veem a folha sair na hora, como antes.
 */
import { useLayoutEffect, useRef } from "react";
import { cancelar, milissegundos, movimentoReduzido, podeAnimar, tokenDeMovimento } from "./movimento";

/** Onde a peça está no caminho, lido do que a tela mostra. */
export interface Pose {
  transform: string;
  opacity: string;
}

export const poseDe = (elemento: Element): Pose => {
  const { transform, opacity } = getComputedStyle(elemento);
  return { transform: transform || "none", opacity: opacity || "1" };
};

/** Uma peça do fantasma, e para onde ela vai. */
export interface Peca {
  alvo: HTMLElement;
  de: Pose;
  /** Sem deslocamento, a peça só esmaece (o véu). */
  para?: string;
  /** Anda e esmaece junto (o aviso, que sai sem chegar à borda da tela). */
  esmaece?: boolean;
}

const tempoDaSaida = (elemento: Element) => ({
  duration: milissegundos(elemento, movimentoReduzido() ? "--co-duration-reduced" : "--co-duration-base"),
  easing: tokenDeMovimento(elemento, "--co-ease-exit"),
  fill: "forwards" as const,
});

/** Com menos movimento, ninguém anda: a peça fica onde está e esmaece. */
function quadrosDaSaida({ de, para, esmaece = false }: Peca): Keyframe[] {
  if (para === undefined || movimentoReduzido()) return [{ ...de }, { transform: de.transform, opacity: 0 }];
  return [{ ...de }, { transform: para, opacity: esmaece ? 0 : de.opacity }];
}

/** Tira o fantasma do alcance de todos, menos do olho. */
export function calar(no: HTMLElement): void {
  no.inert = true;
  no.setAttribute("aria-hidden", "true");
  for (const peca of [no, ...no.querySelectorAll('[role="dialog"], [role="alertdialog"], [aria-modal]')]) {
    peca.removeAttribute("role");
    peca.removeAttribute("aria-modal");
  }
}

/** Anima as peças até fora e, no fim, chama `aoSair`. Devolve como interromper. */
export function levarEmbora(pecas: readonly Peca[], aoSair: () => void): () => void {
  let restam = pecas.length;
  const animacoes = pecas.map((peca) => {
    const animacao = peca.alvo.animate(quadrosDaSaida(peca), tempoDaSaida(peca.alvo));
    animacao.onfinish = () => {
      restam -= 1;
      if (restam === 0) aoSair();
    };
    return animacao;
  });
  return () => {
    for (const animacao of animacoes) {
      animacao.onfinish = null;
      cancelar(animacao);
    }
    aoSair();
  };
}

/** A peça volta de onde o fantasma estava, em vez de entrar de novo do começo. */
export function retomar(elemento: Element | null, de: Pose, duracao: string): void {
  if (!podeAnimar(elemento) || movimentoReduzido()) return;
  elemento.animate([{ ...de }, { transform: "none", opacity: 1 }], {
    duration: milissegundos(elemento, duracao),
    easing: tokenDeMovimento(elemento, "--co-ease-settle"),
  });
}

/** Há tela para mostrar a saída? */
export const temSaida = (elemento: HTMLElement | null): elemento is HTMLElement =>
  podeAnimar(elemento) && elemento.isConnected && elemento.getBoundingClientRect().width > 0;

/**
 * Chama `fazer` quando o React desmonta o pai deste componente, com o nó AINDA
 * no documento: a limpeza de um efeito de layout corre antes de o nó sair, e a
 * do próprio componente que devolve `null` correria depois.
 */
export function AoSair({ fazer }: Readonly<{ fazer: () => void }>) {
  const ultima = useRef(fazer);
  ultima.current = fazer;
  useLayoutEffect(() => () => ultima.current(), []);
  return null;
}
