import type { CSSProperties, ElementType, HTMLAttributes } from "react";
import type { Space } from "./Stack";

export interface GridProps extends HTMLAttributes<HTMLElement> {
  as?: ElementType;
  /** Número de colunas iguais. Use `template` quando elas não forem iguais. */
  columns?: number;
  /** Trilhas explícitas, para colunas de larguras diferentes ("236px 1fr"). */
  template?: string;
  gap?: Space;
  /**
   * A coluna que nao couber inteira desce de fileira, e a ultima se enche.
   * `columns` passa a ser o maximo por fileira, e `template` nao vale. E o
   * caminho dos tres `MacroBar` compactos numa tela estreita ou com a letra
   * ampliada: sem ele, "Carboidrato" quebra no meio.
   */
  wrap?: boolean;
  align?: CSSProperties["alignItems"];
}

/**
 * Grade de trilhas iguais.
 *
 * `minmax(0, 1fr)` e nao `1fr`: o padrao de uma trilha de grade e `auto`, que
 * NAO encolhe abaixo do conteudo. Com `1fr` puro, um nome de alimento comprido
 * empurra a coluna e estoura a grade para fora da tela — e o defeito so
 * aparece com o dado real, nunca com "Lorem ipsum".
 */
export function Grid({
  as: Elemento = "div",
  columns = 2,
  template,
  gap = 12,
  wrap = false,
  align,
  className,
  style,
  children,
  ...resto
}: GridProps) {
  const classe = className ? `co-grid ${className}` : "co-grid";
  const espaco = `var(--co-space-${gap})`;
  const trilhas = wrap
    ? { display: "flex", flexWrap: "wrap", "--co-grid-columns": columns, "--co-grid-gap": espaco }
    : { display: "grid", gridTemplateColumns: template ?? `repeat(${columns}, minmax(0, 1fr))` };
  return (
    <Elemento
      className={classe}
      data-wrap={wrap ? "true" : undefined}
      style={{ ...trilhas, gap: espaco, alignItems: align, ...style } as CSSProperties}
      {...resto}
    >
      {children}
    </Elemento>
  );
}
