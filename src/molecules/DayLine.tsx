import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { HourChip } from "../atoms/HourChip";
import { Icon, type IconName } from "../atoms/Icon";
import { hourStyle, hourVars } from "../theme/hour";
import { milissegundos, movimentoReduzido, podeAnimar, tokenDeMovimento } from "./movimento";

/**
 * O efeito do intervalo até a próxima refeição na fatia desta: mais comida
 * aqui, menos, ou a porção padrão. O sinal é o TEXTO (`effectLabel`) com o
 * ícone (`trending-up`, `trending-down`, `minus`), nunca só a cor (ADR-005).
 */
export type DayLineEffect = "more" | "less" | "same";

export interface DayLineInterval {
  /** O tempo até a próxima, escrito: "3 h 30 min". */
  duration: string;
  /** Até onde: "até Almoço", "até a hora de dormir". */
  until: string;
  effect: DayLineEffect;
  /** O efeito em palavras: "mais comida aqui", "menos comida aqui", "porção padrão". */
  effectLabel: string;
}

export interface DayLineItem {
  /** A chave estável do item (o id da refeição): é ela que o `flip` segue quando a ordem muda. */
  key: string;
  /** O horário, `"HH:MM"`: o nome do hexágono e a cor do item. */
  time: string;
  /** O ícone do tipo, dentro do hexágono: `coffee`, `utensils`, `apple`; `moon` na hora de dormir. */
  icon?: IconName | undefined;
  /** O conteúdo do item, de quem usa: nome, tipo, fatia, kcal, a barra e o "Editar". */
  content: ReactNode;
  /** A faixa entre este item e o seguinte. O último (a hora de dormir) não tem. */
  interval?: DayLineInterval | undefined;
}

export interface DayLineProps {
  /** O nome da lista: "Refeições do dia". */
  label: string;
  /** Os itens, na ordem do dia. A linha não ordena nem calcula: a ordem e os textos chegam prontos. */
  items: readonly DayLineItem[];
  /**
   * `compact` encurta o item e a faixa, sem tirar nenhum texto, para 7 e 8
   * refeições. `auto` (o padrão) fica compacta a partir de 7 itens.
   */
  density?: "auto" | "regular" | "compact";
  /**
   * O item sob o ponteiro ou com o foco dentro (a `key`), e `null` quando sai:
   * é por aqui que quem usa acende o arco do mesmo item no `DayDial`
   * (`highlighted`). O item inteiro conta, o hexágono e o horário também.
   */
  onHighlight?: ((key: string | null) => void) | undefined;
  className?: string | undefined;
}

const ICONE_DO_EFEITO: Record<DayLineEffect, IconName> = {
  more: "trending-up",
  less: "trending-down",
  same: "minus",
};

/** A cor do item e a do seguinte, para o fio ir de uma à outra. Pela prop `style`, isto é, pelo CSSOM (ADR-024). */
function estiloDoItem(time: string, seguinte: string | undefined): CSSProperties {
  const proxima = seguinte === undefined ? undefined : hourVars(seguinte);
  return {
    ...hourStyle(time),
    ...(proxima ? { "--co-dayline-next-h": String(proxima.h), "--co-dayline-next-c": String(proxima.c) } : {}),
  } as CSSProperties;
}

/**
 * A linha do dia: as refeições em pé, cada uma com o hexágono da hora à
 * esquerda, ligado ao do item seguinte por um fio que passa da cor de um à do
 * outro (ADR-026).
 *
 * É uma lista ordenada (`<ol>`) com o nome que quem usa dá. Cada item tem o
 * `HourChip` (o hexágono no trilho, o horário no começo do cartão), o espaço
 * para o conteúdo e, entre um item e o seguinte, a faixa do intervalo
 * ("3 h 30 min até Almoço · mais comida aqui"). A 320 px nada rola de lado: o
 * conteúdo e a faixa quebram em linhas.
 *
 * Quando a ordem muda (um horário editado), cada item anda do lugar antigo ao
 * novo (`flip`, por `element.animate()`, só `transform`); com
 * `prefers-reduced-motion`, ele esmaece em 120 ms.
 */
export function DayLine({ label, items, density = "auto", onHighlight, className }: DayLineProps) {
  const lista = useRef<HTMLOListElement>(null);
  const antes = useRef<{ ordem: string; topos: Map<string, number> } | null>(null);
  const compacta = density === "compact" || (density === "auto" && items.length >= 7);
  const ordem = items.map((item) => item.key).join("\u0000");

  useLayoutEffect(() => {
    const ol = lista.current;
    if (!ol) return;
    const base = ol.getBoundingClientRect().top;
    const topos = new Map<string, number>();
    for (const li of ol.querySelectorAll<HTMLLIElement>(":scope > .co-dayline__item")) {
      topos.set(li.dataset["key"] ?? "", li.getBoundingClientRect().top - base);
    }
    const anterior = antes.current;
    antes.current = { ordem, topos };
    // Só a troca de ORDEM anima: um texto que cresce empurra os de baixo, e
    // isso não é movimento que a pessoa pediu.
    if (!anterior || anterior.ordem === ordem) return;
    const reduzido = movimentoReduzido();
    for (const li of ol.querySelectorAll<HTMLLIElement>(":scope > .co-dayline__item")) {
      const chave = li.dataset["key"] ?? "";
      const de = anterior.topos.get(chave);
      const para = topos.get(chave);
      if (!podeAnimar(li)) continue;
      if (reduzido) {
        if (de === undefined || de !== para) {
          li.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: milissegundos(li, "--co-duration-reduced"),
            easing: tokenDeMovimento(li, "--co-ease-settle"),
          });
        }
        continue;
      }
      if (de === undefined || para === undefined || de === para) continue;
      li.animate([{ transform: `translateY(${de - para}px)` }, { transform: "none" }], {
        duration: milissegundos(li, "--co-duration-base"),
        easing: tokenDeMovimento(li, "--co-ease-move"),
      });
    }
  });

  const classe = className ? `co-dayline ${className}` : "co-dayline";
  return (
    <ol ref={lista} className={classe} aria-label={label} data-density={compacta ? "compact" : "regular"}>
      {items.map((item, i) => {
        const seguinte = items[i + 1];
        return (
          <li
            key={item.key}
            data-key={item.key}
            className="co-dayline__item"
            data-last={seguinte === undefined ? "true" : undefined}
            style={estiloDoItem(item.time, seguinte?.time)}
            onPointerEnter={onHighlight ? () => onHighlight(item.key) : undefined}
            onPointerLeave={onHighlight ? () => onHighlight(null) : undefined}
            onFocus={onHighlight ? () => onHighlight(item.key) : undefined}
            onBlur={
              onHighlight
                ? (evento) => {
                    // O foco que anda dentro do item (do "Editar" a outro
                    // controle do mesmo item) não apaga o destaque.
                    if (!evento.currentTarget.contains(evento.relatedTarget as Node | null)) onHighlight(null);
                  }
                : undefined
            }
          >
            <span className="co-dayline__card" aria-hidden="true" />
            <HourChip time={item.time} icon={item.icon} size="sm" className="co-dayline__chip" />
            <div className="co-dayline__content">{item.content}</div>
            {seguinte === undefined ? null : <span className="co-dayline__wire" aria-hidden="true" />}
            {item.interval ? (
              <p className="co-dayline__gap">
                <span className="co-dayline__duration">{item.interval.duration}</span>{" "}
                <span className="co-dayline__until">{item.interval.until}</span>{" "}
                <span className="co-dayline__effect" data-effect={item.interval.effect}>
                  <Icon name={ICONE_DO_EFEITO[item.interval.effect]} size={18} />
                  <span>{item.interval.effectLabel}</span>
                </span>
              </p>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
