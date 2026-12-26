import { afterEach, beforeEach, vi } from "vitest";

/**
 * O layout e o relógio das animações, simulados: o happy-dom não pinta, não
 * mede e não deixa parar uma animação no meio. Cada `animate` vira um `Pedido`,
 * com o progresso que o teste escolher.
 */
export interface Pedido {
  alvo: Element;
  quadros: Keyframe[];
  opcoes: KeyframeAnimationOptions;
  progresso: number;
  cancelada: boolean;
  onfinish: (() => void) | null;
}

export interface Relogio {
  pedidos: Pedido[];
  /** A caixa de cada elemento. Troque para medir outra coisa. */
  caixa: (elemento: Element) => DOMRect;
  de: (seletor: string) => Pedido[];
  terminar: (...quais: Pedido[]) => void;
}

const TELA = new DOMRect(0, 0, 390, 60);

export function comRelogio(): Relogio {
  const proto = Element.prototype;
  const original = { animate: proto.animate, caixa: proto.getBoundingClientRect };
  const relogio: Relogio = {
    pedidos: [],
    caixa: () => TELA,
    de: (seletor) => relogio.pedidos.filter((p) => p.alvo.matches(seletor)),
    terminar: (...quais) => {
      for (const pedido of quais) pedido.onfinish?.();
    },
  };
  beforeEach(() => {
    relogio.pedidos = [];
    relogio.caixa = () => TELA;
    proto.animate = function (this: Element, quadros: unknown, opcoes: unknown) {
      const pedido: Pedido = {
        alvo: this,
        quadros: quadros as Keyframe[],
        opcoes: opcoes as KeyframeAnimationOptions,
        progresso: 0,
        cancelada: false,
        onfinish: null,
      };
      relogio.pedidos.push(pedido);
      return Object.assign(pedido, {
        effect: { getComputedTiming: () => ({ progress: pedido.progresso }) },
        cancel: () => {
          pedido.cancelada = true;
        },
      }) as unknown as Animation;
    };
    proto.getBoundingClientRect = function (this: Element) {
      return relogio.caixa(this);
    };
  });
  afterEach(() => {
    proto.animate = original.animate;
    proto.getBoundingClientRect = original.caixa;
    vi.restoreAllMocks();
  });
  return relogio;
}

/** A pessoa pediu menos movimento. */
export const menosMovimento = () =>
  vi.spyOn(window, "matchMedia").mockImplementation(
    (media) =>
      ({
        matches: media.includes("reduced-motion"),
        media,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }) as unknown as MediaQueryList,
  );
