import { useLayoutEffect, useRef, type ReactNode } from "react";
import { hourStyle } from "../theme/hour";
import { milissegundos, movimentoReduzido, podeAnimar, tokenDeMovimento } from "./movimento";

/**
 * Um arco do relógio do dia: uma refeição, do horário dela ao da seguinte,
 * pronto. O relógio não calcula nada: a fatia, o horário e o texto chegam de
 * quem usa (no Basalto, do servidor).
 */
export interface DayDialArc {
  /** A chave estável (o id da refeição): o `highlighted` e o movimento seguem por ela. */
  key: string;
  /** O horário da refeição, `"HH:MM"`: o começo do arco e a cor dele. */
  start: string;
  /** O horário da seguinte (ou a hora de dormir, para a última), `"HH:MM"`. Antes do começo é o dia seguinte. */
  end: string;
  /** A fatia do dia em pontos-base (0 a 10.000; 2.030 é 20,3 %): a espessura do arco. */
  shareBp: number;
  /** O arco em palavras, de quem usa: "Café da manhã, 07:00, 20,3 % do dia, 395 kcal". Entra no nome da figura. */
  label: string;
  /**
   * A refeição já feita: o arco ganha um disco na tinta com o visto, que é forma
   * e não só cor, e o nome dele termina em ", feita" (o `label` não a repete).
   */
  done?: boolean | undefined;
}

export interface DayDialProps {
  /** O nome da figura: "Meta do dia de 1.950 kcal repartida em 5 refeições". Os `label` dos arcos vêm depois dele. */
  label: string;
  /** Os arcos, na ordem do dia. */
  arcs: readonly DayDialArc[];
  /** A noite, tracejada: da hora de dormir à primeira refeição. */
  night?: { start: string; end: string } | undefined;
  /**
   * O texto do centro, em até três linhas, de quem usa: `["Meta do dia",
   * "1.950 kcal", "em 5 refeições"]`, ou, sem meta, `["5 refeições"]`. Com três
   * linhas, a do meio é o número grande; com uma ou duas, a primeira.
   *
   * Uma linha pode levar o número que rola (`<Roll value={1950} unit="kcal" />`,
   * adendo do ADR-028). O centro sai `aria-hidden`: o número que o leitor de
   * tela ouve é o do `label`.
   */
  center: readonly ReactNode[];
  /** A `key` em destaque, para ligar o arco ao item da lista sob o ponteiro ou o foco. */
  highlighted?: string | null | undefined;
  className?: string | undefined;
}

// ------------------------------------------------------------ a geometria --

/** O raio do anel, no viewBox de −50 a 50. */
const RAIO = 38;
/** O vão no fim de cada arco, em graus: o fundo aparece entre um arco e o seguinte. */
const VAO = 1.6;
const DIA = 24 * 60;

const minutos = (hora: string): number => {
  const casado = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hora.trim());
  if (!casado) throw new RangeError(`hora fora do formato HH:MM: "${hora}"`);
  return Number(casado[1]) * 60 + Number(casado[2]);
};

const arredondar = (n: number) => Math.round(n * 100) / 100;

/** O ângulo de um minuto do dia, em graus: 0 h no topo, no sentido do relógio. */
export const anguloDoMinuto = (minuto: number) => (minuto / DIA) * 360;

/** O começo e o tamanho de um intervalo em graus; o fim antes do começo é o dia seguinte. */
export function dayDialSpan(start: string, end: string): { from: number; length: number } {
  const a = minutos(start);
  let b = minutos(end);
  if (b <= a) b += DIA;
  return { from: anguloDoMinuto(a), length: anguloDoMinuto(b - a) };
}

/** A espessura do arco pela fatia: 3 de base, mais 30 por fatia inteira, com teto em 45 %. */
export function dayDialWidth(shareBp: number): number {
  const fatia = Number.isFinite(shareBp) ? Math.min(Math.max(shareBp, 0), 4500) / 10000 : 0;
  return arredondar(3 + fatia * 30);
}

/** O arco de raio `r` que começa no topo e anda `graus` no sentido do relógio. */
function arcoDoTopo(r: number, graus: number): string {
  const g = Math.min(Math.max(graus, 0.1), 359.9);
  const rad = (g * Math.PI) / 180;
  return `M0 ${-r}A${r} ${r} 0 ${g > 180 ? 1 : 0} 1 ${arredondar(r * Math.sin(rad))} ${arredondar(-r * Math.cos(rad))}`;
}

/**
 * O raio do hexágono do começo de um arco: 4,2, menos no arco curto, em que ele
 * não passa de um terço do arco (com piso de 1,6). Sem isto, um arco de 30 min
 * (7,5°) sumia debaixo do hexágono (12,7°), e a refeição não aparecia no relógio
 * (a revisão de UX do PR).
 */
export function dayDialMarkRadius(lengthDeg: number): number {
  const terco = RAIO * ((Math.max(lengthDeg, 0) / 3) * Math.PI) / 180;
  return arredondar(Math.min(4.2, Math.max(1.6, terco)));
}

function marca(raio: number): string {
  return Array.from({ length: 6 }, (_, k) => {
    const a = (Math.PI / 3) * k - Math.PI / 2;
    return `${arredondar(raio * Math.cos(a))},${arredondar(-RAIO + raio * Math.sin(a))}`;
  }).join(" ");
}

/** O raio do disco de "feita" num arco com lugar para ele. */
const RAIO_DO_VISTO = 4;

/**
 * Onde vai o disco de "feita": o ângulo a partir do começo do arco, a distância
 * do centro e o raio. No arco comprido, fica sobre ele, no meio do trecho entre
 * o hexágono e o vão. No curto, em que esconderia o arco inteiro, vai para FORA
 * do anel (dentro é o lugar do texto do centro), e encolhe com o arco para não
 * encostar no disco do vizinho.
 */
export function dayDialDonePosition(
  lengthDeg: number,
  width: number,
): { angle: number; distance: number; radius: number } {
  const hexagono = (dayDialMarkRadius(lengthDeg) / RAIO) * (180 / Math.PI);
  const livre = Math.max(lengthDeg - VAO - hexagono, 0);
  const angle = arredondar(hexagono + livre / 2);
  // Um pouco de arco sobra de cada lado do disco.
  const disco = ((2 * RAIO_DO_VISTO) / RAIO) * (180 / Math.PI);
  if (livre >= disco * 1.25) return { angle, distance: RAIO, radius: RAIO_DO_VISTO };
  const vizinho = (45 * lengthDeg * Math.PI) / 180;
  const radius = arredondar(Math.min(RAIO_DO_VISTO, Math.max(2.3, vizinho / 2 - 0.6)));
  // Encostado no arco por fora, sem passar da borda do desenho, onde ficam as horas.
  return { angle, distance: arredondar(Math.min(RAIO + width / 2 + radius + 0.6, 49.5 - radius)), radius };
}

/** O disco e o visto, em pé: o giro do arco e o do lugar se desfazem no fim. */
function VistoDeFeita({ chave, from, length, width }: Readonly<Forma & { chave: string }>) {
  const { angle, distance, radius } = dayDialDonePosition(length, width);
  return (
    <g className="co-daydial__done" data-key={chave} transform={`rotate(${arredondar(from)})`}>
      <g transform={`rotate(${angle}) translate(0 ${-distance}) rotate(${arredondar(-(from + angle))}) scale(${radius / RAIO_DO_VISTO})`}>
        <circle r={RAIO_DO_VISTO} />
        <path d="M-1.8 0.1L-0.5 1.4L1.9 -1.2" />
      </g>
    </g>
  );
}

const MARCAS_DE_HORA = [0, 6, 12, 18] as const;

/** O nome da figura: o rótulo, e os arcos na ordem, com ", feita" no que já foi. É ele que o E2E do app lê. */
export function dayDialName(label: string, arcs: readonly Pick<DayDialArc, "label" | "done">[]): string {
  const nomes = arcs.map((arco) => (arco.done ? `${arco.label}, feita` : arco.label));
  return arcs.length === 0 ? label : `${label}: ${nomes.join("; ")}`;
}

interface Forma {
  from: number;
  length: number;
  width: number;
}

const mesmaForma = (a: Forma, b: Forma) => a.from === b.from && a.length === b.length && a.width === b.width;

/** O giro mais curto de `de` a `para`, em graus (−180 a 180): atravessa a meia-noite. */
function giroCurto(de: number, para: number): number {
  let giro = de - para;
  if (giro > 180) giro -= 360;
  if (giro < -180) giro += 360;
  return giro;
}

/**
 * O movimento de um arco: nada se a forma não mudou; o esmaecer com menos
 * movimento; o giro até o lugar na primeira vez (um depois do outro) e no arco
 * novo; o deslizar do ângulo velho ao novo quando ele mudou.
 */
function animarArco(
  grupo: SVGGElement,
  nova: Forma,
  velha: Forma | undefined,
  { primeiraVez, indice, reduzido }: { primeiraVez: boolean; indice: number; reduzido: boolean },
): void {
  if (velha && mesmaForma(velha, nova)) return;
  if (reduzido) {
    grupo.animate([{ opacity: velha ? 0.5 : 0 }, { opacity: 1 }], {
      duration: milissegundos(grupo, "--co-duration-reduced"),
      easing: tokenDeMovimento(grupo, "--co-ease-settle"),
    });
    return;
  }
  if (!velha) {
    grupo.animate(
      [
        { transform: `rotate(${arredondar(nova.from - 24)}deg)`, opacity: 0 },
        { transform: `rotate(${arredondar(nova.from)}deg)`, opacity: 1 },
      ],
      {
        duration: milissegundos(grupo, "--co-duration-slow"),
        easing: tokenDeMovimento(grupo, "--co-ease-settle"),
        delay: primeiraVez ? indice * 60 : 0,
        fill: "backwards",
      },
    );
    return;
  }
  // Mudou: desliza do ângulo velho ao novo pelo caminho curto, e a forma nova
  // (o tamanho, a espessura) entra num esmaecer.
  const mudouForma = velha.length !== nova.length || velha.width !== nova.width;
  grupo.animate(
    [
      { transform: `rotate(${arredondar(nova.from + giroCurto(velha.from, nova.from))}deg)`, opacity: mudouForma ? 0.6 : 1 },
      { transform: `rotate(${arredondar(nova.from)}deg)`, opacity: 1 },
    ],
    { duration: milissegundos(grupo, "--co-duration-base"), easing: tokenDeMovimento(grupo, "--co-ease-move") },
  );
}

/** O papel de cada linha do centro: com três, a do meio é o número; com uma ou duas, a primeira. */
function papelDaLinha(indice: number, total: number): "eyebrow" | "main" | "caption" {
  const principal = total === 3 ? 1 : 0;
  if (indice === principal) return "main";
  return indice < principal ? "eyebrow" : "caption";
}

/**
 * O relógio do dia: um anel de 24 h (0 h no topo, marcas de 6 em 6 h) com um
 * arco por refeição, do horário dela ao da seguinte, na cor da hora dela e
 * com a espessura da fatia; a noite tracejada, da hora de dormir à primeira
 * refeição (ADR-026).
 *
 * A cor nunca é o único sinal (WCAG 1.4.1): cada arco começa num hexágono e
 * termina num vão, e o hexágono é o separador entre um arco e o seguinte. O
 * arco e o hexágono são `--co-hora-mark` (3:1 sobre os fundos a todo minuto,
 * WCAG 1.4.11). O destaque é forma: o arco ganha um contorno na tinta. A
 * refeição feita (`done`) também: um disco com o visto, e ", feita" no nome.
 *
 * A figura é `role="img"` e o desenho dentro dela é `aria-hidden`: o nome é o
 * `label` seguido dos `label` dos arcos, na ordem.
 *
 * Não há trilho atrás dos arcos: o arco fino (menos de 30 % do dia) ficava
 * dentro dele e media 2,86:1 contra o trilho no claro (a revisão de UX do PR);
 * sem ele, o arco e a noite só encostam nos fundos medidos.
 *
 * O tamanho é fluido: a largura do contêiner, até 360 px (240 px numa aba do
 * celular a 320 px), e nunca mais largo que o contêiner. Abaixo de 280 px de
 * largura, ou com o texto ampliado, as linhas do centro descem para baixo do
 * anel e as horas vão para dentro dele (ADR-029). Ao abrir, os
 * arcos se desenham uma vez, girando até o lugar; quando `arcs` muda, cada um
 * desliza para o ângulo novo (`element.animate()`, só `transform` e
 * `opacity`). Com `prefers-reduced-motion`, esmaecem em 120 ms.
 */
export function DayDial({ label, arcs, night, center, highlighted, className }: DayDialProps) {
  const desenho = useRef<SVGSVGElement>(null);
  const antes = useRef<Map<string, Forma> | null>(null);

  const formas = arcs.map((arco) => ({ arco, ...dayDialSpan(arco.start, arco.end), width: dayDialWidth(arco.shareBp) }));
  const noite = night ? dayDialSpan(night.start, night.end) : undefined;
  const linhas = center.slice(0, 3);

  useLayoutEffect(() => {
    const svg = desenho.current;
    if (!svg) return;
    const agora = new Map<string, Forma>(formas.map((f) => [f.arco.key, { from: f.from, length: f.length, width: f.width }]));
    const anterior = antes.current;
    antes.current = agora;
    const reduzido = movimentoReduzido();
    // O disco de "feita" anda junto do arco dele.
    const ordem = [...agora.keys()];
    svg.querySelectorAll<SVGGElement>(".co-daydial__arc, .co-daydial__done").forEach((grupo) => {
      const indice = ordem.indexOf(grupo.dataset["key"] ?? "");
      const nova = agora.get(grupo.dataset["key"] ?? "");
      if (!nova || !podeAnimar(grupo)) return;
      const velha = anterior?.get(grupo.dataset["key"] ?? "");
      animarArco(grupo, nova, velha, { primeiraVez: !anterior, indice, reduzido });
    });
  });

  const classe = className ? `co-daydial ${className}` : "co-daydial";
  const nome = dayDialName(label, arcs).trim();
  // O papel e o nome andam juntos: sem nome, nenhum dos dois.
  const imagem = nome ? ({ role: "img", "aria-label": nome } as const) : {};
  return (
    // A figura é `role="img"` (o cartão #203): o desenho é um SVG com o texto
    // do centro, e um <img> não guarda nem um nem outro; o nome é o
    // `aria-label`, que o E2E do app lê. Sem nome, não há imagem a anunciar,
    // como na `Series`: uma imagem sem nome é falha de acessibilidade.
    <figure
      className={classe}
      {...imagem}
      data-highlighted={highlighted ? "true" : undefined}
    >
      <div className="co-daydial__dial">
        <svg ref={desenho} className="co-daydial__art" viewBox="-50 -50 100 100" aria-hidden="true" focusable="false">
          {MARCAS_DE_HORA.map((hora) => (
            <line
              key={hora}
              className="co-daydial__tick"
              x1="0"
              y1={-(RAIO - 13)}
              x2="0"
              y2={-(RAIO - 10)}
              transform={hora === 0 ? undefined : `rotate(${hora * 15})`}
            />
          ))}
          {noite && noite.length > 0 ? (
            <path className="co-daydial__night" d={arcoDoTopo(RAIO, noite.length)} transform={`rotate(${arredondar(noite.from)})`} />
          ) : null}
          {formas.map(({ arco, from, length, width }) => {
            const destaque = highlighted === arco.key;
            const traco = arcoDoTopo(RAIO, Math.max(length - VAO, 0.5));
            return (
              <g
                key={arco.key}
                data-key={arco.key}
                className="co-daydial__arc"
                data-highlighted={destaque ? "true" : undefined}
                transform={`rotate(${arredondar(from)})`}
                style={hourStyle(arco.start)}
              >
                {destaque ? <path className="co-daydial__halo" d={traco} strokeWidth={width + 3} /> : null}
                <path className="co-daydial__stroke" d={traco} strokeWidth={width} />
                <polygon className="co-daydial__mark" points={marca(dayDialMarkRadius(length))} />
              </g>
            );
          })}
          {/* Depois de todos os arcos: o seguinte, desenhado por cima, cobriria o disco do arco curto. */}
          {formas
            .filter(({ arco }) => arco.done)
            .map(({ arco, from, length, width }) => (
              <VistoDeFeita key={arco.key} chave={arco.key} from={from} length={length} width={width} />
            ))}
        </svg>
        {MARCAS_DE_HORA.map((hora) => (
          <span key={hora} className="co-daydial__hour" data-hour={hora} aria-hidden="true">
            {hora} h
          </span>
        ))}
      </div>
      {linhas.length > 0 ? (
        <span className="co-daydial__center" aria-hidden="true">
          {linhas.map((linha, i) => {
            // O papel é único entre as até três linhas, e serve de chave estável.
            const papel = papelDaLinha(i, linhas.length);
            return (
              <span key={papel} className="co-daydial__line" data-role={papel}>
                {linha}
              </span>
            );
          })}
        </span>
      ) : null}
    </figure>
  );
}
