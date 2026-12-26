/**
 * A vigia da camada de vidro (ADR-030): quando a tinta se amostra de novo,
 * quando a cápsula encolhe e quanto a camada ocupa. É DOM puro, com o começo e
 * o fim nas mãos do `GlassLayer`. Só escreve atributo `data-*` e, no `:root`,
 * a altura medida pelo CSSOM — nunca um estilo injetado.
 */
import { assentarCapsula, capsulaEmMovimento } from "./vidro-capsula";
import { amostrador, EM_CRUZ, EM_LINHA } from "./vidro-fundo";
import { intervaloDaAmostra, escolherTinta, lerCor, type Tinta } from "./vidro-tinta";

/** Enquanto dura a amostra, a camada deixa o ponto passar (`styles.css`). */
const AMOSTRANDO = "co-glass-layer--sampling";
/** As classes que a guarda de UX liga enquanto captura (o contrato de medida). */
const EM_MEDIDA = ["co-glass-layer--probe-ink", "co-glass-layer--probe-icon"];
/** Quanto depois de a rolagem parar vem a última amostra, em ms. */
const DEPOIS_DE_PARAR = 140;
/** Quanto depois de o conteúdo mudar vem a última amostra: a tela já assentou. */
const DEPOIS_DE_ASSENTAR = 480;
/** Acima disto (px por ms) o fundo passa voando: só a amostra final conta. */
const RAPIDO = 1.2;
/** A altura da camada em repouso (`--co-glass-height`, na folha), em px. */
const ALTURA_DE_REPOUSO = 60;

const MIDIAS = [
  "(prefers-color-scheme: dark)",
  "(prefers-reduced-transparency: reduce)",
  "(prefers-contrast: more)",
  "(forced-colors: active)",
];

/**
 * A camada está sólida? Os cinco casos moram na FOLHA, e aqui só se lê o
 * resultado: cada um declara `--co-glass-solid-bg`. Uma condição escrita duas
 * vezes, na folha e no script, um dia diverge.
 */
export function camadaSolida(camada: HTMLElement): boolean {
  if (camada.dataset["solid"] === "true") return true;
  return getComputedStyle(camada).getPropertyValue("--co-glass-solid-bg").trim() !== "";
}

// ---------------------------------------------------------------- a tinta --

const temaEscuro = (camada: HTMLElement) => getComputedStyle(camada).colorScheme.includes("dark");

/** As luminâncias atrás do ícone e do rótulo. A aba que sumiu na cápsula encolhida não conta. */
function luzesDoItem(item: Element, luzes: ReturnType<typeof amostrador>): number[] {
  if (item.getBoundingClientRect().width === 0) return [];
  const icone = item.querySelector("svg")?.getBoundingClientRect();
  const rotulo = item.querySelector(".co-glass-label")?.getBoundingClientRect();
  return [
    ...(icone ? luzes(icone, 2, 2, EM_CRUZ) : []),
    ...(rotulo ? luzes(rotulo, 3, 1, EM_LINHA) : []),
  ];
}

/**
 * Amostra o fundo de cada peça de vidro (a cápsula, a ação, a barra) e escreve a
 * tinta dela. É UMA por peça, porque o véu é um só: duas tintas na mesma cápsula
 * pediriam dois véus, e a emenda entre eles apareceria.
 */
export function adaptarTinta(camada: HTMLElement): void {
  if (camadaSolida(camada)) return;
  const escuro = temaEscuro(camada);
  const doTema: Tinta = escuro ? "light" : "dark";
  const daTela = lerCor(getComputedStyle(camada).getPropertyValue("--co-bg")) ?? [1, 1, 1, 1];
  camada.classList.add(AMOSTRANDO);
  try {
    const luzes = amostrador(escuro, daTela);
    // Lê tudo antes de escrever: uma escrita no meio invalidaria o estilo já lido.
    const lidas = Array.from(camada.querySelectorAll<HTMLElement>(".co-glass")).map((peca) => {
      const itens = peca.matches(".co-glass-item") ? [peca] : [...peca.querySelectorAll(".co-glass-item")];
      return [peca, itens.flatMap((item) => luzesDoItem(item, luzes))] as const;
    });
    for (const [peca, doFundo] of lidas) {
      // A peça sem item à vista fica como estava.
      if (doFundo.length === 0) continue;
      const tinta = escolherTinta(doFundo, doTema);
      if (peca.dataset["ink"] !== tinta) peca.dataset["ink"] = tinta;
    }
  } finally {
    camada.classList.remove(AMOSTRANDO);
  }
}

// ------------------------------------------------------------- a rolagem --

export interface Rolagem {
  y: number;
  encolhida: boolean;
}

/** Menos que isto é tremor do dedo, e não direção. */
const TREMOR = 6;
/** Perto do topo a cápsula fica aberta. */
const PERTO_DO_TOPO = 120;

/**
 * Encolhe ao descer e abre ao subir. O elástico do iOS (abaixo de zero, ou
 * além do fim) não é direção nenhuma: a posição fica entre 0 e `fim`.
 */
export function aoRolar(antes: Rolagem, posicao: number, fim: number): Rolagem {
  const y = Math.min(Math.max(posicao, 0), Math.max(fim, 0));
  const andou = y - antes.y;
  if (Math.abs(andou) < TREMOR) return antes;
  return { y, encolhida: andou > 0 && y > PERTO_DO_TOPO };
}

/**
 * A página que encurta puxa a posição para o novo fim, e isso não é subir: a
 * regra passa a medir dali. Encurtada até perto do topo, a cápsula abre, que
 * não sobra rolagem para abri-la.
 */
export function aoEncurtar(antes: Rolagem, fim: number): Rolagem {
  const ultimo = Math.max(fim, 0);
  if (antes.y <= ultimo) return antes;
  return { y: ultimo, encolhida: antes.encolhida && ultimo > PERTO_DO_TOPO };
}

/** Quem rolou, se é a janela ou um contêiner que tem a camada dentro. */
function quemRolou(alvo: EventTarget | null, camada: HTMLElement): Element | null {
  if (alvo === document) return document.scrollingElement ?? document.documentElement;
  return alvo instanceof Element && alvo.contains(camada) ? alvo : null;
}

// -------------------------------------------------------------- a medida --

/**
 * O lugar de cada rótulo na cápsula, da folga ao aperto:
 * - `empilha`: a ação sobe uma linha, e a cápsula fica com a largura inteira;
 * - `aperto`: partes iguais não bastam, e cada aba tem a largura do próprio
 *   rótulo.
 */
export interface Arranjo {
  empilha: boolean;
  aperto: "label" | undefined;
}

/**
 * O ícone com o rótulo mede 40px. Acima disto a quina do rótulo da ponta, a 9px
 * da borda, sai do canto de 30px da cápsula, e o canto precisa diminuir.
 */
export const ALTURA_DO_ITEM_NO_CANTO = 42;

/** O respiro da pílula: 6px de cada lado do rótulo. Com menos, a quina dele sai do canto. */
const RESPIRO_DA_PILULA = 12;

export function arranjar(larguraDaCamada: number, larguraDaAcao: number, rotulos: readonly number[]): Arranjo {
  if (rotulos.length === 0) return { empilha: false, aperto: undefined };
  const VAO = 8;
  const RESPIRO = 8;
  const maior = Math.max(...rotulos);
  const parte = (largura: number) => (largura - RESPIRO) / rotulos.length;
  const aoLado = parte(larguraDaCamada - (larguraDaAcao === 0 ? 0 : larguraDaAcao + VAO));
  const empilha = larguraDaAcao > 0 && maior + RESPIRO_DA_PILULA > aoLado;
  const porAba = empilha ? parte(larguraDaCamada) : aoLado;
  return { empilha, aperto: maior + RESPIRO_DA_PILULA > porAba ? "label" : undefined };
}

/**
 * O canto, o empilhado e o aperto. Vale também encolhida: a letra que cresce
 * com a cápsula encolhida precisa do canto menor na hora, senão a quina do
 * rótulo fica fora do vidro.
 */
function arrumar(camada: HTMLElement) {
  const acao = camada.querySelector<HTMLElement>(".co-glass-action");
  const tintas = Array.from(camada.querySelectorAll<HTMLElement>(".co-capsule .co-glass-ink"));
  const rotulos = tintas.map((t) => t.offsetWidth);
  camada.toggleAttribute("data-tall", tintas.some((t) => t.offsetHeight > ALTURA_DO_ITEM_NO_CANTO));
  const { empilha, aperto } = arranjar(camada.clientWidth, acao?.offsetWidth ?? 0, rotulos);
  camada.toggleAttribute("data-stacked", empilha);
  if (aperto === undefined) delete camada.dataset["tight"];
  else camada.dataset["tight"] = aperto;
}

/** A altura para a reserva da tela e o recuo da rolagem. */
function reservar(camada: HTMLElement) {
  // Encolhida, ela não diz quanto ocupa aberta: a reserva fica a de aberta, e
  // a página não muda de altura no meio da rolagem.
  if (camada.dataset["compact"] === "true") return;
  const raiz = document.documentElement.style;
  const altura = Math.ceil(camada.getBoundingClientRect().height);
  if (camada.dataset["position"] === undefined && altura > ALTURA_DE_REPOUSO) {
    raiz.setProperty("--co-glass-height", `${altura}px`);
  } else {
    raiz.removeProperty("--co-glass-height");
  }
}

function medir(camada: HTMLElement) {
  arrumar(camada);
  reservar(camada);
}

// ------------------------------------------------------------ o tamanho --

/**
 * Observa o tamanho da camada e o de cada tinta. `observar` acrescenta as
 * tintas que chegaram depois (a ação de outra tela, a aba nova).
 *
 * A TINTA muda de tamanho quando a letra muda, e a resposta vem no próprio
 * aviso, antes da pintura: adiada um quadro, esse quadro sairia com o arranjo
 * antigo, um rótulo sobre o vizinho ou fora do vidro (ADR-030, adendo 2.6.0).
 * Arrumar muda a altura da camada, e mudar um observado mais raso dentro do
 * aviso faz o navegador acusar um laço: por isso ela deixa de ser observada até
 * o quadro seguinte, e a reserva, que mexe na página, fica para ele também.
 *
 * A CAMADA muda de tamanho pelo próprio arranjo, e a resposta espera o quadro
 * seguinte.
 */
function observarTamanho(camada: HTMLElement, amostrar: () => void): { observar: () => void; parar: () => void } {
  if (typeof ResizeObserver === "undefined") return { observar: () => undefined, parar: () => undefined };
  let quadro = 0;
  let volta = 0;
  const daCamada = new ResizeObserver(() => {
    cancelAnimationFrame(quadro);
    quadro = requestAnimationFrame(() => {
      medir(camada);
      amostrar();
    });
  });
  const daLetra = new ResizeObserver(() => {
    daCamada.unobserve(camada);
    arrumar(camada);
    amostrar();
    cancelAnimationFrame(volta);
    volta = requestAnimationFrame(() => {
      reservar(camada);
      daCamada.observe(camada);
    });
  });
  let observadas = new Set<Element>();
  const observar = () => {
    const agora = new Set(camada.querySelectorAll(".co-glass-ink"));
    for (const velha of observadas) if (!agora.has(velha)) daLetra.unobserve(velha);
    for (const nova of agora) if (!observadas.has(nova)) daLetra.observe(nova);
    observadas = agora;
  };
  daCamada.observe(camada);
  observar();
  return {
    observar,
    parar: () => {
      daCamada.disconnect();
      daLetra.disconnect();
      cancelAnimationFrame(quadro);
      cancelAnimationFrame(volta);
    },
  };
}

// --------------------------------------------------------------- a vigia --

export interface Avisos {
  /** A direção da rolagem mudou o estado da cápsula. */
  aoEncolher: (encolhida: boolean) => void;
  /** Há (ou deixou de haver) conteúdo rolado por baixo do topo. */
  aoSairDoTopo: (rolada: boolean) => void;
}

export interface Vigia {
  /** Amostra já, e de novo quando a tela assentar. */
  mudou: () => void;
  /** O que há DENTRO da camada mudou: mede e amostra antes da pintura. */
  trocou: () => void;
  parar: () => void;
}

export function vigiarVidro(camada: HTMLElement, avisos: Avisos): Vigia {
  let custo = 0;
  let ultima = Number.NEGATIVE_INFINITY;
  let agendada: ReturnType<typeof setTimeout> | undefined;
  let final: ReturnType<typeof setTimeout> | undefined;
  let rolagem: Rolagem = { y: document.scrollingElement?.scrollTop ?? 0, encolhida: false };
  let antes = { quem: document.scrollingElement as Element | null, em: 0, y: rolagem.y };

  const amostrar = () => {
    // Com a medida em curso a tinta já foi lida: trocá-la agora faria a guarda
    // comparar a de antes com o véu de depois. A amostra espera a vez.
    // E no meio do caminho da cápsula cada aba está de passagem: a tinta certa é
    // a da chegada.
    if (capsulaEmMovimento(camada) || EM_MEDIDA.some((classe) => camada.classList.contains(classe))) {
      amostrarDepois(DEPOIS_DE_PARAR);
      return;
    }
    const inicio = performance.now();
    adaptarTinta(camada);
    ultima = performance.now();
    custo = ultima - inicio;
  };
  const agendar = () => {
    if (agendada !== undefined) return;
    const falta = intervaloDaAmostra(custo) - (performance.now() - ultima);
    agendada = setTimeout(() => {
      agendada = undefined;
      amostrar();
    }, Math.max(0, falta));
  };
  const amostrarDepois = (espera: number) => {
    clearTimeout(final);
    final = setTimeout(amostrar, espera);
  };
  const mudou = () => {
    agendar();
    amostrarDepois(DEPOIS_DE_ASSENTAR);
  };

  const rolou = (evento: Event) => {
    const quem = quemRolou(evento.target, camada);
    if (quem === null) return;
    const y = quem.scrollTop;
    const agora = performance.now();
    const velocidade = Math.abs(y - antes.y) / Math.max(1, agora - antes.em);
    if (quem !== antes.quem) rolagem = { ...rolagem, y };
    antes = { quem, em: agora, y };
    if (velocidade < RAPIDO) agendar();
    amostrarDepois(DEPOIS_DE_PARAR);
    avisos.aoSairDoTopo(y > 2);
    const fim = quem.scrollHeight - quem.clientHeight;
    const puxada = aoEncurtar(rolagem, fim);
    if (puxada.encolhida !== rolagem.encolhida) avisos.aoEncolher(puxada.encolhida);
    rolagem = aoRolar(puxada, y, fim);
    // Sem direção nova não há aviso: a encolhida que um toque abriu fica aberta.
    if (rolagem !== puxada) avisos.aoEncolher(rolagem.encolhida);
  };

  // `scroll` não borbulha, mas a captura no documento vê a janela e qualquer
  // contêiner que role com a camada dentro.
  document.addEventListener("scroll", rolou, { capture: true, passive: true });
  // A janela que muda de largura troca o arranjo, e o evento vem antes da
  // pintura: arrumar aqui poupa o quadro com o arranjo da largura antiga.
  const redimensionou = () => {
    assentarCapsula(camada);
    arrumar(camada);
    mudou();
  };
  window.addEventListener("resize", redimensionou);
  const midias = typeof window.matchMedia === "function" ? MIDIAS.map((m) => window.matchMedia(m)) : [];
  for (const midia of midias) midia.addEventListener("change", mudou);
  // O conteúdo que chega sem rolagem (a resposta da API, a folha que fecha) e o
  // tema que troca também mudam o fundo. Os atributos da própria camada não contam.
  const conteudo = new MutationObserver(mudou);
  conteudo.observe(document.body, { childList: true, subtree: true });
  conteudo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const tamanho = observarTamanho(camada, amostrar);

  medir(camada);
  amostrar();
  amostrarDepois(DEPOIS_DE_ASSENTAR);

  return {
    mudou,
    trocou: () => {
      tamanho.observar();
      medir(camada);
      amostrar();
      amostrarDepois(DEPOIS_DE_ASSENTAR);
    },
    parar: () => {
      assentarCapsula(camada);
      clearTimeout(agendada);
      clearTimeout(final);
      document.removeEventListener("scroll", rolou, { capture: true });
      window.removeEventListener("resize", redimensionou);
      for (const midia of midias) midia.removeEventListener("change", mudou);
      conteudo.disconnect();
      tamanho.parar();
      document.documentElement.style.removeProperty("--co-glass-height");
    },
  };
}
