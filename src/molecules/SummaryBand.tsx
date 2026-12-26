import { useRef, type ReactNode } from "react";
import { useAlturaPresa } from "./altura-presa";

export interface SummaryBandProps {
  /** O que a faixa resume: "A sua meta". É o nome da região. */
  label: string;
  /** O resumo: um número (`Roll`, `Stat`), a divisão dos macros, uma `StatusLine`. */
  children: ReactNode;
  className?: string | undefined;
}

/**
 * A faixa de resumo presa no topo: o número que muda enquanto a pessoa mexe nas
 * opções embaixo dele, sempre à vista (ADR-033).
 *
 * Vai antes do que ela resume, como irmã, no mesmo elemento que rola com a
 * página. O foco que chega pelo teclado a um controle de baixo para depois dela,
 * e nunca coberto. Com a letra ampliada, se passar de 35% da altura da janela,
 * ela deixa de ficar presa e rola com o resto.
 */
export function SummaryBand({ label, children, className }: Readonly<SummaryBandProps>) {
  const faixa = useRef<HTMLElement>(null);
  useAlturaPresa(faixa, "--co-band-height");
  return (
    <section ref={faixa} className={className ? `co-summary-band ${className}` : "co-summary-band"} aria-label={label}>
      {children}
    </section>
  );
}
