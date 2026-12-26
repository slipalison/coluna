import { useId, useRef, type CSSProperties, type KeyboardEvent } from "react";
import { Text } from "../atoms/Text";

export interface SegmentedOption<T extends string> {
  value: T;
  /** O texto à vista na opção. */
  label: string;
  /**
   * O nome falado da opção, quando o texto à vista é curto demais para quem só
   * ouve: "3" na tela, "3 refeições" no leitor de tela. O texto à vista tem de
   * estar no nome (WCAG 2.5.3): quem diz "clicar em 3" acha a opção. Se ele não
   * estiver, o nome sai com o texto à vista na frente. Sem isto, o nome é o
   * próprio `label`.
   */
  accessibleLabel?: string | undefined;
}

export interface SegmentedControlProps<T extends string> {
  /** Obrigatório: um grupo de escolha sem nome é mudo no leitor de tela. */
  label: string;
  /**
   * Mostra o `label` em cima do grupo, visível, com o estilo do rótulo do
   * `Field` (o versalete). O nome do grupo passa a ser esse texto, por
   * `aria-labelledby`, e não um `aria-label` invisível: o que se vê é o que o
   * leitor de tela lê (WCAG 2.5.3). Sem ele (o padrão), o nome é o `label`
   * invisível, para quando o título da seção já diz o que se escolhe.
   */
  legend?: boolean;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  full?: boolean;
  /**
   * `lg` tem as opções na letra de corpo (17px), para a escolha que é o assunto
   * da tela. O padrão, `md`, é a letra de 13px do controle ao lado do conteúdo.
   */
  size?: "md" | "lg";
  /**
   * Vai para o elemento de fora: o grupo, ou o embrulho (`.co-segmented-field`)
   * quando há `legend`, que é o que ocupa o lugar do controle na tela.
   */
  className?: string | undefined;
}

/**
 * O nome da opção, com o texto à vista sempre dentro dele (WCAG 2.5.3). Sem
 * `accessibleLabel`, nenhum `aria-label`: o nome é o conteúdo do botão.
 */
function nomeDaOpcao(rotulo: string, nome: string | undefined): string | undefined {
  if (nome === undefined) return undefined;
  const minusculas = (texto: string) => texto.toLocaleLowerCase("pt-BR");
  return minusculas(nome).includes(minusculas(rotulo)) ? nome : `${rotulo}, ${nome}`;
}

/**
 * Escolha única entre poucas opções visíveis ao mesmo tempo.
 *
 * É `radiogroup`, e não um punhado de botões: com `role="radio"` o leitor de
 * tela anuncia "2 de 4, marcado", que é a informação que falta num grupo de
 * botões comuns.
 *
 * A navegação é por SETA, não por Tab, com tabindex itinerante — um grupo de
 * seis opções que exige seis Tabs para atravessar é um grupo que ninguém
 * atravessa. É o comportamento que o padrão WAI-ARIA descreve para este
 * controle, e o que o usuário de teclado já espera de um rádio.
 */
export function SegmentedControl<T extends string>({
  label,
  legend = false,
  options,
  value,
  onChange,
  full = false,
  size = "md",
  className,
}: SegmentedControlProps<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const idLegenda = useId();
  const classeDeFora = (base: string) => (className ? `${base} ${className}` : base);

  // Onde o tabindex itinerante pousa quando NENHUMA opção casa o `value`.
  //
  // Sem isto o grupo inteiro fica em `-1` e desaparece da ordem do Tab: quem
  // chega pelo teclado passa por cima dele e não tem como responder. O tipo de
  // `value` não deixa esse estado ser pedido de propósito, mas ele chega
  // sozinho — um valor que veio do servidor e não está na lista, uma opção
  // removida, um `"" as T`. É o que o WAI-ARIA manda para o grupo sem resposta:
  // a primeira opção segura o Tab, e as setas cuidam do resto.
  const escolhida = options.findIndex((opcao) => opcao.value === value);
  const noTab = escolhida === -1 ? 0 : escolhida;

  function mover(indice: number, passo: number) {
    const total = options.length;
    if (total === 0) return;
    // Circular: da última a seta para a direita volta à primeira. Parar na
    // ponta obriga a voltar apertando a seta contrária N vezes.
    const proximo = (indice + passo + total) % total;
    const opcao = options[proximo];
    if (!opcao) return;
    onChange(opcao.value);
    refs.current[proximo]?.focus();
  }

  function aoTeclar(evento: KeyboardEvent<HTMLButtonElement>, indice: number) {
    switch (evento.key) {
      case "ArrowRight":
      case "ArrowDown":
        evento.preventDefault();
        mover(indice, 1);
        break;
      case "ArrowLeft":
      case "ArrowUp":
        evento.preventDefault();
        mover(indice, -1);
        break;
      case "Home":
        evento.preventDefault();
        mover(-1, 1);
        break;
      case "End":
        evento.preventDefault();
        mover(0, -1);
        break;
      default:
        break;
    }
  }

  // Duas contas sobre os DADOS, e não medidas do DOM: quantas opções e o rótulo
  // mais longo. É com elas que o CSS decide quantas fileiras e de que largura
  // (`styles.css`, "controle segmentado"). Vão pela prop `style`, que o React
  // escreve pelo CSSOM, e não pelo atributo (ADR-024). Com `legend` vão no
  // embrulho, que também lê a largura, e o grupo as herda.
  const contas = {
    "--co-seg-n": options.length,
    "--co-seg-chars": Math.max(0, ...options.map((opcao) => [...opcao.label].length)),
  } as CSSProperties;

  const tamanho = size === "md" ? undefined : size;
  const grupo = (
    <div
      className={legend ? "co-segmented" : classeDeFora("co-segmented")}
      role="radiogroup"
      aria-label={legend ? undefined : label}
      aria-labelledby={legend ? idLegenda : undefined}
      data-full={full ? "true" : undefined}
      data-size={tamanho}
      style={legend ? undefined : contas}
    >
      {options.map((opcao, indice) => {
        const marcado = opcao.value === value;
        return (
          <button
            key={opcao.value}
            ref={(no) => {
              refs.current[indice] = no;
            }}
            type="button"
            role="radio"
            aria-checked={marcado}
            aria-label={nomeDaOpcao(opcao.label, opcao.accessibleLabel)}
            // Só uma opção entra na ordem do Tab; as outras se alcançam pelas
            // setas. É o que faz o grupo custar um Tab, e não N — e `noTab`
            // garante que essa uma exista mesmo sem resposta escolhida.
            tabIndex={indice === noTab ? 0 : -1}
            className="co-segmented__option"
            onClick={() => onChange(opcao.value)}
            onKeyDown={(evento) => aoTeclar(evento, indice)}
          >
            {opcao.label}
          </button>
        );
      })}
    </div>
  );

  if (!legend) return grupo;
  // A legenda e o grupo juntos, com o respiro do rótulo do `Field` até o
  // controle: os dois se leem como uma peça só.
  return (
    <div
      className={classeDeFora("co-segmented-field")}
      data-full={full ? "true" : undefined}
      data-size={tamanho}
      style={contas}
    >
      <Text as="span" id={idLegenda} variant="label" tone="subtle" className="co-segmented__legend">
        {label}
      </Text>
      {grupo}
    </div>
  );
}
