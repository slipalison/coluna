import { useId, useState, type ReactNode } from "react";
import { Icon } from "./Icon";

export interface SwitchProps {
  /** O que o interruptor liga, escrito: "Ajuste automático". É o nome dele. */
  label: string;
  /** A linha de baixo: o que acontece quando liga. Vira a descrição acessível. */
  hint?: ReactNode;
  /** Controlado. Sem ele, o estado mora aqui, a partir de `defaultChecked`. */
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  /**
   * O estado, em texto, ao lado do trilho: "Ligado" e "Desligado". A cor e a
   * posição do botão não bastam (ADR-005); o texto diz o estado a quem não as
   * distingue. Ele sai `aria-hidden`, porque o leitor de tela já lê o estado
   * pelo `aria-checked`, e o nome do interruptor não muda quando ele vira.
   */
  stateLabels?: { on: string; off: string };
  /**
   * O `id` de outro texto que também explica o interruptor (o estado da
   * gravação, um aviso ao lado). Soma com o `hint`, que vem antes.
   */
  describedBy?: string | undefined;
  id?: string;
  className?: string | undefined;
}

/**
 * O interruptor: liga e desliga uma preferência que vale na hora (ADR-027).
 *
 * É o `<input type="checkbox" role="switch">` do navegador, dentro do rótulo:
 * o Espaço alterna, o `aria-checked` sai do próprio `checked`, e a linha
 * inteira — rótulo, nota e trilho — é o alvo, com pelo menos
 * `--co-target-min`. Não é para escolha que só vale ao guardar um formulário:
 * essa é a caixa de marcar.
 *
 * O desenho não fala só por cor: desligado, o trilho é o contorno de controle
 * e o botão fica à esquerda, na tinta 2; ligado, o trilho enche de tinta, o
 * botão vai à direita e ganha o visto. E o estado está escrito ao lado, num
 * lugar da largura do maior dos dois textos: virar não mexe na linha (ADR-033).
 *
 * Com a letra ampliada numa tela estreita, o estado e o trilho descem juntos
 * para baixo do texto, em vez de o rótulo quebrar no meio da palavra.
 */
export function Switch({
  label,
  hint,
  checked,
  defaultChecked = false,
  onChange,
  disabled = false,
  stateLabels = { on: "Ligado", off: "Desligado" },
  describedBy,
  id,
  className,
}: Readonly<SwitchProps>) {
  const gerado = useId();
  const base = id ?? `co-switch-${gerado}`;
  const [interno, setInterno] = useState(defaultChecked);
  const ligado = checked ?? interno;
  const [escrito, outro] = ligado ? [stateLabels.on, stateLabels.off] : [stateLabels.off, stateLabels.on];
  const descricao = [hint === undefined ? undefined : `${base}-nota`, describedBy].filter(Boolean).join(" ");
  const classe = className ? `co-switch ${className}` : "co-switch";
  return (
    <label className={classe} htmlFor={base} data-disabled={disabled ? "true" : undefined}>
      <span className="co-switch__text">
        <span className="co-switch__label" id={`${base}-rotulo`}>
          {label}
        </span>
        {hint === undefined ? null : (
          <span className="co-switch__hint" id={`${base}-nota`}>
            {hint}
          </span>
        )}
      </span>
      <span className="co-switch__control">
        <span className="co-switch__state" aria-hidden="true" data-other={outro}>
          {escrito}
        </span>
        <input
          id={base}
          className="co-switch__input"
          type="checkbox"
          role="switch"
          aria-checked={ligado}
          checked={ligado}
          disabled={disabled}
          aria-labelledby={`${base}-rotulo`}
          aria-describedby={descricao || undefined}
          onChange={(evento) => {
            const novo = evento.currentTarget.checked;
            if (checked === undefined) setInterno(novo);
            onChange?.(novo);
          }}
        />
        <span className="co-switch__track" aria-hidden="true">
          <span className="co-switch__thumb">
            <Icon name="check" size={14} />
          </span>
        </span>
      </span>
    </label>
  );
}
