/**
 * @license Os ícones `coffee`, `apple`, `moon`, `trending-up`, `trending-down`,
 * `pencil`, `sun`, `book-open`, `clock-3`, `circle-user-round`, `target`,
 * `ruler`, `leaf`, `calculator`, `shield-check`, `key-round`, `arrow-left`,
 * `log-out`, `utensils-crossed`, `chart-line`, `palette`, `copy`, `mail`,
 * `server`, `sparkles`, `lock-keyhole`, `rotate-ccw`, `search-x`,
 * `arrow-right-left`, `dumbbell`, `layers`, `layout-grid`,
 * `sliders-horizontal` e `list-filter` são do Lucide 0.460
 * (https://lucide.dev), e os cheios (`fill-*`) foram desenhados para o Basalto
 * sobre a mesma grade, ISC: Copyright (c)
 * 2013-2022 Cole Bemis (Feather, MIT) e Copyright (c) 2022 os autores do
 * Lucide. "Permission to use, copy, modify, and/or distribute this software
 * for any purpose with or without fee is hereby granted, provided that the
 * above copyright notice and this permission notice appear in all copies."
 */
import type { SVGProps } from "react";

/**
 * O conjunto de ícones, e ele é fechado.
 *
 * Os de linha são de traço, na mesma grade de 24 e com a mesma espessura de
 * 1,5 — um pictograma cheio no meio de contornos salta como erro de impressão.
 * Os cheios (`fill-*`, ADR-027) são outro conjunto, desenhado para a camada de
 * vidro do celular (a cápsula e a ação ao lado dela), onde o traço de 1,5 some
 * sobre o fundo que passa por trás: lá, todos são cheios, e um cheio nunca
 * divide a fileira com um de linha. Emoji não entra: não escala, não recolore,
 * e muda de desenho por sistema operacional.
 */
export type IconName =
  | "chevron-down"
  | "chevron-left"
  | "chevron-right"
  | "plus"
  | "minus"
  | "check"
  | "close"
  | "search"
  | "refresh"
  | "info"
  | "alert"
  | "triangle-alert"
  | "bell"
  | "gear"
  | "user"
  | "book"
  | "calendar"
  | "chart"
  | "scale"
  | "utensils"
  | "offline"
  | "more"
  | "arrow-right"
  | "barcode"
  | "clock"
  | "download"
  | "star"
  | "trash"
  | "bookmark"
  | "coffee"
  | "apple"
  | "moon"
  | "trending-up"
  | "trending-down"
  | "pencil"
  // O trilho, os menus de Você e Privacidade, o voltar e o sair (ADR-027).
  | "sun"
  | "book-open"
  | "clock-3"
  | "circle-user-round"
  | "target"
  | "ruler"
  | "leaf"
  | "calculator"
  | "shield-check"
  | "key-round"
  | "arrow-left"
  | "log-out"
  | "utensils-crossed"
  | "chart-line"
  | "palette"
  | "copy"
  | "mail"
  | "server"
  | "sparkles"
  | "lock-keyhole"
  | "rotate-ccw"
  // A busca sem resultado, a troca, o reforço, os espaços e a grade (ADR-027,
  // adendo).
  | "search-x"
  | "arrow-right-left"
  | "dumbbell"
  | "layers"
  | "layout-grid"
  | "sliders-horizontal"
  | "list-filter"
  // Os cheios da camada de vidro (ADR-027).
  | "fill-hoje"
  | "fill-livro"
  | "fill-rotina"
  | "fill-voce"
  | "fill-sparkles"
  | "fill-plus"
  | "fill-check"
  | "fill-undo"
  | "fill-escala"
  | "fill-download";

/**
 * Uma parte de um ícone cheio: o caminho, e se ele é preenchido (sem traço) ou
 * traçado mais grosso que o 1,5 do conjunto de linha. Tudo vai em atributo de
 * apresentação do SVG, nunca em `style` (ADR-024).
 */
interface Parte {
  d: string;
  /** Preenche com a cor do texto. Sem `traco`, sai sem traço. */
  cheio?: boolean;
  /** A espessura do traço desta parte. */
  traco?: number;
  /** A regra de preenchimento par-ímpar, para o furo do relógio. */
  furo?: boolean;
}

const CAMINHOS: Record<IconName, string | readonly Parte[]> = {
  "chevron-down": "M6 9l6 6 6-6",
  "chevron-left": "M15 5l-7 7 7 7",
  "chevron-right": "M9 5l7 7-7 7",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  check: "M5 12l5 5L19 7",
  close: "M6 6l12 12M18 6L6 18",
  search: "M17.5 11a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0M16 16l4 4",
  refresh: "M4 11a7 7 0 0 1 12-4.5L19 9M19 4v5h-5M20 13a7 7 0 0 1-12 4.5L5 15M5 20v-5h5",
  // A informação é o "i" (o ponto em cima, a haste embaixo), e o alerta é o
  // "!" (a haste em cima, o ponto embaixo), como o `info` e o `circle-alert` do
  // Lucide, desenhados aqui na grade e no círculo deste conjunto. Até o lote 1
  // da 2.0 o `info` desenhava o "!", e o erro do campo usava o `info`: o erro
  // tem o alerta, e a nota tem a informação.
  info: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 16v-4.5M12 8h.01",
  alert: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 8v4.5M12 16h.01",
  // A atenção, e não a falha: o triângulo do Lucide 0.460. A forma separa os
  // dois tons do `Notice` para quem não vê a cor (ADR-031).
  "triangle-alert": "M21.73 18l-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3M12 9v4M12 17h.01",
  bell: "M6 10a6 6 0 0 1 12 0c0 4 1.5 5 1.5 5h-15S6 14 6 10M10.5 19a1.8 1.8 0 0 0 3 0",
  gear:
    "M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1",
  user: "M15.2 9a3.2 3.2 0 1 1-6.4 0 3.2 3.2 0 0 1 6.4 0M5.5 19.5a6.8 6.8 0 0 1 13 0",
  book: "M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM9 9h6M9 13h6",
  calendar: "M7 4h10a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2M5 9.5h14M9 2.5v4M15 2.5v4",
  chart: "M4 16l4.5-5 3.5 3.5L19 7M15 7h4v4",
  scale: "M6 20h12l-1.4-11H7.4zM9.5 9a2.5 2.5 0 1 1 5 0",
  utensils: "M6 3v8a3 3 0 0 0 6 0V3M9 11v10M18 3c-1.5 2-2 4-2 6s.5 3 2 3v9",
  offline: "M4 8.5a12 12 0 0 1 16 0M7.5 12a7.5 7.5 0 0 1 9 0M12 16h.01",
  more: "M6 12h.01M12 12h.01M18 12h.01",
  "arrow-right": "M4.5 12h13.5M12.5 6l6 6-6 6",
  barcode: "M4 6v12M7.5 6v12M11 6v8.5M14.5 6v12M17.5 6v8.5M20 6v12",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7.2V12l3.2 2",
  download: "M12 4v11M8 11.5l4 4 4-4M5 19.5h14",
  star: "M12 3.6l2.6 5.4 5.9.8-4.3 4.3 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.8l5.9-.8z",
  trash: "M5 7h14M10 7V4.6h4V7M7 7l1 13h8l1-13M11 11v6M13 11v6",
  bookmark: "M6.5 4h11v16.5L12 16.4l-5.5 4.1z",
  // Os seis da rotina (slipalison/basalto#203) são os do Lucide 0.460, sem
  // redesenho: o café, o lanche (a maçã) e a hora de dormir (a lua) são o tipo
  // da refeição; as duas setas e o `minus` são o efeito do intervalo; o lápis é
  // o "Editar". O traço de 1,5 é o deste conjunto, e não o 2 do Lucide.
  coffee:
    "M10 2v2M14 2v2M6 2v2M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1",
  apple:
    "M12 20.94c1.5 0 2.75 1.06 4 1.06 3 0 6-8 6-12.22A4.91 4.91 0 0 0 17 5c-2.22 0-4 1.44-5 2-1-.56-2.78-2-5-2a4.9 4.9 0 0 0-5 4.78C2 14 5 22 8 22c1.25 0 2.5-1.06 4-1.06zM10 2c1 .5 2 2 2 5",
  moon: "M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z",
  "trending-up": "M22 7l-8.5 8.5-5-5L2 17M16 7h6v6",
  "trending-down": "M22 17l-8.5-8.5-5 5L2 7M16 17h6v-6",
  pencil:
    "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497zM15 5l4 4",
  // O trilho e os menus (ADR-027): os do Lucide 0.460, sem redesenho, no
  // traço de 1,5 do conjunto. Os círculos, retângulos e linhas do original
  // viraram trechos do mesmo caminho, com o mesmo desenho.
  "sun":
    "M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41",
  "book-open":
    "M12 7v14M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z",
  "clock-3":
    "M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0M12 6L12 12L16.5 12",
  "circle-user-round":
    "M18 20a6 6 0 0 0-12 0M8 10a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0",
  "target":
    "M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0M6 12a6 6 0 1 0 12 0a6 6 0 1 0 -12 0M10 12a2 2 0 1 0 4 0a2 2 0 1 0 -4 0",
  "ruler":
    "M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0ZM14.5 12.5l2-2M11.5 9.5l2-2M8.5 6.5l2-2M17.5 15.5l2-2",
  "leaf":
    "M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10ZM2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12",
  "calculator":
    "M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-16a2 2 0 0 1 2 -2zM8 6L16 6M16 14L16 18M16 10h.01M12 10h.01M8 10h.01M12 14h.01M8 14h.01M12 18h.01M8 18h.01",
  "shield-check":
    "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1zM9 12l2 2 4-4",
  "key-round":
    "M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4zM16 7.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0",
  "arrow-left":
    "M12 19l-7-7 7-7M19 12H5",
  "utensils-crossed":
    "M16 2l-2.3 2.3a3 3 0 0 0 0 4.2l1.8 1.8a3 3 0 0 0 4.2 0L22 8M15 15 3.3 3.3a4.2 4.2 0 0 0 0 6l7.3 7.3c.7.7 2 .7 2.8 0L15 15Zm0 0 7 7M2.1 21.8l6.4-6.3M19 5l-7 7",
  "chart-line":
    "M3 3v16a2 2 0 0 0 2 2h16M19 9l-5 5-4-4-3 3",
  "palette":
    "M13 6.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M17 10.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M8 7.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M6 12.5a.5 .5 0 1 0 1 0a.5 .5 0 1 0 -1 0M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z",
  "copy":
    "M10 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-10a2 2 0 0 1 2 -2zM4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2",
  "mail":
    "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-16a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2zM22 7l-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7",
  "server":
    "M4 2h16a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-16a2 2 0 0 1 -2 -2v-4a2 2 0 0 1 2 -2zM4 14h16a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-16a2 2 0 0 1 -2 -2v-4a2 2 0 0 1 2 -2zM6 6L6.01 6M6 18L6.01 18",
  "sparkles":
    "M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0zM20 3v4M22 5h-4M4 17v2M5 18H3",
  "lock-keyhole":
    "M11 16a1 1 0 1 0 2 0a1 1 0 1 0 -2 0M5 10h14a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-8a2 2 0 0 1 2 -2zM7 10V7a5 5 0 0 1 10 0v3",
  "rotate-ccw":
    "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5",
  "log-out": "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17L21 12L16 7M21 12L9 12",
  // Os do adendo do ADR-027, do Lucide 0.460, do mesmo jeito: um caminho, cada
  // trecho com o seu moveto absoluto.
  "search-x":
    "M13.5 8.5l-5 5M8.5 8.5l5 5M3 11a8 8 0 1 0 16 0a8 8 0 1 0 -16 0M21 21l-4.3-4.3",
  "arrow-right-left": "M16 3l4 4-4 4M20 7H4M8 21l-4-4 4-4M4 17h16",
  "dumbbell":
    "M14.4 14.4L9.6 9.6M18.657 21.485a2 2 0 1 1-2.829-2.828l-1.767 1.768a2 2 0 1 1-2.829-2.829l6.364-6.364a2 2 0 1 1 2.829 2.829l-1.768 1.767a2 2 0 1 1 2.828 2.829zM21.5 21.5l-1.4-1.4M3.9 3.9L2.5 2.5M6.404 12.768a2 2 0 1 1-2.829-2.829l1.768-1.767a2 2 0 1 1-2.828-2.829l2.828-2.828a2 2 0 1 1 2.829 2.828l1.767-1.768a2 2 0 1 1 2.829 2.829z",
  "layers":
    "M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83ZM22 17.65l-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65M22 12.65l-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65",
  "sliders-horizontal": "M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4",
  "list-filter": "M3 6h18M7 12h10M10 18h4",
  "layout-grid":
    "M4 3h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM15 3h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM15 14h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1zM4 14h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1z",
  // Os cheios da camada de vidro, de `prototipo/tools/icons/fill-*.svg`.
  "fill-hoje": [
    { d: "M7 12a5 5 0 1 0 10 0a5 5 0 1 0 -10 0", cheio: true },
    {
      d: "M12 1.8v2.6M12 19.6v2.6M4.8 4.8l1.85 1.85M17.35 17.35l1.85 1.85M1.8 12h2.6M19.6 12h2.6M4.8 19.2l1.85-1.85M17.35 6.65l1.85-1.85",
      traco: 2.4,
    },
  ],
  "fill-livro": [
    {
      d: "M2 5.6C2 4.7 2.7 4 3.6 4H8.6a3.4 3.4 0 0 1 3.4 3.4v13.1a2.6 2.6 0 0 0-2.6-2.6H3.6c-.9 0-1.6-.7-1.6-1.6z",
      cheio: true,
    },
    {
      d: "M22 5.6C22 4.7 21.3 4 20.4 4h-5a3.4 3.4 0 0 0-3.4 3.4v13.1a2.6 2.6 0 0 1 2.6-2.6h5.8c.9 0 1.6-.7 1.6-1.6z",
      cheio: true,
    },
  ],
  "fill-rotina": [
    {
      d: "M12 1.8a10.2 10.2 0 1 1 0 20.4a10.2 10.2 0 1 1 0-20.4zM10.8 6.2v6.5l4.5 2.6 1.1-1.9-3.4-2V6.2z",
      cheio: true,
      furo: true,
    },
  ],
  "fill-voce": [
    { d: "M7.4 7.4a4.6 4.6 0 1 0 9.2 0a4.6 4.6 0 1 0 -9.2 0", cheio: true },
    { d: "M3.4 20.4c0-4.2 3.9-7.2 8.6-7.2s8.6 3 8.6 7.2c0 .6-.5 1.1-1.1 1.1H4.5c-.6 0-1.1-.5-1.1-1.1z", cheio: true },
  ],
  "fill-sparkles": [
    {
      d: "M10.6 2.6c.2-.6 1-.6 1.2 0l1.6 4.6c.3.9 1 1.6 1.9 1.9l4.6 1.6c.6.2.6 1 0 1.2l-4.6 1.6c-.9.3-1.6 1-1.9 1.9l-1.6 4.6c-.2.6-1 .6-1.2 0l-1.6-4.6c-.3-.9-1-1.6-1.9-1.9l-4.6-1.6c-.6-.2-.6-1 0-1.2l4.6-1.6c.9-.3 1.6-1 1.9-1.9z",
      cheio: true,
    },
    {
      d: "M19.2 15.4c.1-.3.5-.3.6 0l.6 1.6c.1.3.4.6.7.7l1.6.6c.3.1.3.5 0 .6l-1.6.6c-.3.1-.6.4-.7.7l-.6 1.6c-.1.3-.5.3-.6 0l-.6-1.6c-.1-.3-.4-.6-.7-.7l-1.6-.6c-.3-.1-.3-.5 0-.6l1.6-.6c.3-.1.6-.4.7-.7z",
      cheio: true,
    },
  ],
  "fill-plus": [{ d: "M12 3.2v17.6M3.2 12h17.6", traco: 3.2 }],
  "fill-check": [{ d: "M4 12.6l5.2 5.2L20 7", traco: 3.2 }],
  "fill-undo": [{ d: "M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11", traco: 3 }],
  "fill-escala": [
    { d: "M12 3v18M7 21h10M3 7h18", traco: 2.6 },
    { d: "M6 7l-3.2 7.4a3.6 3.6 0 0 0 6.4 0zM18 7l-3.2 7.4a3.6 3.6 0 0 0 6.4 0z", cheio: true, traco: 1.6 },
  ],
  // O `download` cheio, para a ação no vidro (ADR-027, adendo): desenhado aqui,
  // como os outros cheios, no traço de 3 do `fill-undo`.
  "fill-download": [{ d: "M12 3.2v11.3M7 10l5 5 5-5M4 20.5h16", traco: 3 }],
};

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, "name"> {
  name: IconName;
  /** Lado do quadrado, em pixels. A grade é de 24, então 16/18/20/24 caem certo. */
  size?: number;
  /**
   * Texto para quem não vê o desenho.
   *
   * Sem isto o ícone sai `aria-hidden`, que é o certo para o caso comum: o
   * ícone acompanha um rótulo e repeti-lo só faz o leitor de tela falar duas
   * vezes. Preencha quando o ícone for a ÚNICA coisa dentro do controle.
   */
  title?: string;
}

/** O desenho de um ícone: um caminho de traço, ou as partes de um cheio. */
function desenho(forma: string | readonly Parte[]) {
  if (typeof forma === "string") return <path d={forma} />;
  return forma.map((parte) => (
    <path
      key={parte.d}
      d={parte.d}
      fill={parte.cheio ? "currentColor" : undefined}
      stroke={parte.cheio && parte.traco === undefined ? "none" : undefined}
      strokeWidth={parte.traco}
      fillRule={parte.furo ? "evenodd" : undefined}
    />
  ));
}

export function Icon({ name, size = 20, title, className, ...resto }: IconProps) {
  const classe = className ? `co-icon ${className}` : "co-icon";
  const decorativo = title === undefined;
  return (
    <svg
      className={classe}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={decorativo ? undefined : "img"}
      aria-hidden={decorativo ? true : undefined}
      aria-label={title}
      {...resto}
    >
      {desenho(CAMINHOS[name])}
    </svg>
  );
}

/** Os nomes disponíveis, para montar uma página de referência sem repetir a lista. */
export const iconNames = Object.keys(CAMINHOS) as IconName[];
