import { useId, type ReactNode } from "react";
import { Icon, type IconName } from "../atoms/Icon";
import { Text } from "../atoms/Text";
import { VisuallyHidden } from "../atoms/VisuallyHidden";

/**
 * `accent` explica, `status` confirma, `attention` pede cuidado e `error` diz
 * que uma operação não aconteceu ("Não deu para guardar").
 */
export type NoticeTone = "accent" | "status" | "attention" | "error";

export interface NoticeProps {
  /**
   * O título, quando o aviso precisa de um. Num aviso de uma frase só ("Sem
   * sinal. O que você mudar sobe quando a rede voltar."), fica de fora, e a
   * frase é o nome do aviso.
   */
  title?: string | undefined;
  children: ReactNode;
  tone?: NoticeTone;
  /**
   * A palavra do tom, que só o leitor de tela diz, antes do texto: "Atenção" e
   * "Falha", nos dois tons que a têm. Vazia, sai: o título já a diz.
   */
  toneLabel?: string | undefined;
  /**
   * `note` (padrão) é a nota de 14px ao lado do conteúdo. `body` é o aviso que
   * É o conteúdo da tela, com a letra de corpo.
   */
  size?: "note" | "body";
  /**
   * O que a pessoa faz a respeito: um `Button` ("Tentar de novo"). Fica embaixo
   * do texto e fora da região viva, para o leitor de tela ler só o que houve.
   */
  action?: ReactNode;
  /**
   * `polite` (padrão) só é lido quando o leitor de tela terminar o que estava
   * falando. `off` para um aviso que já está na tela desde o carregamento e
   * não precisa interromper nada.
   */
  live?: "polite" | "off";
  className?: string | undefined;
}

const TONS: Readonly<Record<NoticeTone, { icone: IconName; palavra: string }>> = {
  accent: { icone: "info", palavra: "" },
  status: { icone: "info", palavra: "" },
  attention: { icone: "triangle-alert", palavra: "Atenção" },
  error: { icone: "alert", palavra: "Falha" },
};

const existe = (no: ReactNode) => no !== undefined && no !== null && no !== false;

/**
 * Aviso.
 *
 * Aviso INFORMA, nunca bloqueia: não tem botão que precise ser apertado para
 * sumir. Quando um número sai do que a literatura sustenta, o app diz o que
 * mudou e por quê, no tom `accent`, e registra a escolha da pessoa do mesmo
 * jeito.
 *
 * `error` é da OPERAÇÃO que falhou, e não da pessoa: a rede caiu, o servidor
 * não respondeu (ADR-031). A entrada sem significado continua sendo uma
 * mensagem junto do campo que a produziu. O tom tem três sinais: o desenho do
 * ícone, a palavra e a cor.
 */
export function Notice({
  title,
  children,
  tone = "accent",
  toneLabel = TONS[tone].palavra,
  size = "note",
  action,
  live = "polite",
  className,
}: Readonly<NoticeProps>) {
  const classe = className ? `co-notice ${className}` : "co-notice";
  const idTexto = useId();
  const comTitulo = title !== undefined && title !== "";
  const deCorpo = size === "body";
  const palavra = toneLabel === "" ? null : <VisuallyHidden>{`${toneLabel}: `}</VisuallyHidden>;
  const regiao = {
    role: "status",
    "aria-live": live,
    // Sem título, a região ganha o nome da própria frase: `status` não toma o
    // nome do conteúdo, e ficaria anônima. Com título, a árvore é a de antes.
    "aria-labelledby": comTitulo ? undefined : idTexto,
  } as const;
  const comAcao = existe(action);

  const corpo = (
    <div className="co-notice__body" {...(comAcao ? regiao : {})}>
      {comTitulo ? (
        <Text variant={deCorpo ? "headline" : "callout"} weight="semibold">
          {palavra}
          {title}
        </Text>
      ) : null}
      <Text
        id={comTitulo ? undefined : idTexto}
        variant={deCorpo ? "body" : "footnote"}
        tone="secondary"
        style={{ textWrap: "pretty" }}
      >
        {comTitulo ? null : palavra}
        {children}
      </Text>
    </div>
  );

  return (
    <div className={classe} data-tone={tone} data-size={deCorpo ? "body" : undefined} {...(comAcao ? {} : regiao)}>
      <span className="co-notice__icon">
        <Icon name={TONS[tone].icone} size={deCorpo ? 20 : 17} />
      </span>
      {comAcao ? (
        <div className="co-notice__content">
          {corpo}
          <div className="co-notice__action">{action}</div>
        </div>
      ) : (
        corpo
      )}
    </div>
  );
}
