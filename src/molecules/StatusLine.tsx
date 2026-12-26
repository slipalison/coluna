import type { ReactNode } from "react";
import { Activity } from "../atoms/Activity";
import { Icon } from "../atoms/Icon";

export interface StatusLineProps {
  /** O que a linha diz agora: "Rascunho guardado neste aparelho". Vazia, o lugar fica. */
  children?: ReactNode;
  /**
   * Cada texto que a linha pode vir a dizer. O mais alto deles reserva a
   * altura, na largura que a tela tiver: trocar "Guardado" por uma falha de
   * duas linhas não empurra o que vem embaixo.
   */
  reserve?: readonly string[];
  /**
   * `busy` põe o giro (`Activity`); `done`, o visto; `error`, o "!" e a cor de
   * falha. Sem tom, a linha é só o texto.
   */
  tone?: "busy" | "done" | "error" | undefined;
  /**
   * O que fazer com a falha: um `Button`. Fica fora da região viva, embaixo da
   * frase, e o lugar dele NÃO é reservado: quando ele chega, o que vem depois
   * desce uns 50px. Guardado o tempo inteiro, o lugar seria um buraco debaixo de
   * uma frase que quase nunca falha. Onde nada pode descer, deixe a linha por
   * último, ou ponha a ação na barra da tela.
   */
  action?: ReactNode;
  className?: string | undefined;
}

const SINAL = {
  busy: <Activity />,
  done: <Icon name="check" size={18} />,
  error: <Icon name="alert" size={18} />,
} as const;

/**
 * A linha de estado: uma frase que muda no mesmo lugar ("Guardando…",
 * "Guardado neste aparelho", "Não deu para guardar"), e que o leitor de tela
 * anuncia sem cortar a fala (ADR-033).
 *
 * A região viva existe antes da primeira mensagem, e o lugar também. Não é o
 * `Notice`, que é um bloco, nem o `Toast`, que passa.
 */
export function StatusLine({ children, reserve = [], tone, action, className }: Readonly<StatusLineProps>) {
  const classe = className ? `co-status-line ${className}` : "co-status-line";
  const lugar = tone === undefined ? null : <span className="co-status-line__sign">{SINAL[tone]}</span>;
  return (
    <div className={classe} data-tone={tone}>
      <div className="co-status-line__place">
        {reserve.map((texto) => (
          <span key={texto} className="co-status-line__reserve" aria-hidden="true">
            <span className="co-status-line__sign" />
            <span className="co-status-line__text">{texto}</span>
          </span>
        ))}
        <div className="co-status-line__now" role="status">
          {lugar}
          <span className="co-status-line__text">{children}</span>
        </div>
      </div>
      {action === undefined ? null : <div className="co-status-line__action">{action}</div>}
    </div>
  );
}
