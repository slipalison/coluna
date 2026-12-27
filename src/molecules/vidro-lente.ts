/**
 * A lente do vidro (ADR-034): numa faixa junto do contorno, o fundo que se vê
 * através da peça se curva para dentro, como na beira de um vidro grosso. O
 * miolo não se move. É um acréscimo ao vidro da folha, e só onde o navegador
 * aplica filtro SVG ao `backdrop-filter`: nos outros este módulo não toca no
 * documento, e o vidro é o de sempre.
 *
 * Cada peça tem um filtro com um mapa do tamanho e do canto dela. A força vai
 * de 0 a 1 e é ela que entra e sai, quadro a quadro: a lente nunca liga nem
 * desliga de uma vez.
 */
const SVG = "http://www.w3.org/2000/svg";

/** A largura da faixa que curva, em px. O resto da peça é miolo. */
const FAIXA = 20;
/**
 * Quanto o fundo anda no próprio contorno, em px. No fim da faixa, zero. Fica
 * abaixo de metade da faixa: a partir daí a curva dobraria sobre si, e o fundo
 * apareceria espelhado, em manchas soltas na beira (ADR-034).
 */
const DESVIO = 4;
/**
 * O desvio some no próprio fio do contorno, e está inteiro a esta distância, em
 * px. Sem isso, o pixel do recorte, que é meio peça e meio página, mistura um
 * fundo que veio de longe, e o contorno sai pontilhado (medido, ADR-034).
 */
const FIO = 2;

/**
 * Acima desta largura da CAMADA, em px, não há lente: o custo dela cresce com a
 * peça, e na barra larga tira quadros da rolagem (medido, ADR-034). O maior
 * celular em pé, de 480px, cabe aqui. É a da camada, e não a da peça: a barra
 * larga que encolhe continua sendo uma barra larga.
 */
const LARGA = 448;
/** Quanto a camada e a rolagem ficam paradas até a lente voltar, em ms. Mais que a saída, para o mapa só trocar com a força em zero. */
const REPOUSO = 160;
/** A saída e a volta, em ms. */
const SAIDA = 120;
const VOLTA = 280;

/** As preferências do sistema que dispensam a lente. Quem diz se dispensam é a folha; aqui só se sabe quando perguntar de novo. */
const PREFERENCIAS = [
  "(prefers-reduced-motion: reduce)",
  "(prefers-reduced-transparency: reduce)",
  "(prefers-contrast: more)",
  "(forced-colors: active)",
];

/** O tamanho e o canto de uma peça de vidro, em px. */
export interface Forma {
  largura: number;
  altura: number;
  raio: number;
}

/**
 * O navegador aplica filtro SVG ao que está ATRÁS do elemento? O WebKit e o
 * Gecko aceitam a sintaxe e não a pintam, então o `CSS.supports` diz sim nos
 * três; e um script não lê o pixel do fundo para conferir. Por isso a segunda
 * pergunta é pelo motor (ADR-034). O Chrome do iPhone é WebKit, e se apresenta
 * como `CriOS`.
 */
export function curvaOFundo(): boolean {
  if (typeof CSS === "undefined" || typeof CSS.supports !== "function") return false;
  if (!CSS.supports("backdrop-filter", "url(#a)")) return false;
  const { userAgent, userAgentData } = navigator as Navigator & {
    userAgentData?: { brands?: readonly { brand: string }[] };
  };
  const marcas = userAgentData?.brands;
  if (marcas !== undefined && marcas.length > 0) return marcas.some(({ brand }) => brand === "Chromium");
  return /\bChrom(?:e|ium)\/\d/.test(userAgent);
}

/** O contorno mais perto de um ponto: a que distância está, para dentro, e para que lado. */
function ateOContorno(x: number, y: number, { largura, altura, raio }: Forma) {
  const dx = x - largura / 2;
  const dy = y - altura / 2;
  const alemX = Math.abs(dx) - (largura / 2 - raio);
  const alemY = Math.abs(dy) - (altura / 2 - raio);
  const ladoX = Math.sign(dx);
  const ladoY = Math.sign(dy);
  if (alemX > 0 && alemY > 0) {
    const longe = Math.hypot(alemX, alemY);
    return { dentro: raio - longe, nx: (ladoX * alemX) / longe, ny: (ladoY * alemY) / longe };
  }
  return alemX > alemY ? { dentro: raio - alemX, nx: ladoX, ny: 0 } : { dentro: raio - alemY, nx: 0, ny: ladoY };
}

/** Quanto a lente curva, de 0 (fim da faixa) a 1 (contorno). Começa sem quina: o quadrado tem inclinação zero no fim da faixa. */
const perfil = (t: number) => t * t;

/** Zero no pixel de fora, inteiro a `FIO` px do contorno. */
const doFio = (dentro: number) => Math.min(Math.max((dentro - 0.5) / (FIO - 0.5), 0), 1);

/**
 * O mapa, um pixel por px da peça, em RGBA: o vermelho é o desvio em x e o
 * verde, em y, com 128 parado.
 */
export function desenharMapa(forma: Forma): Uint8ClampedArray<ArrayBuffer> {
  const { largura, altura } = forma;
  const faixa = Math.min(FAIXA, forma.raio);
  const pontos = new Uint8ClampedArray(largura * altura * 4).fill(128);
  for (let i = 0; i < largura * altura; i += 1) {
    pontos[i * 4 + 3] = 255;
    const { dentro, nx, ny } = ateOContorno((i % largura) + 0.5, Math.floor(i / largura) + 0.5, forma);
    if (dentro >= faixa) continue;
    // Faixa mais estreita, desvio menor na mesma conta: a curva também não dobra ali.
    const quanto = (faixa / FAIXA) * perfil(1 - dentro / faixa) * doFio(dentro);
    pontos[i * 4] = 128 - 127 * nx * quanto;
    pontos[i * 4 + 1] = 128 - 127 * ny * quanto;
  }
  return pontos;
}

/** O mapa como imagem `data:`, que a CSP de quem usa já aceita (`img-src 'self' data:`). */
function imagemDoMapa(forma: Forma): string | null {
  const tela = document.createElement("canvas");
  tela.width = forma.largura;
  tela.height = forma.altura;
  const pincel = tela.getContext("2d", { willReadFrequently: true });
  if (pincel === null) return null;
  pincel.putImageData(new ImageData(desenharMapa(forma), forma.largura, forma.altura), 0, 0);
  return tela.toDataURL();
}

/** Quantos mapas a camada guarda: os da cápsula aberta e encolhida, os da ação, e os de uma volta da tela. */
const GUARDADOS = 8;

/** Os mapas já desenhados: a cápsula vai e volta entre dois tamanhos, e só a primeira ida desenha. */
function guardarMapas(): (forma: Forma) => string | null {
  const prontos = new Map<string, string>();
  return (forma) => {
    const chave = Object.values(forma).join(" ");
    const pronto = prontos.get(chave);
    if (pronto !== undefined) return pronto;
    const imagem = imagemDoMapa(forma);
    if (imagem === null) return null;
    const [velho] = prontos.keys();
    if (velho !== undefined && prontos.size >= GUARDADOS) prontos.delete(velho);
    prontos.set(chave, imagem);
    return imagem;
  };
}

function criar<N extends keyof SVGElementTagNameMap>(nome: N, atributos: Readonly<Record<string, string>>) {
  const elemento = document.createElementNS(SVG, nome);
  for (const [chave, valor] of Object.entries(atributos)) elemento.setAttribute(chave, valor);
  return elemento;
}

let numero = 0;
/** Um id que ninguém no documento usa, nem outra cópia deste pacote. */
function idNovo(): string {
  do numero += 1;
  while (document.getElementById(`co-lente-${numero}`) !== null);
  return `co-lente-${numero}`;
}

/** A lente de UMA peça de vidro. */
class Peca {
  readonly filtro: SVGFilterElement;
  private readonly mapa: SVGFEImageElement;
  private readonly curva: SVGFEDisplacementMapElement;
  /** A forma do mapa que está no filtro. */
  private feita = "";
  /** O mapa está decodificado: antes disso, o filtro deslocaria a peça inteira. */
  private pronta = false;
  /** O mapa está a caminho. */
  carregando = false;

  constructor(
    readonly vidro: HTMLElement,
    private readonly mapaDe: (forma: Forma) => string | null,
    private readonly aoCarregar: () => void,
  ) {
    const id = idNovo();
    // As medidas são frações da peça: enquanto a largura dela anima, a lente
    // que está saindo se estica com ela, e não fica para trás.
    this.filtro = criar("filter", { id, x: "0", y: "0", width: "1", height: "1", "color-interpolation-filters": "sRGB" });
    this.mapa = criar("feImage", { preserveAspectRatio: "none", result: "mapa" });
    this.curva = criar("feDisplacementMap", {
      in: "SourceGraphic",
      in2: "mapa",
      scale: "0",
      xChannelSelector: "R",
      yChannelSelector: "G",
    });
    this.filtro.append(this.mapa, this.curva);
    vidro.style.setProperty("--co-glass-lens", `url(#${id})`);
  }

  private forma(): Forma {
    const largura = this.vidro.offsetWidth;
    const altura = this.vidro.offsetHeight;
    const canto = Number.parseFloat(getComputedStyle(this.vidro).borderTopLeftRadius) || 0;
    return { largura, altura, raio: Math.min(canto, largura / 2, altura / 2) };
  }

  /** O mapa é o desta forma? */
  emDia(): boolean {
    return this.feita === Object.values(this.forma()).join(" ");
  }

  /** Redesenha o mapa se a forma mudou. Só com a força em zero: trocar o mapa de uma lente à vista seria um salto. */
  refazer(): void {
    const forma = this.forma();
    const feita = Object.values(forma).join(" ");
    if (feita === this.feita) return;
    this.feita = feita;
    this.pronta = false;
    const imagem = forma.raio < 1 ? null : this.mapaDe(forma);
    this.carregando = imagem !== null;
    // Sem o mapa esta peça não tem lente, e o vidro dela fica como é.
    if (imagem === null) return;
    this.mapa.setAttribute("href", imagem);
    const chegou = (pronta: boolean) => {
      if (this.feita !== feita) return;
      this.pronta = pronta;
      this.carregando = false;
      this.aoCarregar();
    };
    // O `feImage` do Chromium não avisa quando carrega (medido, ADR-034). Quem
    // avisa é uma imagem com o mesmo endereço, que os dois buscam no mesmo lugar.
    const espelho = new Image();
    espelho.src = imagem;
    espelho.decode().then(
      () => chegou(true),
      () => chegou(false),
    );
  }

  curvar(forca: number): void {
    const suave = forca * forca * (3 - 2 * forca);
    this.curva.setAttribute("scale", (2 * DESVIO * suave).toFixed(2));
    this.vidro.toggleAttribute("data-lens", this.pronta && forca > 0);
  }

  soltar(): void {
    this.filtro.remove();
    delete this.vidro.dataset["lens"];
    this.vidro.style.removeProperty("--co-glass-lens");
  }
}

export interface Lente {
  /** O que há na camada, ou a forma de uma peça, pode ter mudado. */
  conferir: () => void;
  /** A página rolou. */
  rolou: () => void;
  parar: () => void;
}

const NENHUMA: Lente = { conferir: () => undefined, rolou: () => undefined, parar: () => undefined };

/** Põe a lente nas peças de vidro da camada. `dispensada` diz se, agora, ela não deve existir. */
export function porLente(camada: HTMLElement, dispensada: () => boolean): Lente {
  if (typeof ResizeObserver === "undefined" || !curvaOFundo()) return NENHUMA;

  const oficina = criar("svg", { class: "co-glass-lens", width: "0", height: "0", "aria-hidden": "true" });
  // Fora da camada: quem mede o contraste dela conta cada `svg` de dentro como ícone.
  document.body.append(oficina);
  const pecas = new Map<Element, Peca>();
  const mapaDe = guardarMapas();
  /** Uma força só para a camada: a cápsula e a ação entram e saem juntas. */
  let forca = 0;
  /** A camada está parada e pode ter lente. */
  let assentada = false;
  let quadro = 0;
  let antes = 0;
  let repouso: ReturnType<typeof setTimeout> | undefined;

  const passo = (agora: number) => {
    // Um quadro perdido não vira um salto da lente: o passo tem teto. E tem piso:
    // o quadro pode ter começado antes de alguém o pedir.
    const ms = Math.min(Math.max(agora - antes, 0), 34);
    antes = agora;
    const alvo = assentada && [...pecas.values()].every((peca) => !peca.carregando) ? 1 : 0;
    if (forca !== alvo) {
      forca = alvo === 1 ? Math.min(forca + ms / VOLTA, 1) : Math.max(forca - ms / SAIDA, 0);
      for (const peca of pecas.values()) peca.curvar(forca);
    }
    quadro = forca === alvo ? 0 : requestAnimationFrame(passo);
  };
  const andar = () => {
    if (quadro !== 0) return;
    antes = performance.now();
    quadro = requestAnimationFrame(passo);
  };
  const podeTer = () => camada.offsetWidth <= LARGA && !dispensada();
  const emDia = () => [...pecas.values()].every((peca) => peca.emDia());

  /** A camada e a página pararam: os mapas que mudaram se refazem, e a lente volta. */
  const assentar = () => {
    if (!podeTer()) return;
    // Numa máquina lenta a saída pode não ter acabado: o mapa espera por ela.
    if (forca > 0 && !emDia()) {
      esperar();
      return;
    }
    for (const peca of pecas.values()) peca.refazer();
    assentada = true;
    andar();
  };
  const esperar = () => {
    clearTimeout(repouso);
    repouso = setTimeout(assentar, REPOUSO);
  };

  const conferir = () => {
    const vidros = new Set<Element>(camada.querySelectorAll(".co-glass"));
    for (const [vidro, peca] of pecas) {
      if (vidros.has(vidro)) continue;
      tamanho.unobserve(vidro);
      peca.soltar();
      pecas.delete(vidro);
    }
    for (const vidro of vidros) {
      if (pecas.has(vidro)) continue;
      const peca = new Peca(vidro as HTMLElement, mapaDe, andar);
      oficina.append(peca.filtro);
      pecas.set(vidro, peca);
      tamanho.observe(vidro);
    }
    // A forma primeiro: enquanto a peça anima, a preferência não é relida a cada quadro.
    if (assentada && emDia() && podeTer()) return;
    assentada = false;
    andar();
    esperar();
  };
  const tamanho = new ResizeObserver(conferir);
  tamanho.observe(camada);
  const preferencias = PREFERENCIAS.map((consulta) => window.matchMedia(consulta));
  for (const preferencia of preferencias) preferencia.addEventListener("change", conferir);

  return {
    conferir,
    // A lente acesa não custa quadro, e a rolagem não a toca. A que saiu, porque
    // a cápsula mudou de tamanho, só volta com a página parada: entrar durante a
    // rolagem perdia quadros (medido, ADR-034).
    rolou: () => {
      if (!assentada) esperar();
    },
    parar: () => {
      tamanho.disconnect();
      for (const preferencia of preferencias) preferencia.removeEventListener("change", conferir);
      cancelAnimationFrame(quadro);
      clearTimeout(repouso);
      for (const peca of pecas.values()) peca.soltar();
      pecas.clear();
      oficina.remove();
    },
  };
}
