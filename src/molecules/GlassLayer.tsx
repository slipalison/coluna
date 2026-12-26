import { useCallback, useLayoutEffect, useRef, useState, type FocusEvent, type MouseEvent, type ReactNode } from "react";
import type { IconName } from "../atoms/Icon";
import { moverCapsula } from "./vidro-capsula";
import { vigiarVidro, type Vigia } from "./vidro-vigia";

/** Onde a camada de vidro fica: a mesma escolha da `TabBar`. */
export type GlassPosition = "fixed" | "absolute" | "static";

/**
 * A ação da tela, no botão de vidro ao lado da cápsula: uma por tela. É a
 * mesma que, no desktop, vai para o `ScreenHeader screenAction`.
 */
export interface ScreenAction {
  /** O nome inteiro ("Criar receita à mão"): é o que o leitor de tela diz. */
  label: string;
  /**
   * O rótulo à vista, curto ("Criar"). Precisa estar escrito dentro de
   * `label`, para quem comanda por voz dizer o que lê (WCAG 2.5.3). Sem ele, o
   * rótulo à vista é o `label`.
   */
  shortLabel?: string | undefined;
  /** O ícone, da família dos cheios (`fill-plus`, `fill-sparkles`). */
  icon: IconName;
  onClick: () => void;
}

interface GlassLayerProps {
  /** Só a cápsula encolhe; a barra de tarefa fica do mesmo tamanho. */
  shrinks: boolean;
  /** O que está escrito na camada: muda, e ela se mede e se amostra de novo. */
  signature: string;
  /** A aba atual: muda, e a cápsula abre. */
  current?: string | undefined;
  solid: boolean;
  position: GlassPosition;
  className?: string | undefined;
  children: ReactNode;
}

/** Quanto um toque pode demorar até virar clique, em ms (o toque emula o mouse depois). */
const DO_TOQUE_AO_CLIQUE = 700;
/**
 * Depois do toque que abre, quanto dura o toque duplo, em ms: a abertura leva
 * 420, e um segundo toque dentro dela cai na aba que acabou de chegar ali.
 */
const DO_TOQUE_DUPLO = 420;

/** A aba atual, encolhida, é a única que se toca: quem a toca quer ver as outras. */
const naAbaAtual = (alvo: EventTarget) =>
  alvo instanceof Element && alvo.closest('.co-capsule__item[aria-current="page"]') !== null;

/**
 * A camada de baixo, de vidro: o que há em comum entre a cápsula e a barra de
 * tarefa (ADR-030). Não é exportada: quem consome usa a `TabBar
 * variant="glass"` ou a `TaskBar`.
 *
 * A raiz é `.co-glass-layer`, o marcador estável que a guarda de UX do Basalto
 * procura, e as duas classes de medida (`--probe-ink`, `--probe-icon`) são
 * ligadas nela.
 */
export function GlassLayer({
  shrinks,
  signature,
  current,
  solid,
  position,
  className,
  children,
}: Readonly<GlassLayerProps>) {
  const camada = useRef<HTMLDivElement>(null);
  const vigia = useRef<Vigia | null>(null);
  const [encolhida, encolher] = useState(false);
  const [rolada, sairDoTopo] = useState(false);
  /** O toque em curso, e se ele começou com a cápsula encolhida. */
  const toque = useRef<{ encolhida: boolean } | null>(null);
  /** Quando um toque abriu a encolhida. */
  const abriuEm = useRef(Number.NEGATIVE_INFINITY);
  const comTeclado = useRef(false);

  // O que está escrito mudou, ou a camada virou sólida: a MESMA vigia mede e
  // amostra de novo, antes da pintura. Remontá-la a cada troca de rótulo zerava
  // a direção da rolagem e tirava a reserva da tela no meio do caminho. Vem
  // antes do efeito que a cria, e por isso não mede duas vezes ao montar.
  useLayoutEffect(() => {
    vigia.current?.trocou();
  }, [signature, solid]);

  // Antes da pintura: o primeiro quadro já sai com a tinta certa.
  useLayoutEffect(() => {
    if (camada.current === null) return;
    const nova = vigiarVidro(camada.current, {
      // Com o foco do teclado dentro, ela não encolhe: a aba em foco sumiria.
      aoEncolher: (e) => encolher(shrinks && e && !comTeclado.current),
      aoSairDoTopo: sairDoTopo,
    });
    vigia.current = nova;
    return () => {
      vigia.current = null;
      nova.parar();
    };
  }, [shrinks]);

  useLayoutEffect(() => {
    encolher(false);
    vigia.current?.mudou();
  }, [current]);

  // Primeiro o movimento: a amostra lê o fundo em mais de cem pontos, e no mesmo
  // quadro do toque ela atrasava a largada. Com a cápsula a caminho, a vigia a
  // deixa para a chegada; até lá, o véu garante a leitura com a tinta que há.
  const estava = useRef(encolhida);
  useLayoutEffect(() => {
    if (estava.current === encolhida || camada.current === null) return;
    estava.current = encolhida;
    moverCapsula(camada.current);
    if (!encolhida) vigia.current?.mudou();
  }, [encolhida]);

  const abrir = useCallback(() => encolher(false), []);

  const comecarToque = () => {
    const este = { encolhida };
    toque.current = este;
    setTimeout(() => {
      if (toque.current === este) toque.current = null;
    }, DO_TOQUE_AO_CLIQUE);
  };

  /**
   * O primeiro toque na encolhida SÓ a abre, e o segundo de um toque duplo não
   * faz nada. Barrados na captura, antes do clique da aba. Sem ponteiro (o leitor de tela), só a aba atual abre: quem
   * escolheu outra pela lista do leitor quer ir até ela.
   */
  const barrarOPrimeiroToque = (evento: MouseEvent) => {
    const doPonteiro = toque.current;
    toque.current = null;
    const estava = doPonteiro === null ? encolhida : doPonteiro.encolhida;
    const naCapsula = evento.target instanceof Element && evento.target.closest(".co-capsule") !== null;
    if (!naCapsula || (doPonteiro === null && !naAbaAtual(evento.target))) return;
    const repetido = doPonteiro !== null && performance.now() - abriuEm.current < DO_TOQUE_DUPLO;
    if (!estava && !repetido) return;
    evento.preventDefault();
    evento.stopPropagation();
    if (!estava) return;
    abriuEm.current = performance.now();
    abrir();
  };

  const focou = () => {
    // O foco que vem do próprio toque não é o teclado: quem abre é o clique.
    if (toque.current !== null) return;
    comTeclado.current = true;
    abrir();
  };
  const desfocou = (evento: FocusEvent) => {
    if (!evento.currentTarget.contains(evento.relatedTarget)) comTeclado.current = false;
  };

  const classe = className ? `co-glass-layer ${className}` : "co-glass-layer";
  return (
    <>
      {position === "static" ? null : (
        <div
          className="co-glass-edge"
          aria-hidden="true"
          data-position={position === "fixed" ? undefined : position}
          data-scrolled={rolada ? "true" : undefined}
        />
      )}
      <div
        ref={camada}
        className={classe}
        data-position={position === "fixed" ? undefined : position}
        data-solid={solid ? "true" : undefined}
        data-compact={encolhida ? "true" : undefined}
        onPointerDownCapture={comecarToque}
        onClickCapture={barrarOPrimeiroToque}
        onFocusCapture={focou}
        onBlurCapture={desfocou}
      >
        {children}
      </div>
    </>
  );
}
