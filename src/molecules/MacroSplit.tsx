import type { CSSProperties, ReactNode } from "react";
import { PLATE_PATTERN } from "./plate-pattern";

export interface MacroSplitProps {
  /** Os gramas de cada macro. A faixa reparte pela ENERGIA (4, 4 e 9 kcal por grama). */
  protein: number;
  carb: number;
  fat: number;
  /** Os nomes, no idioma do app. O carboidrato pode ser "Carb. líquido". */
  labels?: { protein: string; carb: string; fat: string };
  /** A unidade escrita depois dos gramas. */
  unit?: string;
  /** O nome da lista, para o leitor de tela: "Como a meta se reparte". */
  label?: string;
  /**
   * Como o número se escreve; o padrão é o inteiro em pt-BR. Para o número
   * rolar quando muda: `(gramas) => <Roll value={gramas} />` (adendo do ADR-028).
   */
  format?: (gramas: number) => ReactNode;
  className?: string | undefined;
}

const KCAL_POR_GRAMA = { protein: 4, carb: 4, fat: 9 } as const;
const ORDEM = ["protein", "carb", "fat"] as const;
const NOMES = { protein: "Proteína", carb: "Carboidrato", fat: "Gordura" } as const;
const inteiro = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

/**
 * A barra de divisão dos macros da meta: UMA faixa, em três partes
 * proporcionais à energia de cada macro, com a legenda e os gramas em texto
 * embaixo (ADR-027).
 *
 * Não é a `MacroBar`, que é uma barra por macro, contra o alvo dela. Esta diz
 * como a meta do dia se reparte, e o que se lê é a legenda: o nome e os gramas
 * de cada macro, em HTML. A faixa é desenho e sai `aria-hidden`; cada parte tem
 * o padrão do grupo no prato (`plate-pattern.ts`), o mesmo da amostra da
 * legenda, para ligar a parte ao nome sem depender da cor (ADR-005).
 *
 * A largura de cada parte vai numa propriedade personalizada pelo CSSOM (a
 * prop `style` do React), e o `grid-template-columns` da folha a lê: nada de
 * estilo injetado (ADR-024).
 */
export function MacroSplit({
  protein,
  carb,
  fat,
  labels = NOMES,
  unit = "g",
  label,
  format = (gramas: number) => inteiro.format(gramas),
  className,
}: Readonly<MacroSplitProps>) {
  const gramas = { protein, carb, fat };
  const kcal = (macro: (typeof ORDEM)[number]) => Math.max(0, gramas[macro]) * KCAL_POR_GRAMA[macro];
  const total = ORDEM.reduce((soma, macro) => soma + kcal(macro), 0);
  // Sem energia nenhuma, as três partes ficam iguais: a faixa não some.
  const fracao = (macro: (typeof ORDEM)[number]) => (total > 0 ? kcal(macro) / total : 1 / 3);
  const larguras = {
    "--co-split-protein": `${fracao("protein")}fr`,
    "--co-split-carb": `${fracao("carb")}fr`,
    "--co-split-fat": `${fracao("fat")}fr`,
  } as CSSProperties;
  const classe = className ? `co-macro-split ${className}` : "co-macro-split";
  return (
    <div className={classe}>
      <div className="co-macro-split__bar" aria-hidden="true" style={larguras}>
        {ORDEM.map((macro) => (
          <span
            key={macro}
            className="co-macro-split__part"
            data-tone={macro}
            data-pattern={PLATE_PATTERN[macro]}
            data-empty={kcal(macro) === 0 ? "true" : undefined}
          />
        ))}
      </div>
      <ul className="co-macro-split__legend" aria-label={label}>
        {ORDEM.map((macro) => (
          <li key={macro} className="co-macro-split__item">
            <span
              className="co-macro-split__swatch"
              data-tone={macro}
              data-pattern={PLATE_PATTERN[macro]}
              aria-hidden="true"
            />
            <span className="co-macro-split__name">{labels[macro]}</span>
            <span className="co-macro-split__grams">
              {format(gramas[macro])}
              <span className="co-macro-split__unit"> {unit}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
