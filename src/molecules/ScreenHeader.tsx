import type { ReactNode } from "react";
import { Button, type ButtonVariant } from "../atoms/Button";
import { Icon, type IconName } from "../atoms/Icon";
import { IconButton } from "../atoms/IconButton";
import { Text } from "../atoms/Text";

export interface ScreenHeaderProps {
  title: ReactNode;
  /**
   * A sobrancelha: o lugar de onde a tela vem, em caixa-alta, acima do título
   * ("Você" sobre "Objetivo e perfil"). É texto, e não um link.
   */
  eyebrow?: string;
  /** A linha embaixo do título: a data, a contagem, o que a tela cobre. */
  subtitle?: ReactNode;
  /**
   * O voltar, à esquerda do título: a seta, com o nome acessível ("Voltar",
   * ou "Voltar para Você"). É o primeiro na ordem do foco.
   */
  back?: { label?: string; onClick: () => void };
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
  screenAction?: {
    label: string;
    icon?: IconName;
    onClick: () => void;
    variant?: Extract<ButtonVariant, "primary" | "secondary">;
  };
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
 * protótipo (ADR-027). Ele não é `position: sticky`: encolher o título durante
 * a rolagem é bonito na demonstração e custa um reflow por quadro num aparelho
 * lento.
 *
 * A ordem do foco é a da leitura: o voltar, depois a ação de ícone, depois a
 * ação da tela. A ação de ícone carrega `aria-label` obrigatório porque ela é
 * só um ícone — e um botão de ícone sem nome é um botão mudo.
 */
export function ScreenHeader({
  title,
  eyebrow,
  subtitle,
  back,
  action,
  screenAction,
  as = "h1",
  className,
}: ScreenHeaderProps) {
  const classe = className ? `co-screen-header ${className}` : "co-screen-header";
  // O ícone da ação da tela é opcional, e a prop do `Button` não aceita `undefined`.
  const iconeDaAcao = screenAction?.icon ? { icon: screenAction.icon } : {};
  return (
    <header className={classe}>
      {back === undefined ? null : (
        <IconButton
          className="co-screen-header__back"
          icon="arrow-left"
          variant="ghost"
          label={back.label ?? "Voltar"}
          onClick={back.onClick}
        />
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
          <Text variant="subhead" tone="subtle">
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
      {screenAction === undefined ? null : (
        <div className="co-screen-header__screen-action">
          <Button {...iconeDaAcao} variant={screenAction.variant ?? "primary"} onClick={screenAction.onClick}>
            {screenAction.label}
          </Button>
        </div>
      )}
    </header>
  );
}
