import { useLayoutEffect, useRef, type FocusEvent, type KeyboardEvent } from "react";
import { Group, type GroupProps } from "./Group";

export interface RadioGroupProps extends Omit<GroupProps, "role" | "ref"> {
  /**
   * O que as setas fazem além de levar o foco.
   *
   * - `"select"` (o padrão, e o do grupo de rádio): a opção que recebe o foco é
   *   marcada, com o `onClick` da linha.
   * - `"focus"`: as setas só andam, e o Espaço ou o Enter marcam. É para a lista
   *   em que escolher já faz a ação (fecha a folha, grava): ali, andar pelas
   *   opções não pode agir sozinho (WCAG 3.2.2).
   */
  arrows?: "select" | "focus";
}

const RADIO = '[role="radio"]';

/** O passo de cada seta: a próxima opção ou a anterior. */
const PASSO: Readonly<Record<string, number>> = {
  ArrowDown: 1,
  ArrowRight: 1,
  ArrowUp: -1,
  ArrowLeft: -1,
};

/** Para onde a tecla leva: as setas dão a volta, Home é a primeira e End a última. */
function destino(tecla: string, atual: number, total: number): number | undefined {
  if (tecla === "Home") return 0;
  if (tecla === "End") return total - 1;
  const passo = PASSO[tecla];
  return passo === undefined ? undefined : (atual + passo + total) % total;
}

const opcoes = (caixa: Element) => Array.from(caixa.querySelectorAll<HTMLElement>(RADIO));
const indisponivel = (opcao: Element) => opcao.getAttribute("aria-disabled") === "true";
const marcada = (opcao: Element) => opcao.getAttribute("aria-checked") === "true";

/**
 * Deixa uma parada de Tab só: a opção com o foco; sem foco no grupo, a marcada;
 * sem marcada, a primeira que se pode escolher. Nada é marcado aqui.
 */
function acertarParada(caixa: Element, foco: EventTarget | null) {
  const lista = opcoes(caixa);
  const parada =
    lista.find((opcao) => opcao === foco) ??
    lista.find(marcada) ??
    lista.find((opcao) => !indisponivel(opcao)) ??
    lista[0];
  for (const opcao of lista) opcao.tabIndex = opcao === parada ? 0 : -1;
}

/**
 * O grupo de escolha única: um `Group` com `role="radiogroup"` cujas linhas
 * (`ListRow` com `mark="single"`) andam pelo teclado como o padrão do
 * WAI-ARIA pede: um Tab só para o grupo, setas com volta, Home e End
 * (adendo do ADR-007).
 *
 * Sem escolha, nada se marca sozinho: o Tab entra na primeira opção que se pode
 * escolher e para ali. A indisponível (`unavailable`) recebe o foco pelas
 * setas, para o motivo ser ouvido, e não é marcada.
 *
 * O nome é obrigatório: `label` (à vista) ou `aria-label`.
 */
export function RadioGroup({
  arrows = "select",
  inset = "mark",
  onKeyDown,
  onFocus,
  onBlur,
  ...resto
}: Readonly<RadioGroupProps>) {
  const caixa = useRef<HTMLElement>(null);

  // A cada render, e não uma vez: o `Group` troca de elemento quando a nota ou o
  // erro aparece num grupo sem rótulo. O observador cobre a linha que muda
  // sozinha, sem este componente renderizar.
  useLayoutEffect(() => {
    const elemento = caixa.current;
    if (!elemento) return;
    const acertar = () => acertarParada(elemento, elemento.ownerDocument.activeElement);
    acertar();
    const vigia = new MutationObserver(acertar);
    vigia.observe(elemento, { subtree: true, childList: true, attributeFilter: ["aria-checked", "aria-disabled"] });
    return () => vigia.disconnect();
  });

  function aoTeclar(evento: KeyboardEvent<HTMLElement>) {
    onKeyDown?.(evento);
    // Alt, Ctrl e Meta com seta são do navegador (voltar, avançar).
    if (evento.defaultPrevented || evento.altKey || evento.ctrlKey || evento.metaKey) return;
    const lista = opcoes(evento.currentTarget);
    const atual = lista.indexOf(evento.target as HTMLElement);
    if (atual === -1) return;
    const proxima = lista[destino(evento.key, atual, lista.length) ?? -1];
    if (!proxima) return;
    evento.preventDefault();
    proxima.focus();
    // Marcar de novo a marcada repetiria a ação dela.
    if (arrows === "select" && !indisponivel(proxima) && !marcada(proxima)) proxima.click();
  }

  return (
    <Group
      {...resto}
      ref={caixa}
      role="radiogroup"
      inset={inset}
      onKeyDown={aoTeclar}
      onFocus={(evento: FocusEvent<HTMLElement>) => {
        onFocus?.(evento);
        acertarParada(evento.currentTarget, evento.target);
      }}
      onBlur={(evento: FocusEvent<HTMLElement>) => {
        onBlur?.(evento);
        acertarParada(evento.currentTarget, evento.relatedTarget);
      }}
    />
  );
}
