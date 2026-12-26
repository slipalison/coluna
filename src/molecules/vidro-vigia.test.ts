import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aoRolar, arranjar, camadaSolida, vigiarVidro, type Rolagem } from "./vidro-vigia";

/**
 * O happy-dom não tem layout: a caixa é simulada, e o resto (os atributos, a
 * variável no `:root`) é o de verdade. A folha fica de fora: ele aplica o `@supports not (…)` como se valesse, e a
 * camada seria sempre a sólida.
 */
const caixa = (left: number, top: number, width: number, height: number) => new DOMRect(left, top, width, height);

/** Uma cápsula com uma aba. */
function camadaCom() {
  const camada = document.createElement("div");
  camada.className = "co-glass-layer";
  camada.dataset["position"] = "static";
  camada.innerHTML = '<div class="co-glass"><button class="co-glass-item"><svg></svg><span class="co-glass-label">Hoje</span></button></div>';
  document.body.append(camada);
  return camada;
}

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
  document.documentElement.removeAttribute("style");
});

it("a camada é sólida pela prop ou pelo que a folha declara, e só então", () => {
  const camada = camadaCom();
  expect(camadaSolida(camada)).toBe(false);
  camada.style.setProperty("--co-glass-solid-bg", "white");
  expect(camadaSolida(camada)).toBe(true);
  camada.style.removeProperty("--co-glass-solid-bg");
  camada.dataset["solid"] = "true";
  expect(camadaSolida(camada)).toBe(true);
});

describe("a regra de rolagem", () => {
  const seguir = (posicoes: readonly number[], fim = 2000) =>
    posicoes.reduce<Rolagem[]>((estados, y) => [...estados, aoRolar(estados.at(-1) ?? { y: 0, encolhida: false }, y, fim)], []).map((e) => e.encolhida);

  it("encolhe ao descer, passado o topo, e abre ao subir", () => {
    expect(seguir([60, 120, 121, 180, 170])).toEqual([false, false, false, true, false]);
  });

  it("o tremor do dedo não é direção, mas a descida lenta se soma", () => {
    expect(seguir([200, 196, 203])).toEqual([true, true, true]);
    expect(seguir([120, 123, 127])).toEqual([false, false, true]);
  });

  it("o elástico do iOS não abre nem encolhe: além do fim, e abaixo de zero", () => {
    expect(seguir([1990, 2000, 2060, 2010, 2000])).toEqual([true, true, true, true, true]);
    expect(seguir([-50, 0])).toEqual([false, false]);
  });
});

it.each([
  ["com folga, nada muda", [358, 60, [30, 30, 38, 28]], { empilha: false, aperto: undefined }],
  ["a 320px, os rótulos ainda cabem em partes iguais", [288, 60, [24, 26, 34, 26]], { empilha: false, aperto: undefined }],
  ["a 390px com 200%, a ação sobe", [358, 79, [48, 51, 67, 52]], { empilha: true, aperto: undefined }],
  ["a 320px com 200%, cada aba na largura do rótulo", [288, 79, [48, 51, 67, 52]], { empilha: true, aperto: "label" }],
  ["sem ação, só o aperto", [288, 0, [48, 51, 67, 52]], { empilha: false, aperto: "label" }],
  ["sem aba, nada", [288, 80, []], { empilha: false, aperto: undefined }],
] as const)("%s", (_, [camada, acao, rotulos], esperado) => {
  expect(arranjar(camada, acao, rotulos)).toEqual(esperado);
});

describe("a vigia", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
  });

  const avisos = () => ({ aoEncolher: vi.fn(), aoSairDoTopo: vi.fn() });
  function rolar(alvo: Element | Document, y: number, fim = 5000) {
    const quem = alvo === document ? document.documentElement : (alvo as Element);
    Object.defineProperty(quem, "scrollHeight", { configurable: true, value: fim });
    quem.scrollTop = y;
    alvo.dispatchEvent(new Event("scroll"));
  }

  it("a rolagem da janela e a do contêiner da camada contam; a de um vizinho, não", () => {
    const camada = camadaCom();
    const moldura = document.createElement("div");
    const vizinho = document.createElement("div");
    document.body.append(moldura, vizinho);
    moldura.append(camada);
    const a = avisos();
    const vigia = vigiarVidro(camada, a);
    rolar(vizinho, 400);
    expect(a.aoEncolher).not.toHaveBeenCalled();
    rolar(moldura, 100);
    rolar(moldura, 300);
    expect(a.aoEncolher).toHaveBeenLastCalledWith(true);
    expect(a.aoSairDoTopo).toHaveBeenLastCalledWith(true);
    rolar(moldura, 0);
    expect(a.aoEncolher).toHaveBeenLastCalledWith(false);
    expect(a.aoSairDoTopo).toHaveBeenLastCalledWith(false);
    vigia.parar();
    rolar(moldura, 900);
    expect(a.aoEncolher).toHaveBeenCalledTimes(2);
  });

  it("rolando, chegando conteúdo ou trocando o tema, nada do que está atrás é lido, e nada muda na camada", async () => {
    const camada = camadaCom();
    const vigia = vigiarVidro(camada, avisos());
    const antes = camada.outerHTML;
    const [ponto, estilo] = [vi.fn(() => null), vi.spyOn(globalThis, "getComputedStyle")];
    document.elementFromPoint = ponto as typeof document.elementFromPoint;
    for (let i = 1; i <= 40; i++) {
      vi.advanceTimersByTime(16);
      rolar(document, i * 8);
    }
    document.body.insertAdjacentHTML("afterbegin", '<div style="background-color: rgb(0, 0, 0)"></div>');
    document.documentElement.dataset["theme"] = "dark";
    await Promise.resolve();
    vi.advanceTimersByTime(3000);
    delete document.documentElement.dataset["theme"];
    expect(ponto).not.toHaveBeenCalled();
    expect(estilo).not.toHaveBeenCalled();
    expect(camada.outerHTML).toBe(antes);
    estilo.mockRestore();
    vigia.parar();
  });

  it("a altura medida, acima da de repouso, vai para o <html>, e sai com a camada", () => {
    const camada = camadaCom();
    delete camada.dataset["position"];
    camada.getBoundingClientRect = () => caixa(0, 0, 300, 96.4);
    const vigia = vigiarVidro(camada, avisos());
    const altura = () => document.documentElement.style.getPropertyValue("--co-glass-height");
    expect(altura()).toBe("97px");
    vigia.parar();
    expect(altura()).toBe("");
  });

  it.each([
    [40, 34, false, undefined],
    [55, 67, true, "label"],
  ])("o rótulo de %ipx de altura e %ipx de largura marca o canto e o aperto", (alto, largo, canto, aperto) => {
    const camada = camadaCom();
    camada.innerHTML = '<div class="co-capsule"><span class="co-glass-ink"></span></div>';
    const tinta = camada.querySelector(".co-glass-ink") as HTMLElement;
    Object.defineProperties(tinta, { offsetHeight: { value: alto }, offsetWidth: { value: largo } });
    Object.defineProperty(camada, "clientWidth", { value: 80 });
    const vigia = vigiarVidro(camada, avisos());
    expect("tall" in camada.dataset).toBe(canto);
    expect(camada.dataset["tight"]).toBe(aperto);
    vigia.parar();
  });

  it("encolhida, a reserva continua a da cápsula aberta", () => {
    const camada = camadaCom();
    delete camada.dataset["position"];
    camada.dataset["compact"] = "true";
    camada.getBoundingClientRect = () => caixa(0, 0, 300, 96.4);
    const vigia = vigiarVidro(camada, avisos());
    expect(document.documentElement.style.getPropertyValue("--co-glass-height")).toBe("");
    vigia.parar();
  });

  describe("a página que encurta", () => {
    function encolhida(quem: "janela" | "contêiner") {
      const camada = camadaCom();
      const moldura = document.createElement("div");
      document.body.append(moldura);
      moldura.append(camada);
      const alvo = quem === "janela" ? document : moldura;
      const a = avisos();
      const vigia = vigiarVidro(camada, a);
      rolar(alvo, 100, 3397);
      rolar(alvo, 3397, 3397);
      expect(a.aoEncolher).toHaveBeenLastCalledWith(true);
      a.aoEncolher.mockClear();
      return { alvo, a, vigia };
    }

    it.each(["janela", "contêiner"] as const)("rolando em %s, a posição puxada para o novo fim não abre; subir depois abre", (quem) => {
      const { alvo, a, vigia } = encolhida(quem);
      rolar(alvo, 2835, 2835);
      expect(a.aoEncolher).not.toHaveBeenCalled();
      rolar(alvo, 2700, 2835);
      expect(a.aoEncolher.mock.calls).toEqual([[false]]);
      vigia.parar();
    });

    it("quem sobe no mesmo evento em que ela encurta abre", () => {
      const { alvo, a, vigia } = encolhida("janela");
      rolar(alvo, 2700, 2835);
      expect(a.aoEncolher.mock.calls).toEqual([[false]]);
      vigia.parar();
    });

    it("até não rolar mais, ou até perto do topo, abre", () => {
      for (const fim of [0, 120]) {
        const { alvo, a, vigia } = encolhida("janela");
        rolar(alvo, fim, fim);
        expect(a.aoEncolher.mock.calls).toEqual([[false]]);
        vigia.parar();
        document.body.replaceChildren();
      }
    });

    it("descer depois de ela crescer de novo mede do fim curto, e não abre", () => {
      const { alvo, a, vigia } = encolhida("janela");
      rolar(alvo, 2835, 2835);
      rolar(alvo, 2900, 3397);
      expect(a.aoEncolher.mock.calls).toEqual([[true]]);
      vigia.parar();
    });
  });

  describe("a letra que cresce com o app aberto (ADR-030, adendo 2.6.0)", () => {
    const observadores: Observador[] = [];
    class Observador {
      readonly alvos = new Set<Element>();
      constructor(private readonly avisar: () => void) {
        observadores.push(this);
      }
      observe(alvo: Element) {
        this.alvos.add(alvo);
      }
      unobserve(alvo: Element) {
        this.alvos.delete(alvo);
      }
      disconnect() {
        this.alvos.clear();
      }
      /** O navegador avisa antes da pintura, só quem observa o alvo. */
      static mudou(alvo: Element) {
        for (const o of observadores) if (o.alvos.has(alvo)) o.avisar();
      }
    }

    beforeEach(() => {
      observadores.length = 0;
      vi.stubGlobal("ResizeObserver", Observador);
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance", "requestAnimationFrame", "cancelAnimationFrame"] });
    });
    afterEach(() => vi.unstubAllGlobals());

    function capsula() {
      const camada = camadaCom();
      delete camada.dataset["position"];
      camada.innerHTML = '<div class="co-glass co-capsule"><button class="co-glass-item"><span class="co-glass-ink"><span class="co-glass-label">Hoje</span></span></button></div>';
      const tinta = camada.querySelector(".co-glass-ink") as HTMLElement;
      for (const parte of [".co-glass-label", ".co-glass-item"]) {
        (camada.querySelector(parte) as HTMLElement).getBoundingClientRect = () => caixa(10, 726, 40, 12);
      }
      const medida = { alto: 40, largo: 34 };
      Object.defineProperties(tinta, {
        offsetHeight: { configurable: true, get: () => medida.alto },
        offsetWidth: { configurable: true, get: () => medida.largo },
      });
      Object.defineProperty(camada, "clientWidth", { value: 80 });
      camada.getBoundingClientRect = () => caixa(0, 0, 300, 96);
      const crescer = () => {
        Object.assign(medida, { alto: 55, largo: 67 });
        Observador.mudou(tinta);
      };
      return { camada, tinta, crescer };
    }

    it("o arranjo muda no próprio aviso, sem esperar um quadro", () => {
      const { camada, crescer } = capsula();
      const vigia = vigiarVidro(camada, avisos());
      expect("tall" in camada.dataset).toBe(false);
      crescer();
      expect("tall" in camada.dataset).toBe(true);
      expect(camada.dataset["tight"]).toBe("label");
      vigia.parar();
    });

    it("a camada sai da observação durante o aviso e volta no quadro seguinte", () => {
      const { camada, crescer } = capsula();
      const vigia = vigiarVidro(camada, avisos());
      const observada = () => observadores.some((o) => o.alvos.has(camada));
      expect(observada()).toBe(true);
      crescer();
      expect(observada()).toBe(false);
      vi.advanceTimersToNextFrame();
      expect(observada()).toBe(true);
      vigia.parar();
      expect(observada()).toBe(false);
    });

    it("encolhida, o canto e o aperto acompanham a letra, e a reserva não muda", () => {
      const { camada, crescer } = capsula();
      camada.dataset["compact"] = "true";
      const vigia = vigiarVidro(camada, avisos());
      crescer();
      expect("tall" in camada.dataset).toBe(true);
      vi.advanceTimersToNextFrame();
      expect(document.documentElement.style.getPropertyValue("--co-glass-height")).toBe("");
      vigia.parar();
    });

    it("a tinta que chega depois é observada pela mesma vigia, e a que saiu deixa de ser", () => {
      const { camada, tinta } = capsula();
      const vigia = vigiarVidro(camada, avisos());
      const nova = document.createElement("span");
      nova.className = "co-glass-ink";
      tinta.replaceWith(nova);
      const observada = (alvo: Element) => observadores.some((o) => o.alvos.has(alvo));
      expect(observada(nova)).toBe(false);
      vigia.trocou();
      expect(observada(nova)).toBe(true);
      expect(observada(tinta)).toBe(false);
      vigia.parar();
    });

    it("a janela que muda de largura arruma no próprio evento", () => {
      const { camada, tinta } = capsula();
      const vigia = vigiarVidro(camada, avisos());
      Object.defineProperty(tinta, "offsetHeight", { value: 55 });
      window.dispatchEvent(new Event("resize"));
      expect("tall" in camada.dataset).toBe(true);
      vigia.parar();
    });
  });
});
