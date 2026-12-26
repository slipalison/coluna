import { useRef, type ReactNode } from "react";
import { Button, type ButtonVariant } from "../atoms/Button";
import { Icon, type IconName } from "../atoms/Icon";
import { IconButton } from "../atoms/IconButton";
import { Text } from "../atoms/Text";
import { hourStyle } from "../theme/hour";
import { useAlturaPresa } from "./altura-presa";
import type { TaskAction } from "./TaskBar";

export interface ScreenHeaderProps {
  title: ReactNode;
  /**
   * A sobrancelha: o lugar de onde a tela vem, em caixa-alta, acima do título
   * ("Você" sobre "Objetivo e perfil"). É texto, e não um link.
   */
  eyebrow?: string;
  /** A linha embaixo do título: a data, a contagem, o que a tela cobre. */
  subtitle?: ReactNode;
  /** A letra do `subtitle`: `body` (17px) quando ele é uma frase que se lê; o padrão, `note`, é a de 13px. */
  subtitleSize?: "note" | "body";
  /**
   * A linha de cima, na largura da tela: o `StepProgress` do fluxo. Com ela, o
   * voltar sobe para essa linha, e o título começa na borda da coluna.
   */
  top?: ReactNode;
  /**
   * O voltar, à esquerda do título: a seta, com o nome acessível ("Voltar",
   * ou "Voltar para Você"). É o primeiro na ordem do foco.
   */
  back?: {
    label?: string;
    onClick: () => void;
    /** `surface` dá um fundo ao voltar; o padrão, `ghost`, é só a seta. */
    variant?: "ghost" | "surface";
  };
  /** Uma ação de ícone, e uma só. Duas já são uma barra de ferramentas, e isso é outro componente. */
  action?: { icon: IconName; label: string; onClick: () => void };
  /**
   * A ação da tela, com rótulo ("Exportar meus dados"), onde não há a camada
   * de vidro de baixo: no desktop, com o `Rail`, a ação que no celular fica ao
   * lado da cápsula vem para cá (ADR-027). Quem decide se é desktop é o app,
   * que já decide entre o `Rail` e a `TabBar`; a peça desenha o que recebe.
   *
   * `variant` é o peso: `primary` (o padrão) ou `secondary`, para a tela cujo
   * conteúdo já tem a ação principal dela (uma só por tela).
   */
  screenAction?: TaskAction & { variant?: Extract<ButtonVariant, "primary" | "secondary"> };
  /**
   * A segunda ação, à esquerda da `screenAction` ("Descartar" ao lado de
   * "Guardar"): no computador, o par que no celular mora na `TaskBar`.
   */
  secondaryAction?: TaskAction;
  /**
   * Prende o cabeçalho no topo enquanto a tela rola, para as ações dele ficarem
   * à mão num formulário comprido. É a barra de ação do computador; no celular,
   * a barra é a `TaskBar`.
   */
  sticky?: boolean;
  /**
   * Onde o título começa: 4px para dentro da coluna (`inset`, o padrão) ou na
   * borda dela (`edge`), como no `Group`.
   */
  align?: "inset" | "edge";
  /**
   * A hora da tela (`"12:30"`), para o cabeçalho levar o lavado da cor dela e a
   * sobrancelha na tinta da hora: a tela de uma refeição. É cor de lugar, e a
   * hora continua escrita por quem usa (adendo do ADR-027). Hora que não
   * existe é `RangeError`, como no `hourStyle`.
   */
  hour?: string | undefined;
  /** O elemento do título. `h1` quando a tela é a página; `h2` dentro de outra. */
  as?: "h1" | "h2";
  className?: string | undefined;
}

/**
 * O título grande de uma tela, na Bricolage Grotesque: a sobrancelha em cima,
 * a data embaixo, o voltar à esquerda e as ações à direita.
 *
 * O título é grande porque ele diz ONDE a pessoa está, e num aplicativo que
 * abre sempre na mesma tela isso some rápido se o nome do lugar tiver o mesmo
 * tamanho do resto: 26px no toque e 40px com ponteiro fino, o título de tela do
 * protótipo (ADR-027). Com `sticky`, o cabeçalho fica preso no topo, e o título
 * tem sempre o mesmo tamanho: encolhê-lo durante a rolagem é bonito na
 * demonstração e custa um reflow por quadro num aparelho lento.
 *
 * A ordem do foco é a da leitura: o voltar, depois a ação de ícone, depois a
 * ação da tela. A ação de ícone carrega `aria-label` obrigatório porque ela é
 * só um ícone — e um botão de ícone sem nome é um botão mudo.
 */
export function ScreenHeader({
  title,
  eyebrow,
  subtitle,
  subtitleSize = "note",
  top,
  back,
  action,
  screenAction,
  secondaryAction,
  sticky = false,
  align = "inset",
  hour,
  as = "h1",
  className,
}: ScreenHeaderProps) {
  const classe = className ? `co-screen-header ${className}` : "co-screen-header";
  const cabecalho = useRef<HTMLElement>(null);
  useAlturaPresa(cabecalho, "--co-header-height", sticky);
  // A cor vai pela prop `style` (CSSOM): o atributo de marcação a CSP recusaria.
  const tinta = hour === undefined ? {} : { "data-tint": "hora", style: hourStyle(hour) };
  const voltar =
    back === undefined ? null : (
      <IconButton
        className="co-screen-header__back"
        icon="arrow-left"
        variant={back.variant ?? "ghost"}
        label={back.label ?? "Voltar"}
        onClick={back.onClick}
      />
    );
  return (
    <header
      ref={cabecalho}
      className={classe}
      data-sticky={sticky ? "true" : undefined}
      data-align={align === "inset" ? undefined : align}
      {...tinta}
    >
      {top === undefined ? (
        voltar
      ) : (
        <div className="co-screen-header__top">
          {voltar}
          <div className="co-screen-header__top-body">{top}</div>
        </div>
      )}
      <div className="co-screen-header__body">
        {eyebrow === undefined ? null : (
          <Text as="p" variant="label" tone="secondary" className="co-screen-header__eyebrow">
            {eyebrow}
          </Text>
        )}
        <Text as={as} variant="title-lg" className="co-screen-header__title">
          {title}
        </Text>
        {subtitle === undefined ? null : (
          <Text variant={subtitleSize === "body" ? "body" : "subhead"} tone={subtitleSize === "body" ? "secondary" : "subtle"}>
            {subtitle}
          </Text>
        )}
      </div>
      {action === undefined ? null : (
        <button
          type="button"
          className="co-screen-header__action"
          aria-label={action.label}
          onClick={action.onClick}
        >
          <Icon name={action.icon} size={20} />
        </button>
      )}
      <AcoesDaTela principal={screenAction} segunda={secondaryAction} />
    </header>
  );
}

/** A segunda vem antes: a ordem do foco é a da leitura, e a principal fecha a linha. */
function AcoesDaTela({ principal, segunda }: Readonly<{ principal: TaskAction | undefined; segunda: TaskAction | undefined }>) {
  if (principal === undefined && segunda === undefined) return null;
  return (
    <div className="co-screen-header__screen-action">
      {segunda === undefined ? null : <Acao variant="secondary" {...segunda} />}
      {principal === undefined ? null : <Acao variant="primary" {...principal} />}
    </div>
  );
}

function Acao({ label, ...resto }: Readonly<TaskAction & { variant: ButtonVariant }>) {
  return <Button {...resto}>{label}</Button>;
}
