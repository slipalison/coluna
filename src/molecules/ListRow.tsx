import type { ReactNode } from "react";
import { Activity } from "../atoms/Activity";
import { Icon } from "../atoms/Icon";
import { Text } from "../atoms/Text";

export interface ListRowProps {
  /** Conteúdo principal: nome, horário, o que a linha é. */
  children: ReactNode;
  /**
   * A linha de baixo, sob o `children`: o resumo da refeição ("Arroz, tipo 1,
   * cozido · Feijão, carioca, cozido · …"), o que um item guarda. Uma linha
   * só, como a descrição do `NavList` — o que não cabe vira reticências, e a
   * linha não muda de altura porque o texto é comprido.
   *
   * As reticências são desenho: o texto inteiro fica no DOM, e com `onClick`
   * ele entra no nome do botão, depois do `leading` e do `children` ("12:40
   * Almoço Arroz, tipo 1, cozido · …"). Aqui a linha difere do `NavList`, que
   * tira a descrição do nome (ADR-015): quem enxerga lê a linha inteira no
   * botão, e o nome tem de conter o que se lê (WCAG 2.5.3).
   *
   * Sem ela, a árvore é a de antes, nó por nó.
   */
  description?: ReactNode;
  /** O que abre a linha: um ponto de macro, um horário, uma quantidade. */
  leading?: ReactNode;
  /** O que aparece à direita: valor, unidade, estado. */
  trailing?: ReactNode;
  /**
   * Liga a marca de escolha à esquerda, e diz QUANTAS a pessoa pode marcar.
   *
   * - `"single"` (ou `true`): escolha uma. A linha vira `role="radio"` e a
   *   marca sai **redonda**.
   * - `"multiple"`: marque quantas quiser. A linha vira `role="checkbox"` e a
   *   marca sai **quadrada**.
   *
   * A forma não é enfeite — ela carrega a informação, e é por isso que ela
   * desobedece ao ADR-004 (ver ADR-007). Redondo e quadrado são a única coisa
   * que separa as duas perguntas antes de a pessoa tocar em qualquer lugar;
   * quem enxerga lê a regra na forma, e quem usa leitor de tela lê no `role`.
   * As duas leituras têm de dizer a mesma coisa.
   */
  mark?: boolean | "single" | "multiple";
  selected?: boolean;
  /**
   * Por que esta opção não pode ser escolhida agora: "Já está aqui". Com o
   * motivo, a linha fica indisponível: o texto aparece sob o conteúdo e entra
   * no nome do botão, que ganha `aria-disabled` (continua no foco, para o
   * leitor de tela chegar no motivo) e não chama `onClick`.
   *
   * Não há como desligar a linha sem dizer por quê: sem texto (ausente ou
   * vazio), ela é a de sempre.
   */
  unavailable?: string | undefined;
  /**
   * A ação da linha está em curso ("Saindo…"): o giro aparece à direita, a linha
   * sai `aria-busy`, guarda o foco e não aceita outro toque. O texto continua
   * sendo de quem usa: troque-o para dizer o que está acontecendo (ADR-033).
   */
  busy?: boolean;
  /** Abre e fecha conteúdo abaixo. Liga a seta e o `aria-expanded`. */
  expanded?: boolean;
  size?: "sm" | "md" | "lg";
  /** Alinha tudo pelo topo. Para quando a linha tem três andares de texto. */
  align?: "center" | "start";
  onClick?: () => void;
  className?: string | undefined;
}

/**
 * A linha de baixo, na tipografia da descrição do `NavList`: `callout`, porque
 * é o texto secundário da linha, e o piso dele é 14px (ADR-021). Sem texto,
 * nada: nenhum nó a mais no corpo.
 */
function LinhaDeBaixo({ children }: Readonly<{ children: ReactNode }>) {
  if (children === undefined) return null;
  return (
    <Text as="span" className="co-list-row__description" variant="callout" tone="subtle">
      {children}
    </Text>
  );
}

/** O motivo da opção indisponível, com o ícone; sem ele, nenhum nó a mais. */
function Motivo({ children }: Readonly<{ children: string | undefined }>) {
  if (children === undefined) return null;
  return (
    <Text as="span" className="co-list-row__reason" variant="callout" tone="secondary">
      <Icon name="info" size={15} />
      <span>{children}</span>
    </Text>
  );
}

/**
 * A linha repetida do sistema: refeição no diário, alimento na busca, fórmula
 * na calculadora.
 *
 * Ela NÃO desenha a própria separação. Quem separa é o `Group`, e a diferença
 * importa: uma linha que carrega o próprio `border-bottom` deixa um fio solto
 * na última posição e obriga todo consumidor a apagá-lo com `:last-child`.
 * Aqui a última linha não tem nada embaixo porque não há o que apagar.
 *
 * Com `onClick` sai um `<button>`; sem ele sai um `<div>`. Nunca um `<div>`
 * com `onClick`: um div clicável não recebe foco, não responde a Enter nem a
 * Espaço, e não aparece para o leitor de tela como algo acionável — três
 * defeitos de acessibilidade que o elemento certo resolve de graça.
 */
export function ListRow({
  children,
  description,
  leading,
  trailing,
  mark = false,
  selected = false,
  expanded,
  unavailable,
  busy = false,
  size = "md",
  align = "center",
  onClick,
  className,
}: ListRowProps) {
  const classe = className ? `co-list-row ${className}` : "co-list-row";
  const interativa = onClick !== undefined;
  // Texto vazio não explica nada, e por isso não desliga.
  const motivo = unavailable || undefined;

  // `mark` chegou booleano antes de saber contar. `true` continua querendo
  // dizer escolha única — que era o `role` que ele já entregava —, e agora a
  // forma passa a concordar com ele.
  const marca = mark === true ? "single" : mark === false ? undefined : mark;

  const conteudo = (
    <>
      {marca === undefined ? null : (
        <span className="co-list-row__mark" data-mark={marca}>
          {selected ? <Icon name="check" size={13} strokeWidth={3} /> : null}
        </span>
      )}
      {leading === undefined ? null : <span className="co-list-row__leading">{leading}</span>}
      <span className="co-list-row__body">
        {children}
        <LinhaDeBaixo>{description}</LinhaDeBaixo>
        <Motivo>{motivo}</Motivo>
      </span>
      {trailing === undefined ? null : <span className="co-list-row__trailing">{trailing}</span>}
      {busy ? <Activity className="co-list-row__activity" /> : null}
      {expanded === undefined ? null : (
        <span className="co-list-row__chevron">
          <Icon name="chevron-down" size={15} />
        </span>
      )}
    </>
  );

  const atributos = {
    className: classe,
    "data-size": size === "md" ? undefined : size,
    "data-align": align === "center" ? undefined : align,
    "data-selected": selected ? "true" : undefined,
    "data-expanded": expanded ? "true" : undefined,
  } as const;

  if (!interativa) {
    return (
      <div {...atributos} aria-busy={busy || undefined}>
        {conteudo}
      </div>
    );
  }

  return (
    <button
      type="button"
      {...atributos}
      data-interactive="true"
      // Com marca de escolha a linha É o controle, e não um botão que parece
      // marcado: o leitor de tela anuncia "2 de 3, marcado". Qual dos dois
      // papéis sai daqui é a MESMA pergunta que decide a forma da marca —
      // `role` e `border-radius` não podem divergir, senão a tela diz uma
      // coisa a quem enxerga e outra a quem escuta.
      role={marca === undefined ? undefined : marca === "single" ? "radio" : "checkbox"}
      aria-checked={marca === undefined ? undefined : selected}
      aria-expanded={expanded}
      // `aria-disabled`, e não `disabled`: o foco continua chegando, e com ele o motivo.
      aria-disabled={motivo === undefined ? undefined : true}
      aria-busy={busy || undefined}
      // Ocupada, a linha guarda o foco e não repete a ação.
      onClick={motivo === undefined && !busy ? onClick : undefined}
    >
      {conteudo}
    </button>
  );
}
