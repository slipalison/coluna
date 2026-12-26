/**
 * A cápsula que encolhe e abre (ADR-030, adendo 2.9.0): uma janela de vidro que
 * se estreita e se alarga sobre a fileira de abas. A fileira tem o arranjo da
 * cápsula ABERTA do primeiro ao último quadro, só deslizada, e o vidro a
 * recorta: nenhum rótulo se espreme, esmaece ou sai da borda no caminho.
 *
 * Tudo é linear em `s`, o quanto ela está aberta (0 a 1). Interrompida no meio,
 * ela parte do `s` daquele instante, para qualquer lado, sem salto.
 */
import { cancelar, milissegundos, movimentoReduzido, podeAnimar, tokenDeMovimento } from "./movimento";

interface Percurso {
  de: number;
  para: number;
  animacoes: Animation[];
}

const emCurso = new WeakMap<HTMLElement, Percurso>();

/** O quanto a cápsula está aberta agora, no meio do caminho ou em repouso. */
function abertura(camada: HTMLElement, repouso: number): number {
  const percurso = emCurso.get(camada);
  const progresso = percurso?.animacoes[0]?.effect?.getComputedTiming().progress;
  if (percurso === undefined || typeof progresso !== "number") return repouso;
  return percurso.de + (percurso.para - percurso.de) * progresso;
}

/** A cápsula está no meio do caminho? A amostra da tinta espera ela chegar. */
export const capsulaEmMovimento = (camada: HTMLElement) => emCurso.has(camada);

/** Leva a cápsula ao fim do caminho na hora: a janela mudou de largura. */
export function assentarCapsula(camada: HTMLElement): void {
  const percurso = emCurso.get(camada);
  emCurso.delete(camada);
  for (const animacao of percurso?.animacoes ?? []) cancelar(animacao);
}

interface Medida {
  capsula: number;
  topo: number;
  /** A largura de cada aba. */
  abas: number[];
}

/** Mede a cápsula nos dois estados. A folha é quem diz a largura de cada um. */
function medirEstado(camada: HTMLElement, capsula: HTMLElement, abas: readonly HTMLElement[], encolhida: boolean): Medida {
  if (encolhida) camada.dataset["compact"] = "true";
  else delete camada.dataset["compact"];
  return {
    capsula: capsula.getBoundingClientRect().width,
    topo: capsula.offsetTop,
    abas: abas.map((aba) => aba.getBoundingClientRect().width),
  };
}

export interface Trilho {
  largura: number;
  abas: { largura: number; passo: number }[];
}

/**
 * Onde cada peça está com a cápsula aberta em `s`. Fechada, a atual tem a
 * largura e o lugar que a folha lhe dá, e as vizinhas ficam para fora da
 * janela, com o respiro da borda por cima.
 */
export function trilhoEm(s: number, aberta: Medida, encolhida: Medida, atual: number, respiro: number): Trilho {
  const entre = (fechada: number, aberto: number) => fechada + (aberto - fechada) * s;
  const antes = aberta.abas.slice(0, atual).reduce((soma, largura) => soma + largura, 0);
  return {
    largura: entre(encolhida.capsula, aberta.capsula),
    abas: aberta.abas.map((largura, i) => ({
      largura: i === atual ? entre(encolhida.abas[i] ?? largura, largura) : largura,
      passo: entre(-antes + Math.sign(i - atual) * respiro, 0),
    })),
  };
}

/**
 * Anima a cápsula até o estado em que a camada JÁ está (`data-compact`). Com
 * menos movimento, ou com a ação empilhada (a cápsula troca de linha), ela muda
 * na hora, como antes.
 */
export function moverCapsula(camada: HTMLElement): void {
  const capsula = camada.querySelector<HTMLElement>(".co-capsule");
  if (!podeAnimar(capsula)) return;
  const encolhida = camada.dataset["compact"] === "true";
  const para = encolhida ? 0 : 1;
  const de = abertura(camada, 1 - para);
  assentarCapsula(camada);
  if (movimentoReduzido() || camada.hasAttribute("data-stacked")) return;

  const abas = Array.from(capsula.querySelectorAll<HTMLElement>(".co-capsule__item"));
  const atual = abas.findIndex((aba) => aba.getAttribute("aria-current") === "page");
  if (atual < 0) return;
  const outra = medirEstado(camada, capsula, abas, !encolhida);
  const esta = medirEstado(camada, capsula, abas, encolhida);
  if (esta.capsula === outra.capsula || esta.topo !== outra.topo) return;

  const [fechada, aberta] = encolhida ? [esta, outra] : [outra, esta];
  const respiro = Number.parseFloat(getComputedStyle(capsula).paddingLeft) || 0;
  const [inicio, fim] = [de, para].map((s) => trilhoEm(s, aberta, fechada, atual, respiro)) as [Trilho, Trilho];
  const tempo = {
    duration: milissegundos(capsula, "--co-duration-slow"),
    easing: tokenDeMovimento(capsula, "--co-ease-settle"),
  };
  const animacoes = [
    capsula.animate(
      [inicio, fim].map(({ largura }) => ({ flex: `0 0 ${largura}px`, minWidth: "0px" })),
      tempo,
    ),
    ...abas.map((aba, i) =>
      aba.animate(
        [inicio, fim].map((trilho) => ({
          flex: `0 0 ${trilho.abas[i]?.largura ?? 0}px`,
          minWidth: "0px",
          padding: "0px",
          opacity: 1,
          transform: `translateX(${trilho.abas[i]?.passo ?? 0}px)`,
        })),
        tempo,
      ),
    ),
  ];
  const percurso: Percurso = { de, para, animacoes };
  emCurso.set(camada, percurso);
  const [primeira] = animacoes;
  if (primeira === undefined) return;
  primeira.onfinish = () => {
    if (emCurso.get(camada) === percurso) emCurso.delete(camada);
  };
}
