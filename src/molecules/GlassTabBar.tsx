import { useLayoutEffect, useRef, type MouseEvent, type PointerEvent } from "react";
import { Icon } from "../atoms/Icon";
import { GlassLayer, type GlassPosition, type ScreenAction } from "./GlassLayer";
import type { TabItem } from "./TabBar";
import { deslizar, LIMIAR_DO_ARRASTO, lugarDa, pegar, pilulaNoCaminho, seguirODedo, soltar, type Arrastada, type Lugar } from "./vidro-arrasto";

interface GlassTabBarProps<T extends string> {
  label: string;
  items: readonly TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  position: GlassPosition;
  solid: boolean;
  action?: ScreenAction | undefined;
  className?: string | undefined;
}

/** O ícone cheio de 24px e o rótulo de 11px, sobre o halo dos dois. */
export function GlassInk({ icon, label }: Readonly<{ icon: TabItem<string>["icon"]; label: string }>) {
  return (
    <span className="co-glass-ink">
      <Icon name={icon} size={24} />
      <span className="co-glass-label">{label}</span>
    </span>
  );
}

interface Arrasto {
  ponteiro: number;
  inicio: number;
  onde: Arrastada | null;
}

/**
 * A cápsula de vidro e a ação da tela ao lado (ADR-030): é o que a `TabBar`
 * desenha com `variant="glass"`.
 *
 * Os destinos são botões comuns, todos no Tab, sem `tabindex` móvel. O arrasto
 * é um atalho do toque, que continua valendo (WCAG 2.5.7).
 */
export function GlassTabBar<T extends string>({
  label,
  items,
  value,
  onChange,
  position,
  solid,
  action,
  className,
}: Readonly<GlassTabBarProps<T>>) {
  const capsula = useRef<HTMLElement>(null);
  const arrasto = useRef<Arrasto | null>(null);
  const arrastou = useRef(false);
  /** Onde o dedo largou a pílula, quando a troca vem de um arrasto. */
  const largada = useRef<Lugar | null>(null);
  const anterior = useRef<T | null>(null);
  const ativa = items.findIndex((item) => item.value === value);

  const encolhida = () => capsula.current?.closest('[data-compact="true"]') != null;

  useLayoutEffect(() => {
    const cap = capsula.current;
    const antes = items.findIndex((item) => item.value === anterior.current);
    const largou = largada.current;
    anterior.current = value;
    largada.current = null;
    // Encolhida, só a aba nova está à vista: quem anda é a cápsula, que abre.
    if (cap === null || encolhida()) return;
    const aba = cap.querySelectorAll<HTMLElement>(".co-capsule__item")[antes];
    // Interrompida, a pílula parte de onde está, e não da aba de que saiu.
    const de = largou ?? pilulaNoCaminho(cap) ?? (aba ? lugarDa(aba) : null);
    if (de) deslizar(cap, de);
    // A troca é do valor: a lista de abas nova não move a pílula.
  }, [value]);

  const desceu = (evento: PointerEvent) => {
    arrastou.current = false;
    if (evento.button > 0 || ativa < 0 || encolhida()) return;
    arrasto.current = { ponteiro: evento.pointerId, inicio: evento.clientX, onde: null };
  };

  const moveu = (evento: PointerEvent) => {
    const este = arrasto.current;
    const cap = capsula.current;
    if (este?.ponteiro !== evento.pointerId || cap === null) return;
    if (este.onde === null && Math.abs(evento.clientX - este.inicio) < LIMIAR_DO_ARRASTO) return;
    if (este.onde === null) {
      cap.setPointerCapture?.(evento.pointerId);
      este.onde = pegar(cap, ativa, evento.clientX);
      return;
    }
    este.onde = seguirODedo(cap, ativa, evento.clientX);
  };

  /** Soltar escolhe a aba sob a pílula; o gesto que o navegador tomou para rolar, não. */
  const terminar = (evento: PointerEvent, escolhe: boolean) => {
    const este = arrasto.current;
    const cap = capsula.current;
    if (este?.ponteiro !== evento.pointerId || cap === null) return;
    arrasto.current = null;
    if (este.onde === null) return;
    arrastou.current = true;
    soltar(cap);
    const destino = items[este.onde.indice];
    if (!escolhe || destino === undefined || destino.value === value) {
      deslizar(cap, este.onde);
      return;
    }
    largada.current = este.onde;
    onChange(destino.value);
  };

  /** O fim de um arrasto não é um toque. */
  const clicou = (evento: MouseEvent) => {
    if (!arrastou.current) return;
    arrastou.current = false;
    evento.preventDefault();
    evento.stopPropagation();
  };

  return (
    <GlassLayer
      shrinks
      signature={[...items.map((item) => item.label), action?.label ?? ""].join("|")}
      current={value}
      solid={solid}
      position={position}
      className={className}
    >
      <nav
        ref={capsula}
        className="co-glass co-capsule"
        aria-label={label}
        onPointerDown={desceu}
        onPointerMove={moveu}
        onPointerUp={(evento) => terminar(evento, true)}
        onPointerCancel={(evento) => terminar(evento, false)}
        onClickCapture={clicou}
      >
        {items.map((item) => {
          const atual = item.value === value;
          return (
            <button
              key={item.value}
              type="button"
              className="co-glass-item co-capsule__item"
              aria-current={atual ? "page" : undefined}
              onClick={() => onChange(item.value)}
            >
              {atual ? <span className="co-capsule__pill" aria-hidden="true" /> : null}
              <GlassInk icon={item.icon} label={item.label} />
            </button>
          );
        })}
      </nav>
      {action === undefined ? null : (
        // A `key` é o nome: a ação de outra tela é outro botão, e se arma antes
        // de aceitar o toque (ADR-013, adendo 1.8.1).
        <button
          key={action.label}
          type="button"
          className="co-glass co-glass-item co-glass-action"
          aria-label={action.label}
          onClick={action.onClick}
        >
          <GlassInk icon={action.icon} label={action.shortLabel ?? action.label} />
        </button>
      )}
    </GlassLayer>
  );
}
