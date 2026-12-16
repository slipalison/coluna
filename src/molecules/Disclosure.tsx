import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "../atoms/Icon";
import { Text } from "../atoms/Text";

export interface DisclosureProps {
  /** O convite. O padrão é a pergunta que a pessoa faria. */
  summary?: string;
  children: ReactNode;
  defaultOpen?: boolean;
  onToggle?: (open: boolean) => void;
  /**
   * Sempre aberta no largo (ADR-027): com ponteiro fino, o desktop, a seção
   * abre sozinha, o convite some e o texto dele vira o título da seção, sem
   * nada para tocar. No toque, ela é a de sempre. É a seção de Privacidade no
   * desktop, onde há espaço para tudo à vista.
   */
  wideOpen?: boolean;
  /**
   * O elemento do título que aparece no largo (`wideOpen`): um cabeçalho, para
   * quem navega por cabeçalhos achar a seção. Padrão `h2`, abaixo do título
   * da tela.
   */
  wideTitleAs?: "h2" | "h3" | "h4";
  className?: string | undefined;
}

/**
 * A explicação que fica guardada até alguém pedir.
 *
 * Ela existe por causa de um defeito medido no desenho: quase todo cartão
 * terminava se explicando em letra miúda. Cada frase, isolada, era boa; juntas
 * viravam um professor que não para de falar. A regra que saiu dali é UMA
 * EXPLICAÇÃO POR TELA — a que justifica uma decisão de produto com a qual a
 * pessoa pode discordar fica visível; o resto vem para cá.
 *
 * O teste para saber o que guardar aqui: se a frase explica algo que a tela já
 * mostra, ela não precisa existir nem aberta nem fechada.
 *
 * É `<details>`/`<summary>` do navegador, e não um acordeão de React com
 * `aria-expanded` escrito à mão. O elemento nativo já vem com estado, teclado,
 * anúncio no leitor de tela, busca da página encontrando o texto fechado e
 * impressão abrindo tudo. Reimplementar isso é assinar a manutenção de quatro
 * comportamentos para ganhar zero.
 */
/** O largo, a mesma pergunta do título de tela e do número grande: o ponteiro fino. */
export const DISCLOSURE_WIDE_QUERY = "(pointer: fine)";

/** O largo agora, e a cada mudança; `false` onde não há `matchMedia`. */
function useLargo(ligado: boolean): boolean {
  const [largo, setLargo] = useState(false);
  useEffect(() => {
    if (!ligado || typeof globalThis.matchMedia !== "function") return undefined;
    const consulta = globalThis.matchMedia(DISCLOSURE_WIDE_QUERY);
    const aplicar = () => setLargo(consulta.matches);
    aplicar();
    consulta.addEventListener("change", aplicar);
    return () => consulta.removeEventListener("change", aplicar);
  }, [ligado]);
  return ligado && largo;
}

export function Disclosure({
  summary = "por quê?",
  children,
  defaultOpen = false,
  onToggle,
  wideOpen = false,
  wideTitleAs = "h2",
  className,
}: DisclosureProps) {
  const ref = useRef<HTMLDetailsElement>(null);
  const largo = useLargo(wideOpen);
  useEffect(() => {
    if (largo && ref.current && !ref.current.open) ref.current.open = true;
  }, [largo]);
  const classe = ["co-disclosure", wideOpen ? "co-disclosure--wide-open" : null, className].filter(Boolean).join(" ");
  return (
    <details
      ref={ref}
      className={classe}
      open={defaultOpen}
      data-wide-open={wideOpen ? "true" : undefined}
      data-wide={largo ? "true" : undefined}
      onToggle={(evento) => onToggle?.(evento.currentTarget.open)}
    >
      <summary className="co-disclosure__summary">
        <Icon className="co-disclosure__chevron" name="chevron-down" size={15} />
        <Text as="span" variant="footnote" tone="secondary">
          {summary}
        </Text>
      </summary>
      <div className="co-disclosure__body">
        {wideOpen ? (
          <Text as={wideTitleAs} variant="callout" weight="semibold" className="co-disclosure__wide-title">
            {summary}
          </Text>
        ) : null}
        <Text variant="footnote" tone="muted" style={{ textWrap: "pretty" }}>
          {children}
        </Text>
      </div>
    </details>
  );
}
