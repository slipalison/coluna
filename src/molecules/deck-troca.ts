/**
 * A troca de card do `Deck` (ADR-032): os dois andam juntos, como numa fileira,
 * o que sai e o que entra. O React já escondeu o que sai (`hidden`); aqui ele
 * volta à vista só pelo caminho, sem leitor de tela, sem foco e sem toque.
 *
 * Tudo parte de onde a tela mostra: solto no meio de um arrasto, o card segue
 * de onde o dedo o deixou; trocado de novo no meio da troca, volta dali. E a
 * fileira é rígida: numa troca nova, o card que ainda saía da anterior anda
 * junto, na mesma distância, e nenhum passa por cima do outro.
 */
import { cancelar, milissegundos, movimentoReduzido, podeAnimar, tokenDeMovimento } from "./movimento";

/** O vão entre os dois cards no caminho, em px. */
const VAO = 12;

const emCurso = new WeakMap<Element, Animation>();

/** Quanto o card está fora do lugar agora, em px. */
export function deslocamento(card: Element): number {
  const { transform } = getComputedStyle(card);
  if (!transform || transform === "none") return 0;
  return new DOMMatrixReadOnly(transform).m41;
}

/** O dedo pegou o card no meio do caminho: a troca para, e o arrasto segue dali. */
export function pegarCard(card: Element): number {
  const onde = deslocamento(card);
  const animacao = emCurso.get(card);
  emCurso.delete(card);
  cancelar(animacao);
  return onde;
}

function esconder(janela: HTMLElement, card: HTMLElement) {
  delete card.dataset["leaving"];
  card.inert = false;
  card.removeAttribute("aria-hidden");
  if (janela.querySelector(":scope > [data-leaving]") === null) delete janela.dataset["moving"];
}

function mostrarSaindo(janela: HTMLElement, card: HTMLElement) {
  card.dataset["leaving"] = "true";
  card.inert = true;
  card.setAttribute("aria-hidden", "true");
  janela.dataset["moving"] = "true";
}

function andar(card: HTMLElement, de: string, para: string, aoChegar: () => void) {
  cancelar(emCurso.get(card));
  const animacao = card.animate([{ transform: de }, { transform: para }], {
    duration: milissegundos(card, "--co-duration-slow"),
    easing: tokenDeMovimento(card, "--co-ease-settle"),
  });
  emCurso.set(card, animacao);
  animacao.onfinish = () => {
    if (emCurso.get(card) !== animacao) return;
    emCurso.delete(card);
    aoChegar();
  };
}

export interface Troca {
  janela: HTMLElement;
  sai: HTMLElement;
  entra: HTMLElement;
  /** 1 para o próximo, -1 para o anterior. */
  sentido: number;
  /** Onde o dedo soltou o card, se a troca vem de um arrasto. */
  solto: { dx: number; giro: number } | null;
}

export function trocarCard({ janela, sai, entra, sentido, solto }: Troca): void {
  const largura = janela.getBoundingClientRect().width;
  if (largura === 0 || !podeAnimar(entra)) return;
  const voltava = entra.dataset["leaving"] === "true";
  if (movimentoReduzido()) {
    entra.animate([{ opacity: 0 }, { opacity: 1 }], { duration: milissegundos(entra, "--co-duration-reduced") });
    return;
  }
  const passo = sentido * (largura + VAO);
  const jaSaiam = Array.from(janela.querySelectorAll<HTMLElement>(":scope > [data-leaving]"))
    .filter((card) => card !== sai && card !== entra)
    .map((card) => ({ card, de: deslocamento(card) }));
  mostrarSaindo(janela, sai);
  const deSai = solto?.dx ?? deslocamento(sai);
  const deEntra = voltava ? deslocamento(entra) : deSai + passo;
  if (voltava) esconder(janela, entra);
  andar(sai, `translateX(${deSai}px) rotate(${solto?.giro ?? 0}deg)`, `translateX(${-passo}px) rotate(0deg)`, () => esconder(janela, sai));
  andar(entra, `translateX(${deEntra}px)`, "translateX(0px)", () => undefined);
  for (const { card, de } of jaSaiam) {
    andar(card, `translateX(${de}px)`, `translateX(${de - passo - deSai}px)`, () => esconder(janela, card));
  }
}
