import { act, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode, useRef, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Input } from "./atoms/Input";
import { Deck } from "./molecules/Deck";
import { Field } from "./molecules/Field";
import { Sheet } from "./molecules/Sheet";
import { Toast } from "./molecules/Toast";
import { bloco } from "./test/folha";
import { comRelogio, menosMovimento } from "./test/relogio";
import "./styles.css";

/**
 * A saída e a troca que continuam de onde estão (ADR-032): quem abre e fecha
 * depressa, toca duas vezes ou pega no meio vê a peça seguir dali. O layout e o
 * relógio são simulados; o salto em pixel, no Chromium e no WebKit, está no ADR.
 */

const relogio = comRelogio();

// ------------------------------------------------------------------ a folha --

describe("a folha sai como entrou", () => {
  const fantasma = () => document.querySelector<HTMLElement>(".co-sheet-ghost");
  const escudo = () => document.querySelector<HTMLElement>(".co-sheet-shield");
  function Tela({ aberta = true }: Readonly<{ aberta?: boolean }>) {
    return (
      <>
        <button type="button">Quem abre</button>
        <Sheet open={aberta} onClose={() => undefined} title="Trocar por">
          <p>Arroz integral</p>
        </Sheet>
        <p>Depois</p>
      </>
    );
  }
  const fechar = async (rerender: (tela: React.ReactElement) => void, tela = <Tela aberta={false} />) => {
    await act(async () => rerender(tela));
  };

  it("fechada, ela deixa um fantasma sem papel, sem foco e sem toque, que desce até fora e some", async () => {
    const { rerender } = render(<Tela />);
    await fechar(rerender);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.querySelector(".co-sheet-overlay"), "as barras de baixo já se rearmam").toBeNull();
    expect(fantasma()).toHaveAttribute("aria-hidden", "true");
    expect(fantasma()?.inert).toBe(true);
    expect(fantasma()?.querySelector("[aria-modal], [role='dialog']")).toBeNull();
    expect(fantasma()?.nextSibling).toBe(escudo());
    expect(escudo()?.nextSibling?.textContent, "no lugar de onde saiu").toBe("Depois");

    const [painel] = relogio.de(".co-sheet");
    const [veu] = relogio.de(".co-sheet-overlay__veil");
    expect(painel?.quadros.at(-1)).toMatchObject({ transform: "translateY(100%)" });
    expect(veu?.quadros.at(-1)).toMatchObject({ opacity: 0 });
    expect(painel?.opcoes).toMatchObject({ duration: 260, easing: "cubic-bezier(0.4, 0, 1, 1)" });
    relogio.terminar(...relogio.pedidos);
    expect(fantasma()).toBeNull();
  });

  it("o toque que atravessa o fantasma para no escudo, que não toma o foco e some com ele", async () => {
    const { rerender } = render(<Tela />);
    await fechar(rerender);
    const veu = escudo();
    // Fora do nó inerte: dentro dele, o toque atravessaria também.
    expect(veu?.closest("[inert]")).toBeNull();
    expect(veu).toHaveAttribute("aria-hidden", "true");
    expect(veu?.tabIndex).toBe(-1);
    expect(Object.fromEntries(bloco(".co-sheet-shield"))).toEqual({ position: "fixed", inset: "0", "z-index": "40" });
    // `false` é o padrão barrado: o foco fica com quem o recebeu de volta.
    expect(veu && fireEvent.mouseDown(veu)).toBe(false);
    relogio.terminar(...relogio.pedidos);
    expect(escudo()).toBeNull();
    expect(fantasma()).toBeNull();
  });

  it("reaberta no meio da saída, o escudo sai na hora: ele cobriria a folha", async () => {
    const { rerender } = render(<Tela />);
    await fechar(rerender);
    expect(escudo()).not.toBeNull();
    await fechar(rerender, <Tela />);
    expect(escudo()).toBeNull();
  });

  it("fechada no meio da entrada, desce de onde está; reaberta, sobe de onde está", async () => {
    const { rerender } = render(<Tela />);
    const painel = screen.getByRole("dialog");
    painel.style.transform = "translateY(200px)";
    await fechar(rerender);
    expect(relogio.de(".co-sheet")[0]?.quadros[0]).toMatchObject({ transform: "translateY(200px)" });

    painel.style.transform = "translateY(310px)";
    const daSaida = [...relogio.pedidos];
    await fechar(rerender, <Tela />);
    expect(fantasma(), "o fantasma sai na hora em que a folha volta").toBeNull();
    expect(daSaida.every((p) => p.cancelada)).toBe(true);
    expect(relogio.de(".co-sheet").at(-1)?.alvo).toBe(screen.getByRole("dialog"));
    expect(relogio.de(".co-sheet").at(-1)?.quadros).toEqual([
      { transform: "translateY(310px)", opacity: "1" },
      { transform: "none", opacity: 1 },
    ]);
  });

  describe("o foco que entra na folha ainda embaixo da tela", () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    /** A rolagem de quem rola, começando em `inicio`, com cada escrita anotada. */
    function comRolagem(inicio: number) {
      const rolagem = { agora: inicio, escritas: 0 };
      vi.spyOn(Element.prototype, "scrollTop", "get").mockImplementation(() => rolagem.agora);
      vi.spyOn(Element.prototype, "scrollTop", "set").mockImplementation((v) => {
        rolagem.agora = v;
        rolagem.escritas += 1;
      });
      return rolagem;
    }

    function ComCampo({ mode }: Readonly<{ mode?: "inline" }>) {
      const campo = useRef<HTMLInputElement>(null);
      return (
        <Sheet open onClose={() => undefined} title="Trocar por" initialFocus={campo} {...(mode ? { mode } : {})}>
          <input ref={campo} aria-label="Buscar" />
        </Sheet>
      );
    }
    /** O corpo mostra de 100 a 400 e já rolou 50; o campo está em `topo`, com 44 de altura. */
    function abrirCom(topo: number, mode?: "inline") {
      vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(function (this: Element) {
        return this.matches(".co-sheet__body") ? 900 : 0;
      });
      const rolagem = comRolagem(50);
      relogio.caixa = (e) => (e.matches("input") ? new DOMRect(0, topo, 300, 44) : new DOMRect(0, 100, 390, 300));
      const focar = vi.spyOn(HTMLElement.prototype, "focus");
      render(<ComCampo {...(mode ? { mode } : {})} />);
      expect(screen.getByLabelText("Buscar")).toHaveFocus();
      return { opcoes: focar.mock.calls.at(-1)?.[0], rolado: rolagem.agora };
    }

    it.each([
      ["à vista, nada rola", 120, 50],
      ["rente ao rodapé, ele rola os 4px do anel de foco", 356, 54],
      ["abaixo do corpo, ele rola até o campo caber com o anel", 500, 198],
      ["acima dele, volta até o campo, com o anel", 80, 26],
    ])("%s, e a página nunca", (_, topo, esperado) => {
      expect(abrirCom(topo)).toEqual({ opcoes: { preventScroll: true }, rolado: esperado });
    });

    /** O `Field` em `topo`: rótulo de 20, moldura de 44 e dica de `dica`, num corpo que mostra de 100 a 400. */
    function abrirNoField(topo: number, dica: number) {
      vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(function (this: Element) {
        return this.matches(".co-sheet__body") ? 900 : 0;
      });
      const rolagem = comRolagem(0);
      relogio.caixa = (e) => {
        if (e.matches(".co-field")) return new DOMRect(20, topo, 350, 64 + dica);
        if (e.matches(".co-input")) return new DOMRect(20, topo + 20, 350, 44);
        if (e.matches("input")) return new DOMRect(21, topo + 21, 348, 42);
        return new DOMRect(0, 100, 390, 300);
      };
      render(
        <Sheet open onClose={() => undefined} title="Trocar por" initialFocus="first-field">
          <Field label="Quantidade" hint="Em gramas">
            {(controle) => <Input {...controle} />}
          </Field>
        </Sheet>,
      );
      expect(screen.getByLabelText("Quantidade")).toHaveFocus();
      return rolagem.agora;
    }

    it.each([
      // A moldura termina em 394 e o anel em 398: quem falta é a dica, até 416.
      ["a dica cortada pelo rodapé entra inteira", 330, 22, 20],
      ["o rótulo cortado pelo cabeçalho entra inteiro", 90, 22, -14],
      ["inteiro à vista, nada rola", 200, 22, 0],
      // O campo de 364 não cabe em 292: o controle, que termina em 464, para em 396.
      ["mais alto que o corpo, quem aparece é o controle com o anel", 400, 300, 68],
      ["mais alto que o corpo e com o controle à vista, nada rola", 200, 300, 0],
    ])("o campo aparece com o rótulo e a dica: %s", (_, topo, dica, esperado) => {
      expect(abrirNoField(topo, dica)).toBe(esperado);
    });

    it("numa caixa que rola dentro do corpo, sem recuo próprio, o anel também aparece inteiro", () => {
      vi.spyOn(Element.prototype, "scrollHeight", "get").mockImplementation(function (this: Element) {
        return this.matches("[data-lista]") ? 900 : 0;
      });
      const rolagem = comRolagem(0);
      relogio.caixa = (e) => (e.matches("input") ? new DOMRect(0, 356, 300, 44) : new DOMRect(0, 100, 390, 300));
      render(
        <Sheet open onClose={() => undefined} title="Trocar por" initialFocus="first-field">
          <div data-lista>
            <input aria-label="Buscar" />
          </div>
        </Sheet>,
      );
      expect(rolagem.agora).toBe(4);
    });

    it("com o foco no painel, nada rola: nem a página, que está embaixo dele", () => {
      vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(900);
      const rolagem = comRolagem(0);
      relogio.caixa = (e) => (e.matches(".co-sheet") ? new DOMRect(0, 700, 390, 300) : new DOMRect(0, 0, 390, 700));
      render(<Tela />);
      expect(screen.getByRole("dialog")).toHaveFocus();
      expect(rolagem.escritas).toBe(0);
    });

    it("em `inline` a folha está no fluxo, e o navegador rola até ela como antes", () => {
      expect(abrirCom(500, "inline")).toEqual({ opcoes: undefined, rolado: 50 });
    });
  });

  it("desmontada inteira por quem consome, também sai andando", async () => {
    const { rerender } = render(<div><Tela /></div>);
    await fechar(rerender, <div />);
    expect(fantasma()).toBeInTheDocument();
  });

  it("com a tela inteira desmontada, não fica fantasma nenhum", async () => {
    const { unmount } = render(<div><Tela /></div>);
    await act(async () => unmount());
    expect(fantasma()).toBeNull();
  });

  it("no modo estrito, abrir não a despede", async () => {
    render(<StrictMode><Tela /></StrictMode>);
    await act(async () => undefined);
    expect(fantasma()).toBeNull();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("com menos movimento ninguém anda: só esmaece, em 120ms", async () => {
    menosMovimento();
    const { rerender } = render(<Tela />);
    await fechar(rerender);
    const [painel] = relogio.de(".co-sheet");
    expect(painel?.quadros).toEqual([{ transform: "none", opacity: "1" }, { transform: "none", opacity: 0 }]);
    expect(painel?.opcoes.duration).toBe(120);
  });

  it("sem layout (o teste de quem consome), ela some na hora, como antes", async () => {
    relogio.caixa = () => new DOMRect();
    const { rerender } = render(<Tela />);
    await fechar(rerender);
    expect(fantasma()).toBeNull();
    expect(screen.queryByText("Arroz integral")).toBeNull();
  });
});

// ------------------------------------------------------------------ o aviso --

describe("o aviso passageiro sai como entrou", () => {
  const aviso = (open: boolean, position?: "static") => (
    <Toast
      open={open}
      message="Almoço feito"
      actionLabel="Desfazer"
      onClose={() => undefined}
      duration={5000}
      maxDuration={60000}
      {...(position ? { position } : {})}
    />
  );
  const copia = () => document.querySelector<HTMLElement>('.co-toast[data-leaving="true"]');

  it("quem sai é uma cópia muda, e a região viva fica vazia no lugar", async () => {
    const { rerender } = render(aviso(true));
    await act(async () => rerender(aviso(false)));
    expect(copia()).toHaveTextContent("Almoço feito");
    expect(copia()?.querySelector("[id], [role], [aria-live]")).toBeNull();
    expect(copia()).not.toHaveAttribute("data-open");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(relogio.pedidos[0]?.quadros.at(-1)).toEqual({ transform: "translateY(var(--co-space-16))", opacity: 0 });
    relogio.terminar(...relogio.pedidos);
    expect(copia()).toBeNull();
  });

  it("reaberto no meio da saída, volta de onde a cópia estava", async () => {
    const { rerender } = render(aviso(true));
    await act(async () => rerender(aviso(false)));
    copia()?.style.setProperty("opacity", "0.4");
    await act(async () => rerender(aviso(true)));
    expect(copia()).toBeNull();
    expect(relogio.pedidos.at(-1)?.quadros[0]).toMatchObject({ opacity: "0.4" });
    expect(relogio.pedidos.at(-1)?.alvo).toHaveAttribute("data-open", "true");
  });

  it("o que está no fluxo não deixa cópia: ela empurraria a página", async () => {
    const { rerender } = render(aviso(true, "static"));
    await act(async () => rerender(aviso(false, "static")));
    expect(copia()).toBeNull();
  });
});

// -------------------------------------------------------------- o carrossel --

describe("o carrossel troca os dois cards juntos", () => {
  function Tela() {
    const [index, setIndex] = useState(0);
    return (
      <Deck label="Opções" index={index} onIndexChange={setIndex}>
        <p>Um</p>
        <p>Dois</p>
        <p>Três</p>
      </Deck>
    );
  }
  const cards = () => [...document.querySelectorAll<HTMLElement>(".co-deck__card")] as [HTMLElement, HTMLElement, HTMLElement];
  const seta = (nome: string) => fireEvent.click(screen.getByRole("button", { name: nome }));
  const dedo = (tipo: "pointerDown" | "pointerMove" | "pointerUp", card: HTMLElement, clientX: number) =>
    fireEvent[tipo](card, { pointerId: 3, clientX, button: 0 });

  it("o que sai fica à vista só pelo caminho, mudo; o que entra vem do lado", () => {
    render(<Tela />);
    seta("Próximo card");
    const [um, dois] = cards();
    expect(um).toHaveAttribute("data-leaving", "true");
    expect(um.inert).toBe(true);
    expect(um).toHaveAttribute("aria-hidden", "true");
    expect(um.hidden).toBe(true);
    expect(relogio.pedidos.map((p) => [p.alvo, p.quadros.map((q) => q.transform)])).toEqual([
      [um, ["translateX(0px) rotate(0deg)", "translateX(-402px) rotate(0deg)"]],
      [dois, ["translateX(402px)", "translateX(0px)"]],
    ]);
    relogio.terminar(...relogio.pedidos);
    expect(um).not.toHaveAttribute("data-leaving");
    expect(um).not.toHaveAttribute("aria-hidden");
    expect(um.inert).toBe(false);
    expect(document.querySelector("[data-moving]")).toBeNull();
  });

  it("trocado de novo no meio, cada um volta de onde está", () => {
    render(<Tela />);
    seta("Próximo card");
    const [um, dois] = cards();
    um.style.transform = "matrix(1, 0, 0, 1, -100, 0)";
    dois.style.transform = "matrix(1, 0, 0, 1, 302, 0)";
    seta("Card anterior");
    expect(relogio.pedidos.slice(2).map((p) => [p.alvo, p.quadros[0]?.transform])).toEqual([
      [dois, "translateX(302px) rotate(0deg)"],
      [um, "translateX(-100px)"],
    ]);
    expect(um).not.toHaveAttribute("data-leaving");
    // O fim da animação que foi trocada não mexe em quem já voltou.
    relogio.terminar(...relogio.pedidos.slice(0, 2));
    expect(dois).toHaveAttribute("data-leaving", "true");
  });

  it("trocado de novo com um card ainda saindo, a fileira anda inteira: a distância entre eles não muda", () => {
    render(<Tela />);
    seta("Próximo card");
    const [um, dois, tres] = cards();
    um.style.transform = "matrix(1, 0, 0, 1, -100, 0)";
    dois.style.transform = "matrix(1, 0, 0, 1, 302, 0)";
    seta("Próximo card");
    const caminho = relogio.pedidos.slice(2).map((p) => [p.alvo, ...p.quadros.map((q) => Number.parseFloat(String(q.transform).slice(11)))] as const);
    expect(caminho).toEqual([
      [dois, 302, -402],
      [tres, 704, 0],
      [um, -100, -804],
    ]);
    const passos = relogio.pedidos.slice(2).map((p) => [p.opcoes.duration, p.opcoes.easing]);
    expect(new Set(passos.map(String)).size, "a mesma duração e a mesma curva").toBe(1);
    expect(um).toHaveAttribute("data-leaving", "true");
    relogio.terminar(...relogio.pedidos);
    expect([um, dois].some((card) => card.hasAttribute("data-leaving"))).toBe(false);
    expect(document.querySelector("[data-moving]")).toBeNull();
  });

  it("solto além do limiar, o card segue de onde o dedo o deixou, com o giro", () => {
    render(<Tela />);
    const [um, dois] = cards();
    dedo("pointerDown", um, 300);
    dedo("pointerMove", um, 180);
    dedo("pointerUp", um, 180);
    expect(relogio.pedidos[0]?.alvo).toBe(um);
    expect(relogio.pedidos[0]?.quadros[0]?.transform).toMatch(/^translateX\(-120px\) rotate\(-[\d.]+deg\)$/);
    expect(relogio.pedidos[1]?.quadros[0]?.transform).toBe("translateX(282px)");
    expect(relogio.pedidos[1]?.alvo).toBe(dois);
  });

  it("pego no meio da troca, o card segue o dedo a partir de onde está", () => {
    render(<Tela />);
    seta("Próximo card");
    const [, dois] = cards();
    dois.style.transform = "matrix(1, 0, 0, 1, 90, 0)";
    dedo("pointerDown", dois, 200);
    dedo("pointerMove", dois, 190);
    expect(relogio.pedidos[1]?.cancelada).toBe(true);
    expect(dois.style.getPropertyValue("--co-deck-dx")).toBe("80px");
  });

  it("com menos movimento, o card novo só esmaece, e o outro sai na hora", () => {
    menosMovimento();
    render(<Tela />);
    seta("Próximo card");
    const [um, dois] = cards();
    expect(um).not.toHaveAttribute("data-leaving");
    expect(relogio.pedidos.map((p) => [p.alvo, p.quadros, p.opcoes.duration])).toEqual([[dois, [{ opacity: 0 }, { opacity: 1 }], 120]]);
  });
});
