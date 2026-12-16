import { hourStyle } from "../theme/hour";
import { Icon, type IconName } from "./Icon";

/**
 * O hexágono da hora: o horário de uma refeição, ao lado de um hexágono na cor
 * daquela hora (ADR-026).
 *
 * O horário é o NOME: um `<time datetime="HH:MM">`, em Sofia Sans Extra
 * Condensed com `tabular-nums`, na tinta da hora (`--co-hora-ink`, 4,5:1 sobre
 * os fundos a todo minuto). O hexágono é desenho (`aria-hidden`), no
 * `--co-hora-mark` (3:1 sobre os fundos a todo minuto), com o ícone do tipo
 * dentro, se houver. O tipo em si é texto de quem usa: o ícone não é o único
 * sinal.
 *
 * Não é botão. Quem edita o horário é o "Editar" de quem usa.
 *
 * A cor da hora vai pela prop `style` do React, que escreve as duas
 * propriedades (`--co-hora-h`, `--co-hora-c`) pelo CSSOM (ADR-024). Quando o
 * horário muda, a cor desliza em 260 ms (`--co-ease-move`), e esmaece em
 * 120 ms com `prefers-reduced-motion`.
 */
export interface HourChipProps {
  /** O horário, `"HH:MM"` (00:00 a 23:59). Hora que não existe é `RangeError`, alto. */
  time: string;
  /** O ícone do tipo, dentro do hexágono: `coffee` (café), `utensils` (principal), `apple` (lanche), `moon` (dormir). */
  icon?: IconName | undefined;
  /** `sm` é o da linha do dia; `md`, o do cartão de uma refeição. */
  size?: "sm" | "md";
  className?: string | undefined;
}

/** O hexágono de topo pontudo, na caixa de 28 × 32 (a coluna de basalto em pé). */
const HEXAGONO = "14,0.75 27.25,8.4 27.25,23.6 14,31.25 0.75,23.6 0.75,8.4";

export function HourChip({ time, icon, size = "sm", className }: HourChipProps) {
  const hora = time.trim();
  // `hourStyle` valida: "25:00" é RangeError aqui, e não um horário errado em
  // silêncio no `datetime`.
  const estilo = hourStyle(hora);
  const classe = className ? `co-hour-chip ${className}` : "co-hour-chip";
  return (
    <span className={classe} data-size={size} style={estilo}>
      <span className="co-hour-chip__mark" aria-hidden="true">
        <svg className="co-hour-chip__hex" viewBox="0 0 28 32" focusable="false">
          <polygon className="co-hour-chip__shape" points={HEXAGONO} />
        </svg>
        {icon ? <Icon name={icon} size={size === "md" ? 20 : 16} className="co-hour-chip__icon" /> : null}
      </span>
      <time className="co-hour-chip__time" dateTime={hora}>
        {hora}
      </time>
    </span>
  );
}
