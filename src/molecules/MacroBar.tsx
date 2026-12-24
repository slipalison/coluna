import type { ReactNode } from "react";
import { Dot } from "../atoms/Dot";
import { Slat } from "../atoms/Slat";
import { Text } from "../atoms/Text";

export type MacroKind = "protein" | "carb" | "fat";

export interface MacroBarProps {
  /** "Proteína", "Carboidrato", "Gordura" — ou qualquer par nome/quantidade. */
  name: string;
  value: number;
  target: number;
  unit?: string;
  /**
   * Qual macro é, e daí sai a cor do ponto E do preenchimento da barra. É um
   * enum, e não uma cor: o consumidor não escolhe o tom, porque proteína tem
   * que ser da mesma cor em todas as telas do aplicativo.
   */
  kind?: MacroKind;
  /** Esconde a barra e deixa só ponto, nome e número. */
  bar?: boolean;
  /**
   * `stacked` (padrão) põe nome e número numa linha e a barra embaixo — o
   * cartão estreito do telefone e da coluna lateral.
   *
   * `inline` põe tudo numa linha só: ponto, nome, barra, número. É a forma
   * das colunas largas do desktop, e ela existe porque ali a barra empilhada
   * vira um fio de 500px com o número perdido na outra ponta. Em linha, as
   * barras de um grupo começam e terminam nos mesmos pontos, e a comparação
   * entre elas é o que se lê primeiro.
   *
   * As colunas se alinham entre as linhas do grupo pelas variáveis
   * `--co-macro-name-width` e `--co-macro-figure-width`, que se escrevem UMA
   * vez no `Group` e as linhas herdam.
   *
   * `compact` empilha tudo numa coluna estreita: ponto e nome, o número
   * embaixo, a barra curta embaixo dele. É a faixa de três macros lado a lado
   * do telefone, onde cada coluna tem uns 104px a 360px de largura e o
   * `stacked` estoura — o nome e o número disputam a mesma linha, e o respiro
   * de 20px de cada lado come o que sobrava. Sem respiro e sem altura mínima
   * de linha: quem dá a calha é a grade que põe os três lado a lado, e o texto
   * comprido ("Carboidrato líquido", "222,2 de 222 g") quebra em vez de vazar
   * (ADR-013).
   */
  layout?: "stacked" | "inline" | "compact";
  /**
   * O número à direita, quando ele não é "value de target unit".
   *
   * A barra continua sendo `value / target`; muda só o que se lê. É o caso das
   * macros da meta, em que a barra mostra a fatia da energia do dia e o número
   * mostra os gramas — "135 g", com a barra em 28%.
   */
  valueText?: string;
  /**
   * O que se vê no lugar do texto do número: `<Roll value={135} unit="g" />`,
   * para ele rolar quando muda (adendo do ADR-028). O nome da barra continua
   * sendo o `valueText` (ou "value de target unit"), em texto inteiro: passe o
   * mesmo número nos dois.
   */
  valueContent?: ReactNode;
  /**
   * A conta que produziu o número, embaixo dele: "135 × 4 = 540". O mesmo
   * nome e o mesmo papel da `expression` do `Reckoning` — o que transforma o
   * número em algo que se confere.
   */
  expression?: ReactNode;
  className?: string | undefined;
}

/** O espaço entre o último número e a unidade curta que fecha o texto. */
const ANTES_DA_UNIDADE = /(\d) (?=[^\d\s]{1,4}$)/u;

/**
 * O número e a unidade não se separam: "46 g" nunca vira "46" numa linha e "g"
 * na outra. O espaço inquebrável só entra no que se vê; o nome da barra, para o
 * leitor de tela, segue com o texto recebido.
 */
const comUnidadePresa = (text: string) => text.replace(ANTES_DA_UNIDADE, "$1\u00a0");

/**
 * Ponto, nome e número — os três, sempre. A barra é opcional; o texto não é.
 *
 * É aqui que a regra "cor nunca sozinha" aparece em código (ADR-005). O ponto
 * colorido é um atalho para quem lê a tela de relance, e ele nunca carrega a
 * informação sozinho: o nome do macro e a quantidade estão do lado, em texto,
 * e o `Dot` sai `aria-hidden` justamente porque não tem nada a acrescentar.
 *
 * A barra NÃO é grampeada em 100% por acidente: passar do alvo é informação,
 * não falha. O componente satura o desenho, mantém o número verdadeiro ao lado
 * e não muda de cor para vermelho — este sistema não repreende quem comeu mais
 * do que planejou.
 */
export function MacroBar({
  name,
  value,
  target,
  unit = "g",
  kind = "protein",
  bar = true,
  layout = "stacked",
  valueText,
  valueContent,
  expression,
  className,
}: MacroBarProps) {
  const fracao = target > 0 ? value / target : 0;
  const classe = className ? `co-macro ${className}` : "co-macro";
  const texto = valueText ?? `${value} de ${target} ${unit}`;
  const visivel = valueContent ?? comUnidadePresa(texto);

  const barra = bar ? (
    <Slat
      className="co-macro__bar"
      value={fracao}
      size="sm"
      pattern="solid"
      tone={kind}
      label={`${name}: ${texto}`}
    />
  ) : null;

  const conta =
    expression === undefined ? null : (
      <Text variant="caption" tone="subtle" numeric>
        {expression}
      </Text>
    );

  if (layout === "compact") {
    return (
      <div className={classe} data-layout="compact">
        <div className="co-macro__label">
          <Dot tone={kind} />
          <Text className="co-macro__name" variant="footnote" tone="secondary">
            {name}
          </Text>
        </div>
        <Text className="co-macro__value" variant="callout" numeric>
          {visivel}
        </Text>
        {barra}
        {conta}
      </div>
    );
  }

  if (layout === "inline") {
    return (
      <div className={classe} data-layout="inline">
        <Dot tone={kind} />
        <Text className="co-macro__name" variant="callout">
          {name}
        </Text>
        {barra}
        <div className="co-macro__figure">
          <Text className="co-macro__value" variant="callout" numeric>
            {visivel}
          </Text>
          {conta}
        </div>
      </div>
    );
  }

  return (
    <div className={classe}>
      <Dot tone={kind} />
      <div className="co-macro__body">
        <div className="co-macro__head">
          <Text className="co-macro__name" variant="body">
            {name}
          </Text>
          <Text className="co-macro__value" variant="callout" tone="secondary" numeric>
            {visivel}
          </Text>
        </div>
        {barra}
        {conta}
      </div>
    </div>
  );
}
