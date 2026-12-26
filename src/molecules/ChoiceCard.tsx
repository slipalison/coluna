import type { ReactNode } from "react";
import { HexIcon } from "../atoms/HexIcon";
import { Icon, type IconName } from "../atoms/Icon";
import { Text } from "../atoms/Text";
import { hourStyle } from "../theme/hour";

export interface ChoiceCardProps {
  /** O nome da opção: "Perder peso", "refeições". */
  title: ReactNode;
  /** A frase que explica a opção, embaixo do nome. */
  description?: ReactNode;
  /** O ícone no hexágono, à esquerda. É desenho: o nome da opção já diz. */
  icon?: IconName;
  /** A hora da opção (`"12:30"`), para o hexágono levar a cor dela. Cor de lugar, como no `hourStyle`. */
  hour?: string | undefined;
  /**
   * O número da opção, grande: "3", "−0,5 kg". No grupo em fileira
   * (`layout="tiles"`) ele vai em cima do nome, e o conjunto se lê "3 refeições".
   */
  figure?: ReactNode;
  selected: boolean;
  onSelect: () => void;
  /**
   * Por que a opção não está disponível. Presente, ela não se marca, continua
   * recebendo o foco e mostra o motivo no lugar da `description`.
   */
  unavailable?: string | undefined;
  className?: string | undefined;
}

/**
 * A opção de uma escolha única que merece mais que uma linha: o objetivo, o
 * ritmo, o estilo, quantas refeições por dia (ADR-033).
 *
 * Mora num `RadioGroup` com `layout="cards"` (uma embaixo da outra) ou
 * `layout="tiles"` (em fileira, com o número grande); é ele que dá o nome, o
 * Tab único e as setas. Marcada, ela muda de contorno, de fundo e ganha o
 * visto: a cor nunca é o único sinal (ADR-005), e nada muda de tamanho.
 */
export function ChoiceCard({
  title,
  description,
  icon,
  hour,
  figure,
  selected,
  onSelect,
  unavailable,
  className,
}: Readonly<ChoiceCardProps>) {
  const classe = className ? `co-choice ${className}` : "co-choice";
  // Texto vazio não explica nada, e por isso não desliga.
  const motivo = unavailable || undefined;
  const frase = motivo ?? description;
  return (
    <button
      type="button"
      role="radio"
      className={classe}
      aria-checked={selected}
      aria-disabled={motivo === undefined ? undefined : true}
      // A cor vai pela prop `style` (CSSOM): o atributo de marcação a CSP recusaria.
      style={hour === undefined ? undefined : hourStyle(hour)}
      onClick={motivo === undefined ? onSelect : undefined}
    >
      {icon === undefined ? null : <HexIcon icon={icon} tone={hour === undefined ? "neutral" : "hora"} />}
      {figure === undefined ? null : <span className="co-choice__figure">{figure} </span>}
      <span className="co-choice__body">
        <span className="co-choice__title">{title}</span>
        {frase === undefined ? null : (
          <Text as="span" variant="footnote" tone="secondary" className="co-choice__text">
            {frase}
          </Text>
        )}
      </span>
      <span className="co-choice__mark" aria-hidden="true">
        <Icon name="check" size={13} strokeWidth={3} />
      </span>
    </button>
  );
}
