import { Icon, type IconName } from "../atoms/Icon";
import type { ScreenAction } from "./GlassLayer";
import { GlassTabBar } from "./GlassTabBar";

export interface TabItem<T extends string> {
  value: T;
  label: string;
  icon: IconName;
}

export interface TabBarProps<T extends string> {
  /** Obrigatório: uma navegação sem nome é mais uma lista de links no leitor de tela. */
  label: string;
  items: readonly TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  /**
   * `fixed` (padrão) gruda no rodapé da janela e deixa o conteúdo rolar por
   * baixo do vidro. `absolute` faz o mesmo dentro de uma moldura posicionada —
   * a pré-visualização de aparelho no catálogo. `static` é para quem já tem o
   * próprio rodapé.
   *
   * Com `fixed`, a tela precisa reservar o espaço embaixo — `Screen` com
   * `tabBar` faz isso. Sem a reserva, a última linha da lista fica atrás da
   * barra e ninguém alcança: o defeito clássico de barra translúcida, que não
   * aparece no desenho, só no polegar.
   */
  position?: "fixed" | "absolute" | "static";
  /**
   * `bar` (padrão) é a barra opaca de sempre. `glass` é a cápsula flutuante de
   * vidro do celular (ADR-030): os mesmos destinos, os ícones da família dos
   * cheios (`fill-hoje`, `fill-livro`…), e a regra de rolagem — ela encolhe ao
   * descer e abre ao subir.
   */
  variant?: "bar" | "glass";
  /**
   * Com `variant="glass"`: a barra sem transparência, para o "Menu sólido" do
   * app. Quem pede menos transparência ou mais contraste ao sistema já a
   * recebe sólida, sem esta prop.
   */
  solid?: boolean;
  /** Com `variant="glass"`: a ação desta tela, no botão de vidro ao lado da cápsula. */
  action?: ScreenAction | undefined;
  className?: string | undefined;
}

/**
 * A barra de abas que flutua sobre o conteúdo.
 *
 * A aba atual muda de COR, de PESO e ganha `aria-current="page"`. Três sinais
 * para a mesma informação, e é de propósito: cor sozinha não é sinal (ADR-005).
 * Quem não separa ametista de cinza ainda lê o rótulo mais pesado; quem usa
 * leitor de tela ouve "página atual".
 *
 * São botões dentro de um `<nav>`, e não links, porque aqui a troca de aba é
 * estado do aplicativo. Num app com rotas de verdade, troque por `<a>` — o
 * `aria-current` continua valendo igual.
 *
 * Os destinos ignoram o PONTEIRO por 400ms ao entrar no documento e quando uma
 * `Sheet` `overlay` fecha (o teclado, não): o rodapé da folha fica em cima das
 * abas, e o segundo toque de um toque duplo nele não troca de aba (ADR-013,
 * adendo 1.8.2). Trocar de aba não os remonta, e não os arma.
 *
 * Com `variant="glass"`, é a cápsula de vidro da camada de baixo (ADR-030).
 */
export function TabBar<T extends string>({
  label,
  items,
  value,
  onChange,
  position = "fixed",
  variant = "bar",
  solid = false,
  action,
  className,
}: Readonly<TabBarProps<T>>) {
  if (variant === "glass") {
    return (
      <GlassTabBar
        label={label}
        items={items}
        value={value}
        onChange={onChange}
        position={position}
        solid={solid}
        action={action}
        className={className}
      />
    );
  }
  const classe = className ? `co-tabbar ${className}` : "co-tabbar";
  return (
    <nav
      className={classe}
      aria-label={label}
      data-position={position === "fixed" ? undefined : position}
    >
      {items.map((item) => {
        const atual = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            className="co-tabbar__item"
            aria-current={atual ? "page" : undefined}
            onClick={() => onChange(item.value)}
          >
            <span className="co-tabbar__icon">
              <Icon name={item.icon} size={22} />
            </span>
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}
