import { useEffect, useId, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { Icon } from "../atoms/Icon";
import { Text } from "../atoms/Text";
import { AoSair, calar, levarEmbora, poseDe, retomar, temSaida, type Pose } from "./saida";

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /**
   * `overlay` (padrão) sobe do rodapé por cima da tela — o gesto do telefone.
   * `inline` abre DENTRO do cartão que o chamou, sem véu e sem prender o foco:
   * é o mesmo painel quando há largura sobrando.
   *
   * Esta prop é a regra "largura nunca vira modal" escrita como código. No
   * desktop, trocar a porção de uma refeição não pode escurecer a tela inteira
   * e esconder a conta do dia — que é justamente o número que faz a pessoa
   * escolher a porção. Quem quiser o contrário tem de escrever `overlay` e
   * olhar para a palavra.
   */
  mode?: "overlay" | "inline";
  /**
   * O papel da folha em `overlay`. `dialog` (padrão) é a folha que a pessoa
   * abre para fazer algo. `alertdialog` é a que interrompe para pedir uma
   * resposta — a confirmação de uma ação destrutiva —: o leitor de tela a
   * anuncia como alerta e lê o corpo junto do título (`aria-describedby`).
   * Em `inline` a folha é um `group` e a prop não muda nada.
   */
  role?: "dialog" | "alertdialog";
  /**
   * Só vale em `overlay`. `fixed` gruda na janela; `absolute` faz o mesmo dentro
   * de uma moldura posicionada — a pré-visualização de aparelho no catálogo.
   */
  position?: "fixed" | "absolute";
  /**
   * A altura do painel em `overlay` (ADR-020).
   *
   * - `auto` (padrão): a altura é a do conteúdo, até 88% da janela.
   * - `full`: o card flutuante em tela cheia. O painel ocupa a janela inteira
   *   menos uma faixa do véu no topo (24px abaixo do relógio e da ilha), com a
   *   área segura de baixo por dentro. A altura é ESTÁVEL: não muda com o
   *   conteúdo, então trocar de aba ou de card no corpo não faz o painel
   *   pular. O cabeçalho e o `footer` ficam fixos, e o corpo ocupa o resto e
   *   rola INTEIRO quando o conteúdo não cabe (320px, letra a 200%): nada que
   *   está direto nele encolhe para rolar por dentro. Um `Deck` direto no
   *   corpo cresce até o rodapé, com as setas embaixo.
   *
   * A largura não muda: os mesmos 520px de teto, e a linha continua curta numa
   * janela larga. Em `inline`, `size` não muda nada: o painel abre no fluxo,
   * com a altura do conteúdo, e não há janela para encher.
   */
  size?: "auto" | "full";
  /** A faixa de ações no rodapé do painel. */
  footer?: ReactNode;
  /**
   * Como o `footer` arruma o que recebe: lado a lado (`row`, o padrão) ou um
   * embaixo do outro, cada um na largura da folha (`stack`), para botões com
   * rótulo comprido.
   */
  footerLayout?: "row" | "stack";
  /**
   * Onde o foco pousa ao abrir. Sem isso, pousa no próprio painel, e o leitor
   * de tela lê o título.
   *
   * - `"first-field"`: o primeiro campo do corpo (`input`, `select` ou
   *   `textarea` ligado) — a folha que existe para buscar ou digitar, em que a
   *   pessoa abre e já escreve.
   * - um `ref`: o elemento dele, para o alvo que não é campo. Numa
   *   confirmação destrutiva, o "Cancelar" — nunca a ação que apaga.
   *
   * Sem alvo na hora de abrir (o `ref` vazio, o corpo sem campo), o foco fica
   * no painel.
   *
   * É a ÚNICA forma de focar algo dentro da folha ao abrir. Quem foca sozinho
   * (`autoFocus`, um `ref` que chama `focus()`, um efeito do filho) roda antes
   * do efeito da folha, que então grava o próprio campo como quem abriu — e o
   * foco cai no começo da página ao fechar. Aqui a folha grava quem abriu
   * PRIMEIRO, e só então move o foco.
   */
  initialFocus?: RefObject<HTMLElement | null> | "first-field" | undefined;
  className?: string | undefined;
}

/** Os campos que `initialFocus="first-field"` procura no corpo, na ordem do documento. */
const CAMPOS = [
  'input:not([disabled]):not([type="hidden"])',
  "select:not([disabled])",
  "textarea:not([disabled])",
].join(", ");

const FOCALIZAVEIS = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "summary",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

/** A folha que está saindo: onde ela está agora, e como tirá-la do caminho. */
interface FolhaDeSaida {
  pose: () => { painel: Pose; veu: Pose };
  tirar: () => void;
}

const pecasDe = (camada: HTMLElement) => ({
  painel: camada.querySelector<HTMLElement>(":scope > .co-sheet"),
  veu: camada.querySelector<HTMLElement>(":scope > button"),
  corpo: camada.querySelector<HTMLElement>(":scope > .co-sheet > .co-sheet__body"),
});

/**
 * O escudo da folha que sai: o toque atravessa o fantasma, que é `inert`, e o
 * segundo toque de um toque duplo no "×" acionaria o botão que estava atrás.
 * Transparente e fora do fantasma, ele recebe esse toque e não faz nada, nem
 * tira o foco de quem o recebeu de volta.
 */
function escudar(fantasma: HTMLElement): HTMLElement {
  const escudo = document.createElement("div");
  escudo.className = "co-sheet-shield";
  escudo.setAttribute("aria-hidden", "true");
  const { position } = fantasma.dataset;
  if (position !== undefined) escudo.dataset["position"] = position;
  escudo.addEventListener("mousedown", (evento) => evento.preventDefault());
  fantasma.after(escudo);
  return escudo;
}

/**
 * O React vai tirar a camada do documento agora. Lê onde ela está, e, na mesma
 * tarefa, antes de qualquer pintura, devolve o PRÓPRIO nó ao lugar como
 * fantasma: outra classe (as barras de baixo já se rearmam, ADR-013), sem papel,
 * sem foco e sem toque. Desce até fora e se remove, com o escudo.
 */
function despedir(camada: HTMLElement | null, guardar: (saida: FolhaDeSaida | null) => void): void {
  if (!temSaida(camada)) return;
  const { painel, veu, corpo } = pecasDe(camada);
  const [pai, seguinte] = [camada.parentNode, camada.nextSibling];
  if (!painel || !veu || !pai) return;
  const [doPainel, doVeu, rolagem] = [poseDe(painel), poseDe(veu), corpo?.scrollTop ?? 0];
  queueMicrotask(() => {
    // Ainda no documento: o React só refez o efeito, e a folha não saiu.
    if (camada.isConnected || !pai.isConnected) return;
    camada.className = "co-sheet-ghost";
    calar(camada);
    pai.insertBefore(camada, seguinte?.parentNode === pai ? seguinte : null);
    if (corpo) corpo.scrollTop = rolagem;
    const escudo = escudar(camada);
    const tirar = levarEmbora(
      [
        { alvo: painel, de: doPainel, para: "translateY(100%)" },
        { alvo: veu, de: doVeu },
      ],
      () => {
        camada.remove();
        escudo.remove();
        guardar(null);
      },
    );
    guardar({ pose: () => ({ painel: poseDe(painel), veu: poseDe(veu) }), tirar });
  });
}

/**
 * Foca sem que o navegador role a página atrás do alvo: a folha ainda está
 * embaixo da tela, a caminho, e é ele que vem até o lugar. Só rola o que está
 * DENTRO dela, para um alvo no meio de um corpo comprido ficar à vista — com o
 * foco no próprio painel, nada rola.
 */
function focarNaFolha(alvo: HTMLElement, painel: HTMLElement) {
  alvo.focus({ preventScroll: true });
  if (alvo === painel) return;
  for (let caixa = alvo.parentElement; caixa !== null && caixa !== painel; caixa = caixa.parentElement) {
    if (caixa.scrollHeight > caixa.clientHeight) mostrarNaCaixa(alvo, caixa);
  }
}

/** O que o anel de foco ocupa fora do controle: 2px de afastamento e 2px de traço. */
const ANEL = 4;

/**
 * Rola a caixa o mínimo para o alvo aparecer com o anel de foco inteiro.
 *
 * O que aparece é o `Field`, e não só o controle: quem chega ao campo lê o
 * rótulo, a dica e o erro sem rolar. Um campo mais alto que a caixa não cabe
 * inteiro, e aí quem fica à vista é o controle.
 */
function mostrarNaCaixa(alvo: HTMLElement, caixa: HTMLElement) {
  const [c, estilo] = [caixa.getBoundingClientRect(), getComputedStyle(caixa)];
  const topo = c.top + Math.max(ANEL, Number.parseFloat(estilo.scrollPaddingTop) || 0);
  const base = c.bottom - Math.max(ANEL, Number.parseFloat(estilo.scrollPaddingBottom) || 0);
  // O anel de um campo de texto é da moldura, e não do `input` dentro dela.
  const controle = alvo.closest(".co-input, .co-search") ?? alvo;
  const campo = (alvo.closest(".co-field") ?? controle).getBoundingClientRect();
  const a = campo.height <= base - topo ? campo : controle.getBoundingClientRect();
  if (a.top < topo) caixa.scrollTop -= topo - a.top;
  else if (a.bottom > base) caixa.scrollTop += Math.min(a.bottom - base, a.top - topo);
}

/**
 * O painel que abre por cima (telefone) ou por dentro (desktop).
 *
 * Um componente só para os dois, e não dois componentes, porque é o MESMO
 * painel: mesmo título, mesmo conteúdo, mesmas ações. Separar em `Sheet` e
 * `Panel` faria as duas versões divergirem no primeiro ajuste feito com pressa
 * — e a que diverge é sempre a que menos gente testa.
 *
 * Em `overlay` ele é um diálogo de verdade: `aria-modal`, foco que entra ao
 * abrir (no painel, ou no `initialFocus`), Tab que dá a volta dentro do painel,
 * Esc que fecha e foco que VOLTA para quem abriu. Esse último é o que mais falta por aí: sem ele, fechar o
 * painel joga o teclado no começo da página, e quem navega sem mouse perde o
 * lugar que levou vinte teclas para alcançar.
 *
 * Em `inline` não há `aria-modal`, véu nem Tab que dá a volta, e também é de
 * propósito: prender o foco num painel que a pessoa vê ao lado do resto da tela
 * é prender sem motivo. O foco entra e volta do mesmo jeito — quem abriu o
 * painel pelo teclado continua de onde estava ao fechá-lo.
 *
 * Em `overlay`, a folha passa os primeiros 400ms sem receber PONTEIRO (o
 * teclado, não) — o painel, o que está nele e o véu: o segundo toque de um
 * toque duplo no botão que abriu cai na camada, e não no controle que subiu
 * embaixo do dedo. O relógio é o da folha: o que entra nela depois dos 400ms
 * (um resultado de busca) é tocável na hora. Quando ela fecha, as abas e a
 * barra de ação da `Screen` se rearmam pelo mesmo tempo. Em `inline` nada se
 * arma: o painel abre no fluxo, e não por cima (ADR-013, adendo 1.8.2).
 *
 * Em `overlay`, o corpo que rola é uma parada do Tab, uma região com o nome do
 * título: é assim que quem usa teclado rola uma folha só de texto (ADR-018).
 *
 * Com `size="full"`, a `overlay` é o card flutuante em tela cheia: altura
 * estável, cabeçalho e rodapé fixos, e o corpo que rola inteiro (ADR-020).
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
  mode = "overlay",
  role = "dialog",
  position = "fixed",
  size = "auto",
  footer,
  footerLayout = "row",
  initialFocus,
  className,
}: SheetProps) {
  const painel = useRef<HTMLDivElement>(null);
  const corpo = useRef<HTMLDivElement>(null);
  const camada = useRef<HTMLDivElement>(null);
  /** A camada desta abertura: o React zera a `ref` antes de a folha sair. */
  const aberta = useRef<HTMLDivElement | null>(null);
  const saindo = useRef<FolhaDeSaida | null>(null);
  const quemAbriu = useRef<HTMLElement | null>(null);
  const idTitulo = useId();
  const idCorpo = useId();
  const sobreposto = mode === "overlay";

  // Reaberta no meio da saída, ela volta de onde estava, e não do rodapé.
  useLayoutEffect(() => {
    if (!open || camada.current === null) return;
    aberta.current = camada.current;
    const antes = saindo.current;
    if (antes === null) return;
    const pose = antes.pose();
    antes.tirar();
    const { veu } = pecasDe(camada.current);
    retomar(painel.current, pose.painel, "--co-duration-slow");
    retomar(veu, pose.veu, "--co-duration-base");
  }, [open]);

  // Só `open` dispara: o alvo é lido na hora de abrir. Reabrir o efeito
  // porque o `initialFocus` mudou de identidade devolveria o foco a quem abriu
  // no meio da folha aberta.
  useEffect(() => {
    if (!open) return;

    // A ordem é o contrato: grava quem abriu ANTES de mover o foco. Ao
    // contrário, quem abriu passa a ser o próprio alvo, que some ao fechar.
    const anterior = document.activeElement;
    quemAbriu.current = anterior instanceof HTMLElement ? anterior : null;

    const alvo =
      initialFocus === "first-field"
        ? corpo.current?.querySelector<HTMLElement>(CAMPOS)
        : initialFocus?.current;
    const destino = alvo ?? painel.current;
    // Em `inline` a folha está no fluxo, e rolar até ela é o que a mostra.
    if (sobreposto && destino && painel.current) focarNaFolha(destino, painel.current);
    else destino?.focus();

    return () => {
      quemAbriu.current?.focus();
    };
  }, [open]);

  if (!open) return null;

  function aoTeclar(evento: KeyboardEvent<HTMLDivElement>) {
    if (evento.key === "Escape") {
      evento.stopPropagation();
      onClose();
      return;
    }

    if (evento.key !== "Tab" || !sobreposto) return;

    const alvos = painel.current?.querySelectorAll<HTMLElement>(FOCALIZAVEIS) ?? [];
    const primeiro = alvos[0];
    const ultimo = alvos[alvos.length - 1];
    if (!primeiro || !ultimo) return;

    if (evento.shiftKey && document.activeElement === primeiro) {
      evento.preventDefault();
      ultimo.focus();
    } else if (!evento.shiftKey && document.activeElement === ultimo) {
      evento.preventDefault();
      primeiro.focus();
    }
  }

  const classe = className ? `co-sheet ${className}` : "co-sheet";

  const painelJsx = (
    <div
      ref={painel}
      className={classe}
      data-mode={sobreposto ? undefined : "inline"}
      data-size={sobreposto && size === "full" ? "full" : undefined}
      role={sobreposto ? role : "group"}
      aria-modal={sobreposto ? true : undefined}
      aria-labelledby={idTitulo}
      aria-describedby={sobreposto && role === "alertdialog" ? idCorpo : undefined}
      tabIndex={-1}
      onKeyDown={aoTeclar}
    >
      <div className="co-sheet__header">
        <Text id={idTitulo} as="h2" variant="headline" weight="semibold">
          {title}
        </Text>
        <button type="button" className="co-sheet__close" aria-label="Fechar" onClick={onClose}>
          <Icon name="close" size={18} />
        </button>
      </div>

      {/*
        Em `overlay` o corpo rola (a folha tem altura máxima), e um corpo que
        rola sem nada focável dentro — uma folha só de leitura, com
        ingredientes e passos — não se rola pelo teclado: o WebKit não faz do
        contêiner que rola uma parada do Tab (WCAG 2.1.1; axe
        `scrollable-region-focusable`). Então ele é focável e se anuncia como
        região com o título da folha. Sempre, e não só quando rola: a altura
        muda com o conteúdo, a rotação e o texto a 200%, e uma parada de Tab que
        aparece e some no meio da folha aberta é pior que uma a mais (ADR-018).
        Em `inline` o corpo não tem altura máxima e não rola: nada muda.
      */}
      <div
        ref={corpo}
        id={sobreposto && role === "alertdialog" ? idCorpo : undefined}
        className="co-sheet__body"
        role={sobreposto ? "region" : undefined}
        aria-labelledby={sobreposto ? idTitulo : undefined}
        tabIndex={sobreposto ? 0 : undefined}
      >
        {children}
      </div>

      {footer ? (
        <div className="co-sheet__footer" data-layout={footerLayout === "row" ? undefined : footerLayout}>
          {footer}
        </div>
      ) : null}
    </div>
  );

  if (!sobreposto) return painelJsx;

  return (
    <div ref={camada} className="co-sheet-overlay" data-position={position === "fixed" ? undefined : position}>
      <AoSair
        fazer={() =>
          despedir(aberta.current, (saida) => {
            saindo.current = saida;
          })
        }
      />
      {/*
        O véu fecha ao ser tocado, e ele é um `<button>` para que isso não seja
        um `<div>` com `onClick` — mas ele fica FORA da ordem do Tab e sem nome
        visível: quem usa teclado tem o Esc e o botão de fechar, e mais um alvo
        anônimo no caminho só atrapalha.
      */}
      <button
        type="button"
        className="co-sheet-overlay__veil"
        tabIndex={-1}
        aria-hidden="true"
        onClick={onClose}
      />
      {painelJsx}
    </div>
  );
}
