import { useEffect, useId, useRef, useState, type ReactNode, type Ref } from "react";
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
  /**
   * Faz da peça uma SEÇÃO da tela (ADR-027, adendo): o `summary` vira um
   * cabeçalho deste nível, presente aberta e fechada, com o botão que abre e
   * fecha dentro dele, e o corpo sai na letra de texto, e não na nota. Sem
   * `titleAs` e sem `alwaysOpen`, é a dobra de sempre.
   */
  titleAs?: "h2" | "h3" | "h4" | undefined;
  /**
   * Na seção: o app a mantém aberta, e não há nada para tocar — fica o título e
   * o corpo. Quem decide quando (o desktop, pela largura que ele escolher) é o
   * app. Quem passa esta prop, `true` ou `false`, recebe a seção, com `h2` se
   * `titleAs` não vier: a árvore não troca quando o valor muda, e o que está no
   * corpo não se perde. Na seção, `wideOpen` e `wideTitleAs` não valem.
   */
  alwaysOpen?: boolean | undefined;
  /**
   * Na seção: o cabeçalho, para o app levar o foco ao título (`focus()`), ao
   * abrir um caminho que aponta para a seção. Ele recebe foco por programa
   * (`tabindex="-1"`), sem entrar na ordem do Tab.
   */
  titleRef?: Ref<HTMLHeadingElement> | undefined;
  /**
   * Na seção: a linha de apoio sob o título, o resumo do que há dentro, à vista
   * só com a seção fechada. O toque nela também abre; é a descrição do botão
   * (`aria-describedby`), e não entra no nome nem no cabeçalho. Sozinha, sem `titleAs` e sem `alwaysOpen`, não vale.
   */
  description?: string | undefined;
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
 *
 * A exceção é a SEÇÃO (`titleAs`, ADR-027, adendo): há leitor de tela que lê o
 * `<summary>` como botão e perde o nível do cabeçalho que está dentro. Ali o desenho é o do padrão de acordeão do WAI-ARIA — o cabeçalho com
 * o `<button aria-expanded>` dentro —, e o teclado continua o do botão.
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

/**
 * A seção aberta ou fechada. Como no `<details>`, uma troca de `defaultOpen`
 * depois de montada reaplica o valor: é o que acontece quando o caminho do app
 * passa a apontar para a seção.
 */
function useAberta(inicial: boolean) {
  const [estado, definir] = useState({ inicial, aberta: inicial });
  if (estado.inicial !== inicial) definir({ inicial, aberta: inicial });
  return [estado.aberta, (aberta: boolean) => definir({ inicial, aberta })] as const;
}

type SecaoProps = Readonly<
  Pick<DisclosureProps, "children" | "onToggle" | "titleRef" | "description" | "className"> & {
    summary: string;
    defaultOpen: boolean;
    titleAs: "h2" | "h3" | "h4";
    alwaysOpen: boolean;
  }
>;

function Secao({
  summary,
  children,
  defaultOpen,
  onToggle,
  titleAs: Titulo,
  alwaysOpen,
  titleRef,
  description,
  className,
}: SecaoProps) {
  const [aberta, definir] = useAberta(defaultOpen);
  const idCorpo = useId();
  const idApoio = useId();
  const mostrada = alwaysOpen || aberta;
  const apoiada = !mostrada && Boolean(description);
  const texto = (
    <Text as="span" variant="headline">
      {summary}
    </Text>
  );
  function alternar() {
    definir(!aberta);
    onToggle?.(!aberta);
  }
  const cabecalho = (
    <Titulo ref={titleRef} className="co-disclosure__title" tabIndex={-1}>
      {alwaysOpen ? (
        texto
      ) : (
        <button
          type="button"
          className="co-disclosure__toggle"
          aria-expanded={aberta}
          aria-controls={idCorpo}
          aria-describedby={apoiada ? idApoio : undefined}
          onClick={alternar}
        >
          {texto}
          <Icon className="co-disclosure__chevron" name="chevron-down" size={20} />
        </button>
      )}
    </Titulo>
  );
  return (
    <div
      className={["co-disclosure", "co-disclosure--section", className].filter(Boolean).join(" ")}
      data-open={mostrada ? "true" : undefined}
      data-always-open={alwaysOpen ? "true" : undefined}
    >
      {description ? (
        <div className="co-disclosure__head">
          {cabecalho}
          {apoiada ? (
            <Text as="div" variant="footnote" tone="secondary" className="co-disclosure__description" id={idApoio}>
              {description}
            </Text>
          ) : null}
        </div>
      ) : (
        cabecalho
      )}
      <div className="co-disclosure__body" id={idCorpo} hidden={!mostrada}>
        <Text as="div" variant="body" style={{ textWrap: "pretty" }}>
          {children}
        </Text>
      </div>
    </div>
  );
}

export function Disclosure(props: Readonly<DisclosureProps>) {
  const { titleAs, alwaysOpen, titleRef, description, wideOpen, wideTitleAs, ...comum } = props;
  const { summary = "por quê?", defaultOpen = false } = comum;
  if (titleAs === undefined && alwaysOpen === undefined) {
    return <Dobra {...comum} summary={summary} defaultOpen={defaultOpen} wideOpen={wideOpen} wideTitleAs={wideTitleAs} />;
  }
  return (
    <Secao
      {...comum}
      summary={summary}
      defaultOpen={defaultOpen}
      titleAs={titleAs ?? "h2"}
      alwaysOpen={alwaysOpen ?? false}
      titleRef={titleRef}
      description={description}
    />
  );
}

type DobraProps = Readonly<
  Pick<DisclosureProps, "children" | "onToggle" | "className"> & {
    summary: string;
    defaultOpen: boolean;
    wideOpen: boolean | undefined;
    wideTitleAs: DisclosureProps["wideTitleAs"] | undefined;
  }
>;

function Dobra({
  summary,
  children,
  defaultOpen,
  onToggle,
  wideOpen = false,
  wideTitleAs = "h2",
  className,
}: DobraProps) {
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
