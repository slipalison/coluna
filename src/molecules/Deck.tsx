import {
  Children,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { Icon } from "../atoms/Icon";
import { pegarCard, trocarCard } from "./deck-troca";

/** O card que vem depois do último e não conta: não muda o `index`, nem o "2 de 3", nem o indicador. */
export interface DeckAction {
  /** O nome do grupo: a ação ("Adicionar opção", "Trazer um espaço"). */
  label: string;
  /** O que o card mostra, com o botão da ação dentro. */
  content: ReactNode;
}

export interface DeckProps {
  /** O que o carrossel mostra: "Cardápio do dia". Vira o nome dele — um carrossel sem nome é "carrossel" e nada mais. */
  label: string;
  /** Um card por filho, na ordem. */
  children: ReactNode;
  /** O card na tela, controlado. Sem ele, o carrossel guarda a posição sozinho, a partir de `defaultIndex`. */
  index?: number | undefined;
  defaultIndex?: number | undefined;
  /** Chamado com a posição nova a cada troca: seta, teclado ou arrasto. */
  onIndexChange?: ((index: number) => void) | undefined;
  /** O nome do botão de voltar, inteiro. */
  previousLabel?: string | undefined;
  /** O nome do botão de avançar, inteiro. */
  nextLabel?: string | undefined;
  /**
   * O nome de cada card, que o leitor de tela diz quando o foco chega nele.
   * O padrão é a posição, "2 de 5"; quem tem um nome melhor ("Almoço") o põe
   * junto da posição, e não no lugar dela.
   */
  cardLabel?: ((index: number, total: number) => string) | undefined;
  /**
   * A posição do card de hoje, que ganha o selo (com ícone e borda, nunca só
   * cor) e ", hoje" no nome: "Opção 2 de 3, hoje". Com ela, todo card ganha a
   * moldura e a faixa de cima com a posição à vista; `null` é "nenhum é o de
   * hoje", com a mesma moldura.
   */
  today?: number | null | undefined;
  /** O texto do selo. O nome do card o leva em minúsculas. */
  todayLabel?: string | undefined;
  /** O card final de ação, fora da contagem ("Adicionar opção"). */
  action?: DeckAction | undefined;
  /**
   * A largura do carrossel, em px, a partir da qual os cards ficam lado a lado
   * (`DECK_LADO_A_LADO` é a de costume). Sem ela, é sempre um de cada vez.
   */
  sideBySideFrom?: number | undefined;
  className?: string | undefined;
}

/** A distância, em px, a partir da qual o dedo que desce no card vira arrasto, e não toque. */
export const DECK_FOLGA = 8;
/** A distância, em px, a partir da qual o arrasto solto troca de card. Abaixo dela, o card volta. */
export const DECK_LIMIAR = 64;
/** A largura de costume, em px, para os cards ficarem lado a lado: cabem três de 240. */
export const DECK_LADO_A_LADO = 760;
/**
 * Quanto a largura precisa cair abaixo do limiar para os cards voltarem a ser
 * um de cada vez. É mais que uma barra de rolagem: lado a lado a página pode
 * ficar mais alta, a barra aparece e tira uns 15px, e sem a folga o modo
 * trocaria a cada quadro (medido: 60 vezes por segundo).
 */
export const DECK_FOLGA_DA_LARGURA = 24;
/** O giro máximo do card arrastado, em graus: leve, para dizer "isto sai de lado", e não para chacoalhar. */
export const DECK_GIRO_MAX = 6;

const posicao = (indice: number, total: number) => `${indice + 1} de ${total}`;

/** O giro do card para um deslocamento de `dx` px: proporcional, e preso ao máximo. */
export function giroDoDeck(dx: number): number {
  const giro = dx / 20;
  return Math.max(-DECK_GIRO_MAX, Math.min(DECK_GIRO_MAX, giro));
}

/**
 * O carrossel tem largura para os cards lado a lado? É a largura DELE, e não a
 * da janela: o mesmo carrossel cabe numa coluna estreita do desktop. A primeira
 * medida é antes da pintura, e sem `ResizeObserver` vale ela.
 */
function useLadoALado(
  raiz: RefObject<HTMLElement | null>,
  aPartirDe: number | undefined,
  foco: RefObject<Element | null>,
): boolean {
  const [cabe, definirCabe] = useState(false);
  useLayoutEffect(() => {
    const elemento = raiz.current;
    if (!elemento || aPartirDe === undefined) {
      definirCabe(false);
      return;
    }
    const medir = () => {
      // Quem tem o foco agora: a troca de modo pode tirar o elemento da tela.
      foco.current = document.activeElement;
      const largura = elemento.clientWidth;
      definirCabe((cabia) => largura >= (cabia ? aPartirDe - DECK_FOLGA_DA_LARGURA : aPartirDe));
    };
    medir();
    if (typeof ResizeObserver === "undefined") return;
    const observador = new ResizeObserver(medir);
    observador.observe(elemento);
    return () => observador.disconnect();
  }, [raiz, aPartirDe, foco]);
  return cabe;
}

/**
 * Onde o carrossel está: a opção vista (`index`, ou a que ele guarda) ou, depois
 * da última, o card de ação. O card de ação vale só para a opção e a contagem de
 * quando a pessoa chegou nele: a opção nova que entra, ou o `index` que muda por
 * fora, devolve o carrossel às opções.
 */
function useLugar({
  total,
  temAcao,
  index,
  defaultIndex,
  onIndexChange,
}: {
  total: number;
  temAcao: boolean;
  index: number | undefined;
  defaultIndex: number;
  onIndexChange: ((index: number) => void) | undefined;
}) {
  const [interno, definirInterno] = useState(defaultIndex);
  const [naAcao, definirNaAcao] = useState<{ atual: number; total: number; altura: number } | null>(null);
  const atual = Math.max(0, Math.min(total - 1, index ?? interno));
  const acaoValida = naAcao?.atual === atual && naAcao.total === total;
  if (naAcao !== null && !acaoValida) definirNaAcao(null);

  /** `altura` é a do card que sai: o de ação fica com ela, e as setas não fogem do dedo. */
  function irPara(destino: number, altura: number) {
    if (destino === total) {
      definirNaAcao({ atual, total, altura });
      return;
    }
    definirNaAcao(null);
    if (destino === atual) return;
    if (index === undefined) definirInterno(destino);
    onIndexChange?.(destino);
  }

  return {
    lugar: temAcao && (total === 0 || acaoValida) ? total : atual,
    ultimo: temAcao ? total : total - 1,
    altura: naAcao?.altura ?? 0,
    irPara,
  };
}

/** A faixa de cima do card: o selo do de hoje e a posição, que já está no nome do card e aqui é para quem vê. */
function FaixaDeCima({ selo, posicao }: Readonly<{ selo: string | undefined; posicao: string }>) {
  return (
    <div className="co-deck__top">
      {selo === undefined ? null : (
        <span className="co-deck__today">
          <Icon name="sun" size={16} />
          {selo}
        </span>
      )}
      <span className="co-deck__position" aria-hidden="true">
        {posicao}
      </span>
    </div>
  );
}

interface SetaProps {
  icone: "chevron-left" | "chevron-right";
  nome: string;
  ligada: boolean;
  aoTocar: () => void;
  aoTeclar: (evento: KeyboardEvent<HTMLElement>) => void;
}

/** Na ponta a seta fica `aria-disabled`, e não `disabled`, para o foco não cair fora da página. */
function Seta({ icone, nome, ligada, aoTocar, aoTeclar }: Readonly<SetaProps>) {
  return (
    <button
      type="button"
      className="co-deck__arrow"
      aria-label={nome}
      title={nome}
      aria-disabled={ligada ? undefined : true}
      onClick={ligada ? aoTocar : undefined}
      onKeyDown={aoTeclar}
    >
      <Icon name={icone} size={20} />
    </button>
  );
}

/**
 * Cards um de cada vez, que se trocam arrastando para os lados — o cardápio em
 * cards.
 *
 * O gesto nunca é o único caminho (WCAG 2.5.1 e 2.5.7): embaixo do card ficam
 * as duas setas, com o alvo de 44px e o limite de controle, e as setas do
 * teclado trocam de card com o foco nele ou nas setas. É o padrão de carrossel
 * do WAI-ARIA: a raiz é uma região com `aria-roledescription="carrossel"`, e
 * cada card é um grupo com `aria-roledescription="card"` e o nome da posição.
 *
 * - **O foco vai para o card novo** em toda troca feita pela pessoa: quem usa
 *   leitor de tela ouve "2 de 5, card" e já está dentro dele, e quem usa
 *   teclado continua com as setas dali.
 * - **O indicador de posição** marca a vaga cheia com um traço largo e cheio, e
 *   as vazias com um anel: forma diferente, e não só cor (ADR-005). Ele é
 *   desenho (`aria-hidden`); a posição falada é a do nome do card.
 * - **O arrasto** leva o card com o dedo, com um giro leve, e troca quando
 *   passa de `DECK_LIMIAR`; abaixo disso, o card volta. O toque que não anda
 *   `DECK_FOLGA` continua sendo toque no que está dentro do card. Na vertical,
 *   a página rola (`touch-action: pan-y`).
 * - **Com `prefers-reduced-motion`**, o card não se move nem gira com o dedo,
 *   e nada anima: o arrasto só decide, ao soltar, se troca.
 * - **Nas pontas** não dá a volta: a seta fica `aria-disabled`, e não
 *   `disabled`, para o foco não cair fora da página (como no `Pager`).
 * - **O card de ação** (`action`) vem depois do último e fica fora da contagem:
 *   as setas, o End e o arrasto chegam a ele, a posição e o indicador não o
 *   contam, e `onIndexChange` não é chamado, porque a opção vista não mudou.
 *   Quando o `index` ou o número de cards muda, o carrossel volta às opções.
 * - **Lado a lado** (`sideBySideFrom`): com largura, todos os cards aparecem, na
 *   ordem do documento, sem setas, sem arrasto e sem `hidden`; o foco anda pelo
 *   Tab. Deixa de ser carrossel, e o nome da região continua.
 * - Os cards fora da tela ficam montados e `hidden`: o que a pessoa escreveu
 *   num deles continua lá quando ela volta.
 */
export function Deck({
  label,
  children,
  index,
  defaultIndex = 0,
  onIndexChange,
  previousLabel = "Card anterior",
  nextLabel = "Próximo card",
  cardLabel = posicao,
  today,
  todayLabel = "Hoje",
  action,
  sideBySideFrom,
  className,
}: Readonly<DeckProps>) {
  const cards = Children.toArray(children);
  const total = cards.length;
  const { lugar, ultimo, altura, irPara } = useLugar({ total, temAcao: action !== undefined, index, defaultIndex, onIndexChange });

  const raiz = useRef<HTMLElement>(null);
  const focoAntes = useRef<Element | null>(null);
  const ladoALado = useLadoALado(raiz, sideBySideFrom, focoAntes);

  const refs = useRef<(HTMLDivElement | null)[]>([]);
  /** `base` é onde o card estava quando o dedo o pegou, no meio de uma volta. */
  const arrasto = useRef<{ id: number; x0: number; dx: number; base: number; ativo: boolean } | null>(null);
  const janela = useRef<HTMLDivElement>(null);
  /** Onde o dedo soltou o card que vai sair. */
  const solto = useRef<{ dx: number; giro: number } | null>(null);
  const arrastou = useRef(false);
  const [dx, definirDx] = useState(0);

  const classe = className ? `co-deck ${className}` : "co-deck";
  // O arrasto que a largura interrompeu não volta com o carrossel.
  if (ladoALado && dx !== 0) definirDx(0);
  const emMoldura = today !== undefined;

  function ir(destino: number, foco?: Element) {
    if (destino < 0 || destino > ultimo || destino === lugar) return;
    irPara(destino, refs.current[lugar]?.offsetHeight ?? 0);
    // O card novo já está montado (só `hidden`); o foco espera o React tirar o
    // `hidden` dele, no próximo quadro, porque um elemento escondido não foca.
    requestAnimationFrame(() => ((foco as HTMLElement | undefined) ?? refs.current[destino])?.focus());
  }

  // A troca é dos dois cards: o que sai segue de onde está, e o outro vem do
  // lado. Vale também para a posição que quem consome trocou.
  const estava = useRef(lugar);
  useLayoutEffect(() => {
    const [antes, largou] = [estava.current, solto.current];
    estava.current = lugar;
    solto.current = null;
    const [sai, entra] = [refs.current[antes], refs.current[lugar]];
    if (antes === lugar || ladoALado || !janela.current || !sai || !entra) return;
    trocarCard({ janela: janela.current, sai, entra, sentido: Math.sign(lugar - antes), solto: largou });
  }, [lugar, ladoALado]);

  // A largura mudou o modo com o foco aqui dentro: ele não cai fora da página.
  // Ao alargar, as setas somem, e o foco delas vai para o card atual; ao
  // estreitar, o card que tem o foco é o que fica na tela.
  const eraLadoALado = useRef(ladoALado);
  useLayoutEffect(() => {
    if (eraLadoALado.current === ladoALado) return;
    eraLadoALado.current = ladoALado;
    const foco = focoAntes.current;
    if (!foco) return;
    if (ladoALado) {
      if (foco.classList.contains("co-deck__arrow") && !foco.isConnected) refs.current[lugar]?.focus();
      return;
    }
    ir(refs.current.findIndex((card) => card?.contains(foco)), foco);
  });

  function aoTeclar(evento: KeyboardEvent<HTMLElement>) {
    switch (evento.key) {
      case "ArrowRight":
        evento.preventDefault();
        ir(lugar + 1);
        break;
      case "ArrowLeft":
        evento.preventDefault();
        ir(lugar - 1);
        break;
      case "Home":
        evento.preventDefault();
        ir(0);
        break;
      case "End":
        evento.preventDefault();
        ir(ultimo);
        break;
      default:
        break;
    }
  }

  /** No card, as setas são dele só quando o foco está NO card, e não num campo ou nas abas de dentro. */
  function aoTeclarNoCard(evento: KeyboardEvent<HTMLDivElement>) {
    if (evento.target !== evento.currentTarget) return;
    aoTeclar(evento);
  }

  function aoDescer(evento: PointerEvent<HTMLDivElement>) {
    if (evento.button !== 0 || ultimo < 1) return;
    arrasto.current = { id: evento.pointerId, x0: evento.clientX, dx: 0, base: 0, ativo: false };
    arrastou.current = false;
  }

  function aoMover(evento: PointerEvent<HTMLDivElement>) {
    const estado = arrasto.current;
    if (!estado || estado.id !== evento.pointerId) return;
    estado.dx = evento.clientX - estado.x0;
    if (!estado.ativo && Math.abs(estado.dx) >= DECK_FOLGA) {
      // Só agora o card captura o ponteiro: capturar na descida faria o toque
      // num botão dentro do card cair no card.
      estado.ativo = true;
      estado.base = pegarCard(evento.currentTarget);
      arrastou.current = true;
      evento.currentTarget.setPointerCapture?.(evento.pointerId);
    }
    if (estado.ativo) definirDx(estado.base + estado.dx);
  }

  function aoSoltar(evento: PointerEvent<HTMLDivElement>) {
    const estado = arrasto.current;
    if (!estado || estado.id !== evento.pointerId) return;
    arrasto.current = null;
    definirDx(0);
    if (!estado.ativo) return;
    // O clique que fecha o arrasto do mouse vem nesta mesma tarefa; o do dedo
    // não vem, e a trava engoliria o próximo Enter.
    setTimeout(() => {
      arrastou.current = false;
    });
    const visto = estado.base + estado.dx;
    solto.current = { dx: visto, giro: giroDoDeck(visto) };
    if (estado.dx <= -DECK_LIMIAR) ir(lugar + 1);
    else if (estado.dx >= DECK_LIMIAR) ir(lugar - 1);
    else solto.current = null;
  }

  function aoCancelar() {
    arrasto.current = null;
    definirDx(0);
  }

  /** O clique que fecha um arrasto não é toque no que está embaixo do dedo. */
  function aoClicar(evento: MouseEvent<HTMLDivElement>) {
    if (!arrastou.current) return;
    arrastou.current = false;
    evento.preventDefault();
    evento.stopPropagation();
  }

  /** O que todo card tem, opção ou ação. Lado a lado não há gesto nem tecla do carrossel. */
  function doCard(lugarDele: number) {
    const comum = {
      ref: (no: HTMLDivElement | null) => {
        refs.current[lugarDele] = no;
      },
      role: "group",
      "aria-roledescription": "card",
      tabIndex: -1,
      className: "co-deck__card",
    } as const;
    if (ladoALado) return comum;
    const naTela = lugarDele === lugar;
    const arrastando = naTela && dx !== 0;
    return {
      ...comum,
      hidden: !naTela,
      "data-dragging": arrastando ? "true" : undefined,
      style: {
        ...(arrastando ? { "--co-deck-dx": `${dx}px`, "--co-deck-tilt": `${giroDoDeck(dx)}deg` } : {}),
        ...(lugarDele === total && altura > 0 ? { minHeight: `${altura}px` } : {}),
      } as CSSProperties,
      onKeyDown: aoTeclarNoCard,
      onPointerDown: aoDescer,
      onPointerMove: aoMover,
      onPointerUp: aoSoltar,
      onPointerCancel: aoCancelar,
      onClickCapture: aoClicar,
    };
  }

  return (
    <section
      ref={raiz}
      className={classe}
      data-layout={ladoALado ? "side-by-side" : undefined}
      aria-roledescription={ladoALado ? undefined : "carrossel"}
      aria-label={label}
    >
      <div
        ref={janela}
        className="co-deck__viewport"
        style={ladoALado ? ({ "--co-deck-count": ultimo + 1 } as CSSProperties) : undefined}
      >
        {cards.map((card, indice) => {
          const hoje = indice === today;
          const nome = cardLabel(indice, total);
          return (
            <div
              // Os filhos do `Children.toArray` já vêm com chave estável.
              key={(card as { key?: string | null }).key ?? indice}
              {...doCard(indice)}
              aria-label={hoje ? `${nome}, ${todayLabel.toLocaleLowerCase("pt-BR")}` : nome}
              data-framed={emMoldura ? "true" : undefined}
              data-today={hoje ? "true" : undefined}
            >
              {emMoldura ? <FaixaDeCima selo={hoje ? todayLabel : undefined} posicao={posicao(indice, total)} /> : null}
              {card}
            </div>
          );
        })}
        {action ? (
          <div key="co-deck-action" {...doCard(total)} aria-label={action.label} data-action="true">
            {action.content}
          </div>
        ) : null}
      </div>

      {ultimo > 0 && !ladoALado ? (
        <div className="co-deck__controls">
          <Seta icone="chevron-left" nome={previousLabel} ligada={lugar > 0} aoTocar={() => ir(lugar - 1)} aoTeclar={aoTeclar} />
          <ol className="co-deck__dots" aria-hidden="true">
            {cards.map((card, indice) => (
              <li
                key={(card as { key?: string | null }).key ?? indice}
                className="co-deck__dot"
                data-current={indice === lugar ? "true" : undefined}
              />
            ))}
          </ol>
          <Seta icone="chevron-right" nome={nextLabel} ligada={lugar < ultimo} aoTocar={() => ir(lugar + 1)} aoTeclar={aoTeclar} />
        </div>
      ) : null}
    </section>
  );
}
