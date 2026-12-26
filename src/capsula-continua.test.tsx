import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TabBar } from "./molecules/TabBar";
import { trilhoEm } from "./molecules/vidro-capsula";
import * as vigia from "./molecules/vidro-vigia";
import { comRelogio, menosMovimento, type Pedido } from "./test/relogio";
import "./styles.css";

/**
 * A cápsula de vidro que se interrompe, e a vigia que não se remonta (ADR-030,
 * adendo 2.9.0). O layout e o relógio são simulados; a medida em pixel, no
 * Chromium e no WebKit, está no ADR.
 */

const relogio = comRelogio();

// --------------------------------------------------------------- a cápsula --

describe("a cápsula é uma janela sobre a fileira de abas", () => {
  const aberta = { capsula: 290, topo: 0, abas: [70, 70, 72, 70] };
  const encolhida = { capsula: 68, topo: 0, abas: [0, 0, 60, 0] };

  it("nas pontas está exatamente nos dois repousos da folha", () => {
    expect(trilhoEm(1, aberta, encolhida, 2, 4)).toEqual({
      largura: 290,
      abas: [70, 70, 72, 70].map((largura) => ({ largura, passo: 0 })),
    });
    const fechada = trilhoEm(0, aberta, encolhida, 2, 4);
    expect(fechada.largura).toBe(68);
    expect(fechada.abas[2]).toEqual({ largura: 60, passo: -140 });
    // As vizinhas ficam para fora da janela, respiro incluído.
    expect(fechada.abas[1]).toEqual({ largura: 70, passo: -144 });
    expect(fechada.abas[3]).toEqual({ largura: 70, passo: -136 });
  });

  const ITENS = [
    { value: "hoje", label: "Hoje", icon: "fill-hoje" },
    { value: "livro", label: "Livro", icon: "fill-livro" },
    { value: "rotina", label: "Rotina", icon: "fill-rotina" },
  ] as const;
  const camada = () => document.querySelector(".co-glass-layer") as HTMLElement;
  const barra = (value = "hoje", rotulo = "Criar", solid = false) => (
    <TabBar
      variant="glass"
      label="Principal"
      items={ITENS as never}
      value={value}
      onChange={() => undefined}
      solid={solid}
      action={{ label: rotulo, icon: "fill-plus", onClick: () => undefined }}
    />
  );
  function rolar(...posicoes: number[]) {
    Object.defineProperty(document.documentElement, "scrollHeight", { configurable: true, value: 5000 });
    for (const y of posicoes) {
      document.documentElement.scrollTop = y;
      act(() => {
        document.dispatchEvent(new Event("scroll"));
      });
    }
  }
  /** A cápsula mede 290 aberta e 68 encolhida; cada aba, 94 e 60. */
  function comMedidas() {
    relogio.caixa = (elemento) => {
      const fechada = camada()?.dataset["compact"] === "true";
      if (elemento.matches(".co-capsule")) return new DOMRect(0, 0, fechada ? 68 : 290, 60);
      if (elemento.matches(".co-capsule__item")) return new DOMRect(0, 0, fechada ? 60 : 94, 52);
      return new DOMRect(0, 0, 20, 20);
    };
  }
  const daCapsula = () => relogio.de(".co-capsule").map((p) => p.quadros.map((q) => (q as { flex?: string }).flex));
  afterEach(() => {
    document.documentElement.scrollTop = 0;
  });

  it("encolher e abrir têm as duas pontas, e interrompida parte de onde está", () => {
    vi.spyOn(vigia, "camadaSolida").mockReturnValue(false);
    render(barra());
    comMedidas();
    rolar(100, 400);
    expect(daCapsula()).toEqual([["0 0 290px", "0 0 68px"]]);
    for (const pedido of relogio.pedidos) pedido.progresso = 0.5;
    rolar(300);
    expect(daCapsula().at(-1)).toEqual(["0 0 179px", "0 0 290px"]);
    expect(relogio.pedidos.slice(0, 4).every((p) => p.cancelada)).toBe(true);
    // A isca: sem a leitura do meio, ela partiria de 68.
    expect(daCapsula().at(-1)?.[0]).not.toBe("0 0 68px");
    relogio.terminar(...relogio.pedidos);
    rolar(500);
    expect(daCapsula().at(-1)).toEqual(["0 0 290px", "0 0 68px"]);
  });

  it("no toque que abre, a cápsula larga primeiro, e a amostra fica para depois", () => {
    const criar = vi.spyOn(vigia, "vigiarVidro");
    render(barra());
    comMedidas();
    rolar(100, 400);
    const dela = criar.mock.results[0]?.value as vigia.Vigia;
    const [mudou, trocou] = [vi.spyOn(dela, "mudou"), vi.spyOn(dela, "trocou")];
    mudou.mockImplementation(() => expect(daCapsula(), "já saiu do lugar").toHaveLength(2));
    rolar(300);
    expect(mudou).toHaveBeenCalledTimes(1);
    expect(trocou).not.toHaveBeenCalled();
  });

  it("com menos movimento, ela muda na hora; e a janela que muda de largura a assenta", () => {
    const semMovimento = menosMovimento();
    const { unmount } = render(barra());
    comMedidas();
    rolar(100, 400);
    expect(daCapsula()).toEqual([]);
    unmount();
    semMovimento.mockRestore();
    document.documentElement.scrollTop = 0;
    render(barra());
    rolar(100, 400);
    expect(daCapsula()).toHaveLength(1);
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });
    expect(relogio.de(".co-capsule")[0]?.cancelada).toBe(true);
  });

  it("a pílula interrompida parte do ponto do caminho, e não da aba de que saiu", () => {
    vi.spyOn(vigia, "camadaSolida").mockReturnValue(false);
    const { rerender } = render(barra("hoje"));
    [...document.querySelectorAll<HTMLElement>(".co-capsule__item")].forEach((item, i) => {
      Object.defineProperty(item, "offsetLeft", { configurable: true, value: i * 80 });
      Object.defineProperty(item, "offsetWidth", { configurable: true, value: 80 });
    });
    rerender(barra("rotina"));
    expect(relogio.de(".co-capsule__pill").at(-1)?.quadros[0]).toEqual({ transform: "translateX(-160px) scaleX(1)" });
    const primeira = relogio.de(".co-capsule__pill").at(-1) as Pedido;
    primeira.progresso = 0.25;
    rerender(barra("livro"));
    // Estava em 40 + 160/4 = 80; o Livro fica em 120.
    expect(relogio.de(".co-capsule__pill").at(-1)?.quadros[0]).toEqual({ transform: "translateX(-40px) scaleX(1)" });
    expect(primeira.cancelada).toBe(true);
  });

  it("a aba escolhida só acende quando a pílula cobre o rótulo dela: até lá, a tinta é a das outras", () => {
    vi.spyOn(vigia, "camadaSolida").mockReturnValue(false);
    const quadros: FrameRequestCallback[] = [];
    vi.spyOn(globalThis, "requestAnimationFrame").mockImplementation((f) => quadros.push(f));
    const passar = () => act(() => quadros.splice(0).forEach((f) => f(0)));
    const { rerender } = render(barra("hoje"));
    [...document.querySelectorAll<HTMLElement>(".co-capsule__item")].forEach((item, i) => {
      Object.defineProperty(item, "offsetLeft", { configurable: true, value: i * 80 });
      Object.defineProperty(item, "offsetWidth", { configurable: true, value: 80 });
      Object.defineProperty(item.querySelector(".co-glass-ink"), "offsetWidth", { configurable: true, value: 40 });
    });
    const capsula = document.querySelector(".co-capsule");
    rerender(barra("rotina"));
    expect(document.querySelector('[aria-current="page"]')?.textContent, "o estado não espera").toBe("Rotina");
    expect(capsula).toHaveAttribute("data-arriving");
    const volta = relogio.de(".co-capsule__pill").at(-1) as Pedido;
    // O rótulo tem 40 px, e o fundo dele, 64: na pílula de 80 sobram 8 de cada
    // lado, e faltam 8 dos 160 px com 95% do caminho.
    volta.progresso = 0.94;
    passar();
    expect(capsula).toHaveAttribute("data-arriving");
    volta.progresso = 0.96;
    passar();
    expect(capsula).not.toHaveAttribute("data-arriving");
    expect(quadros).toEqual([]);
  });

  it("trocar o rótulo da ação, a aba ou o sólido não remonta a vigia, e a tela nova é medida", () => {
    const criar = vi.spyOn(vigia, "vigiarVidro");
    const parar = vi.spyOn(document, "removeEventListener");
    const { rerender } = render(barra());
    rolar(100, 400);
    const vezes = criar.mock.calls.length;
    const nova = criar.mock.results[0]?.value as vigia.Vigia;
    const trocou = vi.spyOn(nova, "trocou");
    rerender(barra("hoje", "Guardar"));
    rerender(barra("hoje", "Guardar", true));
    expect(criar).toHaveBeenCalledTimes(vezes);
    expect(trocou).toHaveBeenCalledTimes(2);
    expect(parar.mock.calls.filter(([tipo]) => tipo === "scroll")).toEqual([]);
    // A direção da rolagem sobrevive: 402 não é descida nova, e a cápsula fica como está.
    expect(camada()).toHaveAttribute("data-compact", "true");
  });
});
