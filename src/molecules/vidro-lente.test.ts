import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import folha from "../styles.css?raw";
import { mensagemDaVigia, vigiarCsp } from "../test/csp";
import { curvaOFundo, desenharMapa, porLente, type Forma, type Lente } from "./vidro-lente";
import { vigiarVidro } from "./vidro-vigia";

/**
 * A lente do vidro (ADR-034). O happy-dom não pinta, não mede e não carrega o
 * `feImage`: aqui a caixa, o relógio e o navegador são simulados, e o resto é o
 * de verdade. O pixel (o miolo parado, a beira que curva) está medido no ADR.
 */

// --------------------------------------------------------------- o mapa --

/** O desvio em x e y de um ponto do mapa, de -127 a 127. */
function desvio(mapa: Uint8ClampedArray, { largura }: Forma, x: number, y: number) {
  const i = (y * largura + x) * 4;
  return [(mapa[i] ?? 0) - 128, (mapa[i + 1] ?? 0) - 128];
}

describe("o mapa da lente", () => {
  const capsula: Forma = { largura: 290, altura: 60, raio: 30 };
  const mapa = desenharMapa(capsula);

  it("o miolo está parado, ponto por ponto", () => {
    for (let y = 20; y < 40; y += 1) {
      for (let x = 30; x < 260; x += 1) expect(desvio(mapa, capsula, x, y), `${x},${y}`).toEqual([0, 0]);
    }
  });

  it("na beira o fundo vem de dentro, no rumo do contorno: em cima, embaixo, nas pontas e na curva", () => {
    const [cimaX, cimaY] = desvio(mapa, capsula, 145, 2) as [number, number];
    expect(cimaX).toBe(0);
    expect(cimaY).toBeGreaterThan(90);
    expect(desvio(mapa, capsula, 145, 57)[1]).toBeLessThan(-90);
    expect(desvio(mapa, capsula, 2, 30)[0]).toBeGreaterThan(90);
    expect(desvio(mapa, capsula, 287, 30)[0]).toBeLessThan(-90);
    const [curvaX, curvaY] = desvio(mapa, capsula, 10, 10) as [number, number];
    expect(curvaX).toBeGreaterThan(60);
    expect(Math.abs(curvaX - curvaY)).toBeLessThanOrEqual(1);
  });

  it("no pixel do recorte, e fora dele, o fundo não anda: é o que deixava o contorno pontilhado", () => {
    let vistos = 0;
    for (let y = 0; y < 60; y += 1) {
      for (let x = 0; x < 290; x += 1) {
        const ate = Math.hypot(Math.max(30 - (x + 0.5), x + 0.5 - 260, 0), y + 0.5 - 30);
        const dentro = Math.min(30 - ate, 30 - Math.abs(y + 0.5 - 30));
        if (dentro > 0.5) continue;
        vistos += 1;
        expect(desvio(mapa, capsula, x, y), `${x},${y}`).toEqual([0, 0]);
      }
    }
    expect(vistos).toBeGreaterThan(400);
  });

  it("começa sem quina e só cresce até 2 px do contorno", () => {
    const desce = Array.from({ length: 19 }, (_, i) => desvio(mapa, capsula, 145, 20 - i)[1] ?? 0);
    expect(desce.slice(0, 2).every((d) => d <= 1), String(desce)).toBe(true);
    expect(desce.every((d, i) => i === 0 || d >= (desce[i - 1] ?? 0)), String(desce)).toBe(true);
  });

  it("com o canto menor que a faixa, a faixa cabe nele", () => {
    const barra: Forma = { largura: 60, altura: 40, raio: 6 };
    expect(desvio(desenharMapa(barra), barra, 30, 7)).toEqual([0, 0]);
    expect(desvio(desenharMapa(barra), barra, 30, 2)[1]).toBeGreaterThan(10);
  });
});

// ------------------------------------------------------------ o navegador --

function navegador(userAgent: string, marcas?: readonly string[], aceita = true) {
  vi.stubGlobal("CSS", { supports: () => aceita });
  vi.stubGlobal("navigator", { userAgent, ...(marcas ? { userAgentData: { brands: marcas.map((brand) => ({ brand })) } } : {}) });
}
const CHROME = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36";
const SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1";
const CHROME_DO_IPHONE = SAFARI.replace("Version/26.0", "CriOS/140.0.0.0");
const FIREFOX = "Mozilla/5.0 (X11; Linux x86_64; rv:142.0) Gecko/20100101 Firefox/142.0";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  document.body.replaceChildren();
});

it.each([
  ["Chrome no Android", CHROME, undefined, true, true],
  ["Edge, pelas marcas", CHROME, ["Chromium", "Microsoft Edge"], true, true],
  ["marcas de outro motor", CHROME, ["Outro"], true, false],
  ["Safari", SAFARI, undefined, true, false],
  ["Chrome do iPhone, que é WebKit", CHROME_DO_IPHONE, undefined, true, false],
  ["Firefox", FIREFOX, undefined, true, false],
  ["Chromium antigo, sem a sintaxe", CHROME, undefined, false, false],
] as const)("%s", (_, agente, marcas, aceita, esperado) => {
  navegador(agente, marcas, aceita);
  expect(curvaOFundo()).toBe(esperado);
});

it("sem `CSS` (no servidor), não", () => {
  vi.stubGlobal("CSS", undefined);
  expect(curvaOFundo()).toBe(false);
});

// ---------------------------------------------------------------- a lente --

/** O `scale` com a força cheia: o dobro do desvio no contorno. */
const CHEIA = 8;

describe("a lente na camada", () => {
  let tamanhoMudou: () => void = () => undefined;
  let observados = new Set<Element>();
  let desenhos = 0;
  let semTela = false;
  let quebrada = false;
  let lentes: Lente[] = [];
  let ouvintes = new Map<string, Set<() => void>>();
  let pendentes: (() => void)[] = [];

  beforeEach(() => {
    desenhos = 0;
    semTela = false;
    quebrada = false;
    lentes = [];
    pendentes = [];
    observados = new Set();
    ouvintes = new Map();
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout", "performance", "requestAnimationFrame", "cancelAnimationFrame"],
    });
    navegador(CHROME);
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(aviso: () => void) {
          tamanhoMudou = aviso;
        }
        observe = (e: Element) => observados.add(e);
        unobserve = (e: Element) => observados.delete(e);
        disconnect = () => observados.clear();
      },
    );
    vi.stubGlobal("matchMedia", (consulta: string) => ({
      matches: false,
      addEventListener: (_: string, ouvinte: () => void) => ouvintes.set(consulta, (ouvintes.get(consulta) ?? new Set()).add(ouvinte)),
      removeEventListener: (_: string, ouvinte: () => void) => ouvintes.get(consulta)?.delete(ouvinte),
    }));
    vi.stubGlobal("ImageData", class {});
    vi.stubGlobal(
      "Image",
      class {
        src = "";
        decode = () => (this.src === "data:quebrada" ? Promise.reject(new Error("quebrada")) : new Promise<void>((k) => pendentes.push(k)));
      },
    );
    const proto = HTMLCanvasElement.prototype;
    vi.spyOn(proto, "getContext").mockImplementation((() => (semTela ? null : { putImageData: () => (desenhos += 1) })) as never);
    vi.spyOn(proto, "toDataURL").mockImplementation(() => (quebrada ? "data:quebrada" : `data:image/png;base64,${desenhos}`));
  });
  afterEach(() => {
    for (const lente of lentes) lente.parar();
    vi.restoreAllMocks();
  });

  function medir(vidro: HTMLElement, largura: number, altura = 60, raio = 30) {
    Object.defineProperty(vidro, "offsetWidth", { configurable: true, value: largura });
    Object.defineProperty(vidro, "offsetHeight", { configurable: true, value: altura });
    vidro.style.borderTopLeftRadius = `${raio}px`;
  }
  function vidroDe(largura: number) {
    const vidro = document.createElement("div");
    vidro.className = "co-glass";
    medir(vidro, largura);
    return vidro;
  }
  function montar(...larguras: number[]) {
    const camada = document.createElement("div");
    medir(camada, 361);
    camada.append(...larguras.map(vidroDe));
    document.body.append(camada);
    const estado = { dispensada: false };
    const lente = porLente(camada, () => estado.dispensada);
    lentes.push(lente);
    lente.conferir();
    return { camada, lente, estado, vidros: [...camada.children] as HTMLElement[] };
  }
  const filtroDe = (vidro: HTMLElement) => {
    const id = /#([\w-]+)/.exec(vidro.style.getPropertyValue("--co-glass-lens"))?.[1] ?? "";
    return document.getElementById(id) as Element;
  };
  const escala = (vidro: HTMLElement) => Number(filtroDe(vidro).querySelector("feDisplacementMap")?.getAttribute("scale"));
  /** Decodifica os mapas pedidos. */
  const carregar = async () => {
    for (const pronto of pendentes.splice(0)) pronto();
    await Promise.resolve();
  };
  /** Do nascimento até a lente cheia. */
  const assentar = async () => {
    vi.advanceTimersByTime(200);
    await carregar();
    vi.advanceTimersByTime(500);
  };
  /** Anda o relógio e anota a força a cada quadro. */
  function forcas(vidro: HTMLElement, ms: number) {
    const lidas = [escala(vidro)];
    for (let i = 0; i < ms / 16; i += 1) {
      vi.advanceTimersByTime(16);
      lidas.push(escala(vidro));
    }
    return lidas;
  }
  const maiorSalto = (lidas: readonly number[]) => Math.max(...lidas.slice(1).map((f, i) => Math.abs(f - (lidas[i] ?? 0))));

  it("fora do Chromium não toca no documento", () => {
    navegador(SAFARI);
    const antes = document.body.innerHTML;
    const { lente, vidros } = montar(290);
    lente.conferir();
    vi.advanceTimersByTime(1000);
    expect(document.querySelector("svg")).toBeNull();
    expect(vidros[0]).not.toHaveAttribute("data-lens");
    expect(vidros[0]?.style.getPropertyValue("--co-glass-lens")).toBe("");
    expect(antes).toBe("");
  });

  it("espera o mapa carregar, e entra aos poucos", async () => {
    const { vidros } = montar(290);
    const [capsula] = vidros as [HTMLElement];
    vi.advanceTimersByTime(1000);
    expect(capsula, "sem o mapa, o filtro deslocaria a peça inteira").not.toHaveAttribute("data-lens");
    await carregar();
    const lidas = forcas(capsula, 500);
    expect(capsula).toHaveAttribute("data-lens");
    expect(lidas[0]).toBe(0);
    expect(lidas.at(-1)).toBe(CHEIA);
    expect(lidas.every((f, i) => i === 0 || f >= (lidas[i - 1] ?? 0))).toBe(true);
    expect(maiorSalto(lidas)).toBeLessThan((lidas.at(-1) ?? 0) / 5);
  });

  it.each<Forma>([{ largura: 290, altura: 60, raio: 30 }, { largura: 68, altura: 60, raio: 30 }, { largura: 60, altura: 40, raio: 6 }])(
    "o texto que passa na beira não suja: nada estica mais que 1,7 vez, nem dobra, e a curva se percebe (%o)",
    async (forma) => {
      const { vidros, lente } = montar(forma.largura);
      const [vidro] = vidros as [HTMLElement];
      medir(vidro, forma.largura, forma.altura, forma.raio);
      lente.conferir();
      await assentar();
      const mapa = desenharMapa(forma);
      // De onde vem cada ponto, em px, do contorno ao meio.
      const deOnde = Array.from({ length: forma.altura / 2 }, (_, y) => y + (escala(vidro) * (desvio(mapa, forma, forma.largura / 2, y)[1] ?? 0)) / 255);
      const passos = deOnde.slice(1).map((y, i) => y - (deOnde[i] ?? 0));
      expect(Math.min(...passos), "dobra").toBeGreaterThan(0);
      expect(1 / Math.min(...passos), String(passos)).toBeLessThanOrEqual(1.7);
      expect(1 / Math.min(...passos)).toBeGreaterThan(1.2);
    },
  );

  it("cada peça tem um filtro e um id só dela, também entre duas camadas", () => {
    const { vidros } = montar(290, 60);
    const outra = montar(290);
    const ids = [...vidros, ...outra.vidros].map((v) => filtroDe(v).id);
    expect(new Set(ids).size).toBe(3);
    // A isca: um id que já existe no documento é pulado.
    const proximo = Number(/\d+$/.exec(ids.at(-1) ?? "")?.[0]) + 1;
    const tomado = document.createElement("i");
    tomado.id = `co-lente-${proximo}`;
    document.body.append(tomado);
    expect(filtroDe(montar(70).vidros[0] as HTMLElement).id).toBe(`co-lente-${proximo + 1}`);
  });

  it("o mapa se refaz só quando o tamanho ou o canto muda, e com a força em zero", async () => {
    const { vidros, lente } = montar(290);
    const [capsula] = vidros as [HTMLElement];
    await assentar();
    const cheia = escala(capsula);
    expect(desenhos).toBe(1);
    lente.conferir();
    tamanhoMudou();
    vi.advanceTimersByTime(1000);
    expect(desenhos, "nada mudou").toBe(1);
    expect(escala(capsula)).toBe(cheia);

    medir(capsula, 180);
    tamanhoMudou();
    const saindo = forcas(capsula, 130);
    expect(saindo.at(-1)).toBe(0);
    expect(desenhos, "ainda se move").toBe(1);
    medir(capsula, 68);
    tamanhoMudou();
    await assentar();
    expect(desenhos).toBe(2);
    expect(escala(capsula)).toBe(cheia);

    medir(capsula, 68, 60, 20);
    lente.conferir();
    await assentar();
    expect(desenhos, "só o canto mudou").toBe(3);
  });

  it("guarda os mapas: a cápsula que encolhe e abre de novo só desenha na primeira vez, e não guarda sem fim", async () => {
    const { vidros } = montar(290);
    const [capsula] = vidros as [HTMLElement];
    await assentar();
    const passar = async (largura: number) => {
      medir(capsula, largura);
      tamanhoMudou();
      await assentar();
      expect(capsula, String(largura)).toHaveAttribute("data-lens");
    };
    await passar(180);
    expect(desenhos).toBe(2);
    await passar(290);
    await passar(180);
    expect(desenhos, "os dois já existiam").toBe(2);
    for (let largura = 200; largura < 208; largura += 1) await passar(largura);
    expect(desenhos).toBe(10);
    await passar(290);
    expect(desenhos, "saiu para dar lugar aos novos").toBe(11);
  });

  it("a que foi e voltou ao mesmo tamanho não redesenha, e a lente volta", async () => {
    const { vidros } = montar(290);
    const [capsula] = vidros as [HTMLElement];
    await assentar();
    medir(capsula, 200);
    tamanhoMudou();
    vi.advanceTimersByTime(100);
    medir(capsula, 290);
    tamanhoMudou();
    vi.advanceTimersByTime(1000);
    expect(desenhos).toBe(1);
    expect(capsula).toHaveAttribute("data-lens");
  });

  it.each([
    ["constante, a 1,2 px por ms", () => 19.2],
    ["cinco empurrões de leitura, a 1,8 px por ms", (quadro: number) => 28.8 * Math.exp(-((quadro * 16) % 900) / 200)],
    ["voando", () => 60],
  ])("rolar não mexe na lente: %s", async (_, passo) => {
    const camada = document.createElement("div");
    medir(camada, 361);
    const vidros = [vidroDe(290), vidroDe(60)];
    camada.append(...vidros);
    document.body.append(camada);
    const vigia = vigiarVidro(camada, { aoEncolher: () => undefined, aoSairDoTopo: () => undefined });
    await assentar();
    let y = 0;
    const lidas = Array.from({ length: 280 }, (__, quadro) => {
      y += passo(quadro);
      document.documentElement.scrollTop = y;
      document.dispatchEvent(new Event("scroll"));
      vi.advanceTimersByTime(16);
      return vidros.map(escala);
    });
    vigia.parar();
    document.documentElement.scrollTop = 0;
    expect(lidas.flat().every((forca) => forca === CHEIA)).toBe(true);
  });

  it("a cápsula que encolhe durante a rolagem só recebe a lente de volta com a página parada", async () => {
    const camada = document.createElement("div");
    medir(camada, 361);
    const capsula = vidroDe(290);
    camada.append(capsula);
    document.body.append(camada);
    const vigia = vigiarVidro(camada, { aoEncolher: () => undefined, aoSairDoTopo: () => undefined });
    await assentar();
    medir(capsula, 68);
    tamanhoMudou();
    const rolando: number[] = [];
    for (let quadro = 0; quadro < 80; quadro += 1) {
      document.documentElement.scrollTop = quadro * 10;
      document.dispatchEvent(new Event("scroll"));
      vi.advanceTimersByTime(16);
      await carregar();
      rolando.push(escala(capsula));
    }
    // Saiu, e nenhum quadro da rolagem a mexeu de novo.
    expect(rolando.slice(10).every((forca) => forca === 0), String(rolando)).toBe(true);
    await assentar();
    expect(escala(capsula)).toBe(CHEIA);
    vigia.parar();
    document.documentElement.scrollTop = 0;
  });

  /** A camada e a cápsula, que muda com ela. */
  const alargar = (camada: HTMLElement, capsula: HTMLElement, largura: number) => {
    medir(camada, largura);
    medir(capsula, largura);
    tamanhoMudou();
  };
  const comLente = (vidros: readonly HTMLElement[]) => vidros.map((vidro) => vidro.hasAttribute("data-lens"));

  it.each([[401], [449], [820]])("girar e voltar, 398 → %i → 398, devolve a lente sem redesenhar", async (largo) => {
    const { camada, vidros } = montar(398);
    const [capsula] = vidros as [HTMLElement];
    alargar(camada, capsula, 398);
    await assentar();
    expect(comLente(vidros)).toEqual([true]);
    alargar(camada, capsula, largo);
    await assentar();
    expect(comLente(vidros), String(largo)).toEqual([largo <= 448]);
    const antes = desenhos;
    alargar(camada, capsula, 398);
    await assentar();
    expect(comLente(vidros)).toEqual([true]);
    expect(desenhos).toBe(antes);
  });

  it("em camada larga não há lente, nem com a cápsula encolhida", async () => {
    const { camada, vidros } = montar(500, 60);
    const [capsula] = vidros as [HTMLElement];
    medir(camada, 568);
    tamanhoMudou();
    await assentar();
    expect(comLente(vidros), "aberta").toEqual([false, false]);
    medir(capsula, 68);
    tamanhoMudou();
    await assentar();
    expect(comLente(vidros), "encolhida").toEqual([false, false]);
    expect(desenhos).toBe(0);
  });

  it("a cápsula e a ação têm a mesma força, quadro a quadro, ao encolher e ao abrir", async () => {
    const { vidros } = montar(290, 60);
    const [capsula, acao] = vidros as [HTMLElement, HTMLElement];
    await assentar();
    for (const largura of [68, 290]) {
      medir(capsula, largura);
      tamanhoMudou();
      let menor = CHEIA;
      const quadro = () => {
        vi.advanceTimersByTime(16);
        expect(escala(acao)).toBe(escala(capsula));
        menor = Math.min(menor, escala(capsula));
      };
      for (let i = 0; i < 15; i += 1) quadro();
      await carregar();
      for (let i = 0; i < 30; i += 1) quadro();
      expect(menor).toBe(0);
      expect(escala(acao)).toBe(CHEIA);
    }
  });

  it("interrompida na saída, volta de onde está", async () => {
    const { vidros } = montar(290);
    const [capsula] = vidros as [HTMLElement];
    await assentar();
    medir(capsula, 280);
    tamanhoMudou();
    vi.advanceTimersByTime(48);
    medir(capsula, 290);
    tamanhoMudou();
    const lidas = forcas(capsula, 700);
    expect(lidas.at(-1)).toBe(CHEIA);
    expect(maiorSalto(lidas)).toBeLessThan(CHEIA / 3);
  });

  it.each([
    "(prefers-reduced-motion: reduce)",
    "(prefers-reduced-transparency: reduce)",
    "(prefers-contrast: more)",
    "(forced-colors: active)",
  ])("%s ligada na carga e desligada depois: a lente vem na hora, e sai se ela volta", async (consulta) => {
    const { vidros, estado, lente } = montar(290);
    estado.dispensada = true;
    lente.conferir();
    await assentar();
    expect(comLente(vidros)).toEqual([false]);
    expect(desenhos).toBe(0);
    const trocar = async (dispensada: boolean) => {
      estado.dispensada = dispensada;
      for (const ouvinte of ouvintes.get(consulta) ?? []) ouvinte();
      await assentar();
    };
    await trocar(false);
    expect(comLente(vidros)).toEqual([true]);
    await trocar(true);
    expect(comLente(vidros)).toEqual([false]);
    lente.parar();
    expect([...ouvintes.values()].every((quem) => quem.size === 0), "ouvinte esquecido").toBe(true);
  });

  it("sólida ou com menos movimento, não desenha nada; de volta ao vidro, a lente vem", async () => {
    const { vidros, lente, estado } = montar();
    estado.dispensada = true;
    const camada = document.body.lastElementChild?.previousElementSibling as HTMLElement;
    const vidro = vidroDe(290);
    camada.append(vidro);
    lente.conferir();
    await assentar();
    expect(vidros).toHaveLength(0);
    expect(desenhos).toBe(0);
    expect(vidro).not.toHaveAttribute("data-lens");
    estado.dispensada = false;
    lente.conferir();
    await assentar();
    expect(vidro).toHaveAttribute("data-lens");
  });

  it("a peça que sai leva o filtro dela, a que chega ganha o seu, e parar limpa o documento", async () => {
    const { camada, vidros, lente } = montar(290, 60);
    const [capsula, acao] = vidros as [HTMLElement, HTMLElement];
    await assentar();
    const daAcao = filtroDe(acao);
    const nova = vidroDe(74);
    acao.replaceWith(nova);
    lente.conferir();
    expect(daAcao.isConnected).toBe(false);
    expect(observados).toEqual(new Set([camada, capsula, nova]));
    await assentar();
    expect(nova).toHaveAttribute("data-lens");

    lente.conferir();
    lente.parar();
    expect(document.querySelector("svg")).toBeNull();
    expect(observados.size).toBe(0);
    for (const vidro of camada.children) {
      expect(vidro).not.toHaveAttribute("data-lens");
      expect((vidro as HTMLElement).style.getPropertyValue("--co-glass-lens")).toBe("");
    }
    expect(vi.getTimerCount()).toBe(0);
  });

  it("nada do que ela escreve a CSP `style-src 'self'; img-src 'self' data:` recusa (ADR-024)", async () => {
    const csp = vigiarCsp();
    const { lente } = montar(290);
    await assentar();
    const mapa = document.querySelector("feImage")?.getAttribute("href");
    lente.parar();
    const achados = csp.parar();
    expect(achados, mensagemDaVigia("a lente", achados)).toEqual([]);
    expect(mapa).toMatch(/^data:image\/png/);
  });

  it("mapa trocado antes de carregar não acende a lente, e mapa quebrado deixa o vidro de sempre", async () => {
    const { vidros } = montar(290);
    const [capsula] = vidros as [HTMLElement];
    vi.advanceTimersByTime(200);
    medir(capsula, 180);
    tamanhoMudou();
    vi.advanceTimersByTime(200);
    const [velho, novo] = pendentes.splice(0) as [() => void, () => void];
    velho();
    await Promise.resolve();
    vi.advanceTimersByTime(500);
    expect(capsula, "o mapa era o de antes").not.toHaveAttribute("data-lens");
    novo();
    await Promise.resolve();
    vi.advanceTimersByTime(500);
    expect(capsula).toHaveAttribute("data-lens");
    quebrada = true;
    const outra = montar(290);
    await assentar();
    expect(outra.vidros[0]).not.toHaveAttribute("data-lens");
  });

  it("sem tamanho, sem canto ou sem `canvas`, a peça fica com o vidro de sempre", async () => {
    const { vidros } = montar(0);
    await assentar();
    expect(desenhos).toBe(0);
    expect(vidros[0]).not.toHaveAttribute("data-lens");
    semTela = true;
    const outra = montar(290);
    await assentar();
    expect(outra.vidros[0]).not.toHaveAttribute("data-lens");
  });
});

describe("a folha", () => {
  const semLente = /\.co-glass::before \{[^}]*\}/.exec(folha)?.[0] ?? "";
  const comLente = /@media \(prefers-reduced-motion: no-preference\) \{\s*\.co-glass\[data-lens\]::before \{([^}]*)\}/.exec(folha)?.[1] ?? "";

  it("sem `data-lens` o vidro é o de antes, inteiro: é o que o Safari e o Firefox pintam", () => {
    expect(semLente).toContain("backdrop-filter: var(--co-glass-solid-filter, var(--co-glass-filter));");
    expect(semLente).not.toContain("lens");
  });

  it("a lente vem antes do desfoque, que a alisa, e só se nada pede o sólido nem menos movimento", () => {
    expect(comLente.trim()).toBe(
      "backdrop-filter: var(--co-glass-solid-filter, var(--co-glass-lens,) var(--co-glass-filter));",
    );
  });
});
