import { useId, type ReactNode } from "react";
import { Icon } from "../atoms/Icon";
import { Text } from "../atoms/Text";

export interface NoticeProps {
  /**
   * O título, quando o aviso precisa de um. Num aviso de uma frase só ("Sem
   * sinal. O que você mudar sobe quando a rede voltar."), fica de fora, e a
   * frase é o nome do aviso.
   */
  title?: string | undefined;
  children: ReactNode;
  tone?: "accent" | "status";
  /**
   * `polite` (padrão) só é lido quando o leitor de tela terminar o que estava
   * falando. `off` para um aviso que já está na tela desde o carregamento e
   * não precisa interromper nada.
   */
  live?: "polite" | "off";
  className?: string | undefined;
}

/**
 * Aviso.
 *
 * Este componente não tem variante de erro, não tem fundo vermelho e não tem
 * botão que precise ser apertado para sumir — e isso é decisão de produto, não
 * lacuna: aqui aviso INFORMA, nunca bloqueia. Quando um número sai do que a
 * literatura sustenta, o app diz o que mudou e por quê, e depois registra a
 * escolha da pessoa do mesmo jeito.
 *
 * Um erro de verdade — entrada sem significado — não é um aviso: é uma
 * mensagem junto do campo que a produziu.
 */
export function Notice({
  title,
  children,
  tone = "accent",
  live = "polite",
  className,
}: Readonly<NoticeProps>) {
  const classe = className ? `co-notice ${className}` : "co-notice";
  const idTexto = useId();
  const comTitulo = title !== undefined && title !== "";
  return (
    <div
      className={classe}
      data-tone={tone}
      role="status"
      aria-live={live}
      // Sem título, a região ganha o nome da própria frase: `status` não toma o
      // nome do conteúdo, e ficaria anônima. Com título, a árvore é a de antes.
      aria-labelledby={comTitulo ? undefined : idTexto}
    >
      <span className="co-notice__icon">
        <Icon name="info" size={17} />
      </span>
      <div className="co-notice__body">
        {comTitulo ? (
          <Text variant="callout" weight="semibold">
            {title}
          </Text>
        ) : null}
        <Text
          id={comTitulo ? undefined : idTexto}
          variant="footnote"
          tone="secondary"
          style={{ textWrap: "pretty" }}
        >
          {children}
        </Text>
      </div>
    </div>
  );
}
