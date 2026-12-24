import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Icon } from "../atoms/Icon";

export interface TabsItem<T extends string> {
  value: T;
  /** O nome da aba, escrito: aba de ícone sozinho não tem de onde tirar o nome. */
  label: string;
  /** O painel que a aba mostra. */
  content: ReactNode;
}

export interface TabsProps<T extends string> {
  /** Obrigatório: o nome da fileira de abas ("Receita"), que o leitor de tela diz ao entrar nela. */
  label: string;
  items: readonly TabsItem<T>[];
  /** A aba aberta, controlada. Sem ela, as abas guardam a escolha sozinhas, a partir de `defaultValue`. */
  value?: T | undefined;
  defaultValue?: T | undefined;
  onChange?: ((value: T) => void) | undefined;
  className?: string | undefined;
}

/**
 * A largura, em px, do aviso de "há mais abas" em cada borda da fileira. A
 * folha usa o mesmo número (`--co-tabs-more`), e é a folga que a aba focada
 * guarda da borda, para o nome nunca ficar debaixo do aviso (adendo do
 * ADR-019).
 */
export const TABS_MORE = 40;

/** A posição e as medidas de uma aba dentro da fileira que rola, em px. */
export interface TabsScroll {
  /** Onde a aba começa, no conteúdo da fileira. */
  start: number;
  /** A largura da aba. */
  width: number;
  /** A largura à vista da fileira (`clientWidth`). */
  visible: number;
  /** Quanto a fileira já rolou. */
  scrolled: number;
}

/**
 * Para onde rolar a fileira para a aba ficar inteira e fora dos dois avisos.
 * Se já está, a fileira não anda. Se a aba não cabe entre os dois, ela fica no
 * meio; se não cabe nem na fileira, mostra o começo do nome.
 */
export function tabScrollLeft({ start, width, visible, scrolled }: TabsScroll): number {
  const minimo = start + width + TABS_MORE - visible;
  const maximo = start - TABS_MORE;
  if (minimo <= maximo) return Math.min(Math.max(scrolled, minimo), maximo);
  return start - Math.max(0, (visible - width) / 2);
}

/** O aviso de que há abas para aquele lado: a borda esmaecida e a seta. */
function More({ side }: Readonly<{ side: "start" | "end" }>) {
  return (
    <span className="co-tabs__more" data-side={side} aria-hidden="true">
      <Icon name={side === "start" ? "chevron-left" : "chevron-right"} size={16} />
    </span>
  );
}

/**
 * Abas dentro de um card: o mesmo card mostra "Ingredientes", "Preparo" e
 * "Macros", um painel de cada vez.
 *
 * É o padrão de abas do WAI-ARIA, com ativação automática: `tablist`, `tab` e
 * `tabpanel`, e a fileira custa um Tab só (tabindex itinerante). As setas para
 * os lados andam entre as abas e dão a volta na ponta; Home e End vão à
 * primeira e à última. A aba que recebe o foco é a que abre — com três ou
 * quatro painéis leves, abrir no foco é o que a pessoa espera.
 *
 * - **O painel rola por dentro** quando o conteúdo não cabe — letra a 200%, 320
 *   px, um card de altura fixa —, para os dois lados: a página nunca rola de
 *   lado por causa dele. Por isso o painel é uma parada do Tab (`tabIndex={0}`),
 *   como o corpo da folha (ADR-018): só de texto, ele não teria por onde ser
 *   rolado pelo teclado. O anel fica por dentro.
 * - **A fileira** tem o limite de controle, como o segmentado, e a aba aberta
 *   muda de fundo e de peso, e não só de cor. Nome comprido a 200% não empurra
 *   a página: a fileira rola de lado dentro de si, e a aba aberta e a focada
 *   entram à vista.
 * - **Há mais abas** e a fileira diz: a borda do lado que ainda tem conteúdo
 *   esmaece e leva uma seta. É desenho (`aria-hidden`, sem alvo próprio): o
 *   toque atravessa, e quem usa teclado ou leitor de tela já ouve "1 de 4".
 * - Os painéis fechados ficam montados e `hidden`: o que a pessoa rolou ou
 *   escreveu num deles continua lá.
 */
export function Tabs<T extends string>({
  label,
  items,
  value,
  defaultValue,
  onChange,
  className,
}: Readonly<TabsProps<T>>) {
  const base = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const [interno, definirInterno] = useState<T | undefined>(defaultValue);
  const pedido = value ?? interno;
  const achado = items.findIndex((item) => item.value === pedido);
  // Sem escolha que case, a primeira aba abre — um card sem painel nenhum é
  // um card vazio, e a fileira sem aba no Tab some da ordem do teclado.
  const aberta = achado === -1 ? 0 : achado;
  const classe = className ? `co-tabs ${className}` : "co-tabs";

  const fileira = useRef<HTMLDivElement>(null);
  const [antes, setAntes] = useState(false);
  const [depois, setDepois] = useState(false);

  const medir = useCallback(() => {
    const lista = fileira.current;
    if (!lista) return;
    // Um px de folga: com zoom, `scrollLeft` é fracionário e para aquém do fim.
    setAntes(lista.scrollLeft > 1);
    setDepois(lista.scrollWidth - lista.clientWidth - lista.scrollLeft > 1);
  }, []);

  // Só a fileira rola: `scrollIntoView` levaria a página e os ancestrais junto.
  const mostrar = useCallback(
    (aba: HTMLElement | null | undefined) => {
      const lista = fileira.current;
      if (!lista || !aba) return;
      const destino = tabScrollLeft({
        start: aba.offsetLeft,
        width: aba.offsetWidth,
        visible: lista.clientWidth,
        scrolled: lista.scrollLeft,
      });
      if (destino !== lista.scrollLeft) lista.scrollLeft = destino;
      medir();
    },
    [medir],
  );

  const nomes = items.map((item) => item.label).join("\n");
  useEffect(() => {
    mostrar(refs.current[aberta]);
    // A letra ampliada, a janela que gira e o painel que deixa de estar
    // escondido mudam as medidas sem mudar nenhuma prop.
    if (typeof ResizeObserver === "undefined") return;
    const observador = new ResizeObserver(() => {
      const focada = refs.current.find((aba) => aba !== null && aba === document.activeElement);
      mostrar(focada ?? refs.current[aberta]);
    });
    for (const no of [fileira.current, ...refs.current]) {
      if (no) observador.observe(no);
    }
    return () => observador.disconnect();
  }, [aberta, nomes, mostrar]);

  function abrir(indice: number) {
    const item = items[indice];
    if (!item) return;
    if (value === undefined) definirInterno(item.value);
    onChange?.(item.value);
    refs.current[indice]?.focus();
  }

  function aoTeclar(evento: KeyboardEvent<HTMLButtonElement>, indice: number) {
    const total = items.length;
    switch (evento.key) {
      case "ArrowRight":
        evento.preventDefault();
        abrir((indice + 1) % total);
        break;
      case "ArrowLeft":
        evento.preventDefault();
        abrir((indice - 1 + total) % total);
        break;
      case "Home":
        evento.preventDefault();
        abrir(0);
        break;
      case "End":
        evento.preventDefault();
        abrir(total - 1);
        break;
      default:
        break;
    }
  }

  return (
    <div className={classe}>
      <div className="co-tabs__strip">
        <div ref={fileira} className="co-tabs__list" role="tablist" aria-label={label} onScroll={medir}>
          {items.map((item, indice) => {
            const marcada = indice === aberta;
            return (
              <button
                key={item.value}
                ref={(no) => {
                  refs.current[indice] = no;
                }}
                id={`${base}-aba-${indice}`}
                type="button"
                role="tab"
                aria-selected={marcada}
                aria-controls={`${base}-painel-${indice}`}
                tabIndex={marcada ? 0 : -1}
                className="co-tabs__tab"
                onClick={() => abrir(indice)}
                onFocus={(evento) => mostrar(evento.currentTarget)}
                onKeyDown={(evento) => aoTeclar(evento, indice)}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        {antes ? <More side="start" /> : null}
        {depois ? <More side="end" /> : null}
      </div>
      {items.map((item, indice) => (
        <div
          key={item.value}
          id={`${base}-painel-${indice}`}
          role="tabpanel"
          aria-labelledby={`${base}-aba-${indice}`}
          tabIndex={0}
          hidden={indice !== aberta}
          className="co-tabs__panel"
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}
