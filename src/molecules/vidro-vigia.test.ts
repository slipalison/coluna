import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as capsulaDeVidro from "./vidro-capsula";
import { amostrador, EM_LINHA } from "./vidro-fundo";
import { adaptarTinta, aoRolar, arranjar, camadaSolida, vigiarVidro, type Rolagem } from "./vidro-vigia";

/**
 * O happy-dom não tem layout: a caixa e o `elementFromPoint` são simulados, e
 * o resto (a cor computada, a classe da amostra, os atributos) é o de verdade.
 * A folha fica de fora: ele aplica o `@supports not (…)` como se valesse, e a
 * camada seria sempre a sólida.
 */
const caixa = (left: number, top: number, width: number, height: number) => new DOMRect(left, top, width, height);

type Item = { x: number; largura?: number };
/** Uma peça de vidro por lista: a cápsula com as abas, e a ação ao lado. */
function camadaCom(...pecas: readonly (readonly Item[])[]) {
  const camada = document.createElement("div");
  camada.className = "co-glass-layer";
  camada.dataset["position"] = "static";
  for (const itens of pecas) {
    const peca = document.createElement("div");
    peca.className = "co-glass";
    camada.append(peca);
    for (const { x, largura = 60 } of itens) {
      const item = document.createElement("button");
      item.className = "co-glass-item";
      item.innerHTML = '<svg></svg><span class="co-glass-label">Hoje</span>';
      const [svg, rotulo] = [item.querySelector("svg"), item.querySelector("span")];
      if (svg) svg.getBoundingClientRect = () => caixa(x, 700, Math.min(largura, 24), 24);
      if (rotulo) rotulo.getBoundingClientRect = () => caixa(x, 726, largura, 12);
      item.getBoundingClientRect = () => caixa(x, 690, largura, 52);
      peca.append(item);
    }
  }
  document.body.append(camada);
  return camada;
}

/** O conteúdo atrás: um fundo por faixa de x, na ordem. */
function fundos(...faixas: readonly [ate: number, html: string][]) {
  const nos = faixas.map(([ate, html]) => {
    const no = document.createElement("div");
    no.innerHTML = html;
    document.body.append(no);
    return { ate, alvo: no.querySelector("[data-alvo]") ?? no.firstElementChild };
  });
  const achar = vi.fn((x: number) => nos.find(({ ate }) => x < ate)?.alvo ?? null);
  document.elementFromPoint = achar as typeof document.elementFromPoint;
  return achar;
}

const PRETO = '<div style="background-color: rgb(0, 0, 0)"></div>';
const BRANCO = '<div style="background-color: rgb(255, 255, 255)"></div>';
const tintas = (camada: HTMLElement) =>
  [...camada.querySelectorAll<HTMLElement>(".co-glass")].map((peca) => peca.dataset["ink"]);

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
  document.documentElement.removeAttribute("style");
});

describe("a tinta de cada peça, com fundos computados simulados", () => {
  it("cada peça tem a tinta do fundo debaixo DELA", () => {
    const camada = camadaCom([{ x: 10 }], [{ x: 200 }]);
    fundos([100, PRETO], [400, BRANCO]);
    adaptarTinta(camada);
    expect(tintas(camada)).toEqual(["light", "dark"]);
  });

  it("a cápsula tem UMA tinta, pelo pior ponto das abas todas: o véu é um só, e duas tintas pediriam dois", () => {
    const camada = camadaCom([{ x: 10 }, { x: 200 }]);
    fundos([100, '<div style="background-color: rgb(90, 90, 90)"></div>'], [400, BRANCO]);
    adaptarTinta(camada);
    expect(tintas(camada)).toEqual(["dark"]);
    // A isca: a primeira aba, sozinha, pediria a outra.
    const sozinha = camadaCom([{ x: 10 }]);
    adaptarTinta(sozinha);
    expect(tintas(sozinha)).toEqual(["light"]);
    expect([...camada.querySelectorAll(".co-glass-item")].some((item) => item.hasAttribute("data-ink"))).toBe(false);
  });

  it("a foto e o degradê não se leem: valem os dois extremos, e a tinta é a do tema", () => {
    for (const html of ["<img alt='' />", '<div style="background-image: linear-gradient(red, blue)"></div>']) {
      const camada = camadaCom([{ x: 10 }]);
      fundos([400, html]);
      adaptarTinta(camada);
      expect(tintas(camada), html).toEqual(["dark"]);
      document.body.replaceChildren();
    }
  });

  it("o filho sem fundo mostra o do ancestral, e um véu fraco não cobre o de trás", () => {
    const camada = camadaCom([{ x: 10 }]);
    fundos([
      400,
      '<div style="background-color: rgb(0, 0, 0)"><p style="background-color: rgba(255, 255, 255, 0.2)"><b data-alvo></b></p></div>',
    ]);
    adaptarTinta(camada);
    expect(tintas(camada)).toEqual(["light"]);
  });

  it("o texto atrás do vidro entra na conta: a letra branca sobre o cinza muda a escolha", () => {
    const linha = vi.spyOn(Range.prototype, "getClientRects");
    const escolher = (linhas: DOMRect[]) => {
      linha.mockReturnValue(linhas as unknown as DOMRectList);
      const camada = camadaCom([{ x: 10 }]);
      fundos([400, '<p style="background-color: rgb(110, 110, 110); color: rgb(255, 255, 255)">Arroz e feijão</p>']);
      adaptarTinta(camada);
      return tintas(camada);
    };
    expect(escolher([caixa(0, 0, 400, 900)])).toEqual(["dark"]);
    expect(escolher([])).toEqual(["light"]);
    linha.mockRestore();
  });

  it("a camada só sai do caminho enquanto dura a amostra", () => {
    const camada = camadaCom([{ x: 10 }]);
    const achar = fundos([400, PRETO]);
    const durante: boolean[] = [];
    achar.mockImplementation(() => {
      durante.push(camada.classList.contains("co-glass-layer--sampling"));
      return null;
    });
    adaptarTinta(camada);
    expect(durante.length).toBeGreaterThan(0);
    expect(durante.every(Boolean)).toBe(true);
    expect(camada).not.toHaveClass("co-glass-layer--sampling");
  });

  it("a aba sem largura (a que sumiu na encolhida) não conta, e a peça sem nenhuma à vista fica como estava", () => {
    const camada = camadaCom([{ x: 10, largura: 0 }, { x: 200 }], [{ x: 10, largura: 0 }]);
    fundos([100, BRANCO], [400, PRETO]);
    adaptarTinta(camada);
    expect(tintas(camada)).toEqual(["light", undefined]);
  });

  it("sólida, não amostra nada", () => {
    const camada = camadaCom([{ x: 10 }]);
    camada.dataset["solid"] = "true";
    const achar = fundos([400, PRETO]);
    adaptarTinta(camada);
    expect(achar).not.toHaveBeenCalled();
  });

  it("os estilos são lidos uma vez por elemento em cada passada", () => {
    fundos([400, PRETO]);
    const espia = vi.spyOn(globalThis, "getComputedStyle");
    const luzes = amostrador(false, [1, 1, 1, 1]);
    luzes(caixa(0, 0, 90, 12), 3, 1, EM_LINHA);
    expect(espia).toHaveBeenCalledTimes(1);
    espia.mockRestore();
  });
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
    const camada = camadaCom([{ x: 10 }]);
    fundos([400, PRETO]);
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

  it("rolando depressa só a amostra final conta; devagar, uma a cada 220 ms", () => {
    const camada = camadaCom([{ x: 10 }]);
    const achar = fundos([400, PRETO]);
    const vigia = vigiarVidro(camada, avisos());
    vi.advanceTimersByTime(1000);
    const passadas = () => achar.mock.calls.length / POR_PASSADA;
    const POR_PASSADA = achar.mock.calls.length / 2;
    expect(passadas()).toBe(2);

    // O primeiro evento depois de parada não tem velocidade: amostra uma vez.
    rolar(document, 1);
    vi.advanceTimersByTime(0);
    expect(passadas()).toBe(3);

    for (let i = 1; i <= 10; i++) {
      vi.advanceTimersByTime(16);
      rolar(document, i * 200);
    }
    expect(passadas()).toBe(3);
    vi.advanceTimersByTime(140);
    expect(passadas()).toBe(4);

    for (let i = 1; i <= 40; i++) {
      vi.advanceTimersByTime(16);
      rolar(document, 2000 + i * 8);
    }
    // 640 ms de rolagem devagar: três amostras no meio, no máximo, e a final.
    vi.advanceTimersByTime(140);
    expect(passadas()).toBeGreaterThanOrEqual(6);
    expect(passadas()).toBeLessThanOrEqual(8);
    vigia.parar();
  });

  it("com a medida da guarda em curso a tinta não muda, e a amostra vem depois dela", () => {
    const camada = camadaCom([{ x: 10 }]);
    fundos([400, PRETO]);
    const vigia = vigiarVidro(camada, avisos());
    camada.classList.add("co-glass-layer--probe-ink", "co-glass-layer--probe-icon");
    fundos([400, BRANCO]);
    vigia.mudou();
    vi.advanceTimersByTime(3000);
    expect(tintas(camada)).toEqual(["light"]);
    camada.classList.remove("co-glass-layer--probe-ink", "co-glass-layer--probe-icon");
    vi.advanceTimersByTime(300);
    expect(tintas(camada)).toEqual(["dark"]);
    vigia.parar();
  });

  it("a altura medida, acima da de repouso, vai para o <html>, e sai com a camada", () => {
    const camada = camadaCom([{ x: 10 }]);
    delete camada.dataset["position"];
    fundos([400, PRETO]);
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
    const camada = camadaCom([{ x: 10 }]);
    fundos([400, PRETO]);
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
    const camada = camadaCom([{ x: 10 }]);
    delete camada.dataset["position"];
    camada.dataset["compact"] = "true";
    fundos([400, PRETO]);
    camada.getBoundingClientRect = () => caixa(0, 0, 300, 96.4);
    const vigia = vigiarVidro(camada, avisos());
    expect(document.documentElement.style.getPropertyValue("--co-glass-height")).toBe("");
    vigia.parar();
  });

  describe("a página que encurta", () => {
    function encolhida(quem: "janela" | "contêiner") {
      const camada = camadaCom([{ x: 10 }]);
      fundos([400, PRETO]);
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

    it("o arranjo e a tinta mudam no próprio aviso, sem esperar um quadro", () => {
      const { camada, crescer } = capsula();
      fundos([400, PRETO]);
      const vigia = vigiarVidro(camada, avisos());
      const peca = camada.querySelector(".co-glass") as HTMLElement;
      expect(peca.dataset["ink"]).toBe("light");
      fundos([400, BRANCO]);
      vi.advanceTimersByTime(1000);
      crescer();
      expect("tall" in camada.dataset).toBe(true);
      expect(camada.dataset["tight"]).toBe("label");
      vi.advanceTimersByTime(0);
      expect(peca.dataset["ink"]).toBe("dark");
      vigia.parar();
    });

    it("a camada sai da observação durante o aviso e volta no quadro seguinte", () => {
      const { camada, crescer } = capsula();
      fundos([400, PRETO]);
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
      fundos([400, PRETO]);
      const vigia = vigiarVidro(camada, avisos());
      crescer();
      expect("tall" in camada.dataset).toBe(true);
      vi.advanceTimersToNextFrame();
      expect(document.documentElement.style.getPropertyValue("--co-glass-height")).toBe("");
      vigia.parar();
    });

    it("com a cápsula a caminho, a amostra espera ela chegar", () => {
      const { camada } = capsula();
      fundos([400, PRETO]);
      const vigia = vigiarVidro(camada, avisos());
      const andando = vi.spyOn(capsulaDeVidro, "capsulaEmMovimento").mockReturnValue(true);
      const ler = fundos([400, BRANCO]);
      vigia.mudou();
      vi.advanceTimersByTime(1000);
      expect(ler).not.toHaveBeenCalled();
      andando.mockReturnValue(false);
      vi.advanceTimersByTime(1000);
      expect(ler).toHaveBeenCalled();
      andando.mockRestore();
      vigia.parar();
    });

    it("a tinta que chega depois é observada pela mesma vigia, e a que saiu deixa de ser", () => {
      const { camada, tinta } = capsula();
      fundos([400, PRETO]);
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
      fundos([400, PRETO]);
      const vigia = vigiarVidro(camada, avisos());
      Object.defineProperty(tinta, "offsetHeight", { value: 55 });
      window.dispatchEvent(new Event("resize"));
      expect("tall" in camada.dataset).toBe(true);
      vigia.parar();
    });
  });
});
