import { Icon, type IconName } from "./Icon";

export interface HexIconProps {
  icon: IconName;
  /**
   * O fundo do hexágono. `neutral` é o `--co-surface-3`, com o ícone na tinta;
   * `hora` é a cor da hora do elemento (`hourStyle` num ancestral), com o
   * ícone na tinta escura `--co-on-hora`. A hora é cor de LUGAR (ADR-022): o
   * hexágono de um item da rotina, nunca o de uma ação.
   */
  tone?: "neutral" | "hora";
  className?: string | undefined;
}

/**
 * O ícone num hexágono de 40 × 44 px, o sinal da casa (ADR-022, ADR-027).
 *
 * É a abertura da linha de um menu (o `leading` da `ListRow`) e o selo do
 * `EmptyState`. Ele é DECORATIVO: sai `aria-hidden`, e o nome da linha é o
 * texto dela, o mesmo com ou sem o hexágono. Quem precisa que o ícone diga
 * alguma coisa escreve isso em texto ao lado.
 *
 * O ícone passa em 3:1 sobre o fundo nos dois tons, a cada 15 minutos do dia
 * na cor da hora (`src/tokens/contraste.test.ts`).
 */
export function HexIcon({ icon, tone = "neutral", className }: Readonly<HexIconProps>) {
  const classe = className ? `co-hex-icon ${className}` : "co-hex-icon";
  return (
    <span className={classe} data-tone={tone} aria-hidden="true">
      <Icon name={icon} size={20} />
    </span>
  );
}
