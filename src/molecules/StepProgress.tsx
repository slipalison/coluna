import { useId } from "react";
export interface StepProgressProps {
  /** O passo de agora, contando de 1. */
  step: number;
  /** Quantos passos há. */
  total: number;
  /**
   * O texto que se lê e que é o nome. O padrão é "Passo N de M"; troque pelo
   * idioma do app, com o número já escrito.
   */
  text?: string;
  className?: string | undefined;
}

/** O estado de um segmento: feito, o de agora, ou o que falta. */
function estadoDo(passo: number, agora: number): "done" | "now" | "todo" {
  if (passo < agora) return "done";
  return passo === agora ? "now" : "todo";
}

/**
 * O progresso em segmentos de um percurso de passos: o primeiro acesso
 * (ADR-027).
 *
 * Não é o `Pager`, que é a paginação de uma lista e se navega; este só diz
 * onde a pessoa está, e não se toca. O texto "Passo N de M" fica À VISTA e é
 * o nome do `<progress>` do navegador, que fica fora da vista (o
 * `aria-valuetext` diz o mesmo, e o texto à vista sai `aria-hidden` para não
 * ser lido duas vezes). Os
 * segmentos são desenho e saem `aria-hidden`.
 *
 * O desenho não fala só por cor (ADR-005): o feito é cheio de tinta, o de
 * agora é cheio da hora com o contorno na tinta e é mais alto, e o que falta
 * é vazio com o contorno de controle.
 */
export function StepProgress({ step, total, text, className }: Readonly<StepProgressProps>) {
  const inteiro = Math.max(1, Math.round(total));
  const agora = Math.min(inteiro, Math.max(1, Math.round(step)));
  const escrito = text ?? `Passo ${agora} de ${inteiro}`;
  const classe = className ? `co-step-progress ${className}` : "co-step-progress";
  const rotulo = `${useId()}-passo`;
  return (
    <div className={classe}>
      <span className="co-step-progress__text" id={rotulo} aria-hidden="true">
        {escrito}
      </span>
      <progress
        className="co-visually-hidden"
        value={agora}
        max={inteiro}
        aria-labelledby={rotulo}
        aria-valuetext={escrito}
      />
      <span className="co-step-progress__track" aria-hidden="true">
        {Array.from({ length: inteiro }, (_, i) => (
          <span key={i} className="co-step-progress__segment" data-state={estadoDo(i + 1, agora)} />
        ))}
      </span>
    </div>
  );
}
