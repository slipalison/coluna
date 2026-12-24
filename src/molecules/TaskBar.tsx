import { useState } from "react";
import { Button, type ButtonProps } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { GlassLayer, type GlassPosition } from "./GlassLayer";

/**
 * Uma ação da barra de tarefa: o rótulo e o que o `Button` aceita (`onClick`,
 * `type="submit"` com `form`, `aria-disabled`, `aria-describedby`, `ref`). A
 * aparência é da barra.
 */
export interface TaskAction
  extends Omit<ButtonProps, "variant" | "size" | "tone" | "full" | "iconEnd" | "children" | "className"> {
  label: string;
}

export interface TaskBarProps {
  /** O nome do grupo, para o leitor de tela. */
  label?: string;
  /** A ação da tarefa ("Guardar", "Pedir a receita"). Uma, e só uma. */
  primary: TaskAction;
  /** No máximo uma ao lado ("Descartar"). Vem antes na ordem do foco. */
  secondary?: TaskAction | undefined;
  /** O "Menu sólido" do app: a barra sem transparência. */
  solid?: boolean;
  /** Como na `TabBar`: `fixed` gruda na janela, `absolute` numa moldura, `static` no fluxo. */
  position?: GlassPosition;
  className?: string | undefined;
}

/**
 * A barra de tarefa, de vidro (ADR-030): na tela de tarefa o menu some, e no
 * lugar da cápsula fica a ação principal com no máximo uma secundária. No
 * formulário com mudança, "Descartar | Guardar".
 *
 * É a camada do ADR-013, agora de vidro. Vai no `tabBar` da `Screen` (no lugar
 * da `TabBar`) ou no `actionBar` dela: nos dois é a última coisa da tela, e a
 * tela reserva o espaço. Um rótulo comprido quebra em linhas; ele nunca é
 * cortado, e a barra cresce com ele.
 *
 * Trocar o rótulo ("Guardar", "Guardando…") não troca o botão: o foco fica
 * nele, e ele se arma de novo, sem aceitar ponteiro por 400ms. Outro `type` ou
 * `form` é outro botão.
 */
export function TaskBar({
  label = "Ações da tela",
  primary,
  secondary,
  solid = false,
  position = "fixed",
  className,
}: Readonly<TaskBarProps>) {
  const { label: rotulo, ...principal } = primary;
  return (
    <GlassLayer
      shrinks={false}
      signature={`${secondary?.label ?? ""}|${rotulo}`}
      solid={solid}
      position={position}
      className={className}
    >
      <fieldset className="co-glass co-task-bar" aria-label={label}>
        {secondary === undefined ? null : <Secundaria key={chaveDe("secundaria", secondary)} {...secondary} />}
        <Principal key={chaveDe("principal", primary)} rotulo={rotulo} {...principal} />
      </fieldset>
    </GlassLayer>
  );
}

/**
 * A chave não leva o rótulo, para a troca dele não remontar o botão e derrubar
 * o foco. Leva o que muda o que o clique FAZ: um "Editar" que vira o envio de
 * um formulário no mesmo nó enviaria o formulário no próprio clique.
 */
const chaveDe = (lugar: string, { type = "button", form = "" }: TaskAction) => `${lugar} ${type} ${form}`;

/**
 * O rearme (ADR-013, adendo 1.8.1): a ação que troca de rótulo pode ser outra,
 * embaixo do dedo que tocou a anterior. A cada troca o atributo alterna, a folha
 * troca o nome da animação, e ela recomeça no mesmo nó.
 */
function useRearme(rotulo: string): "true" | undefined {
  const [{ anterior, impar }, guardar] = useState({ anterior: rotulo, impar: false });
  if (anterior !== rotulo) guardar({ anterior: rotulo, impar: !impar });
  return impar ? "true" : undefined;
}

function Principal({ rotulo, ...resto }: Readonly<Omit<TaskAction, "label"> & { rotulo: string }>) {
  const rearme = useRearme(rotulo);
  return (
    <Button {...resto} className="co-task-bar__action" size="lg" data-rearm={rearme}>
      <span className="co-task-bar__label">{rotulo}</span>
    </Button>
  );
}

/** A secundária não tem fundo: a tinta dela se adapta ao que passa por baixo do vidro. */
function Secundaria({ label, icon, ...resto }: Readonly<TaskAction>) {
  const rearme = useRearme(label);
  return (
    <Button {...resto} variant="ghost" size="lg" className="co-glass-item co-task-bar__action" data-rearm={rearme}>
      <span className="co-glass-ink co-task-bar__ink">
        {icon ? <Icon name={icon} size={18} /> : null}
        <span className="co-glass-label co-task-bar__label">{label}</span>
      </span>
    </Button>
  );
}
