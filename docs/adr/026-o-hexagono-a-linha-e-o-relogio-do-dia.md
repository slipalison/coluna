# ADR-026 — O hexágono da hora, a linha do dia e o relógio do dia

**Data:** 2026-12-15
**Status:** aceito
**Cartão:** [slipalison/basalto#203](https://github.com/slipalison/basalto/issues/203) (F2 Minha rotina)

## Contexto

A Rotina do Basalto precisa de três peças que a Coluna não tinha: o hexágono da hora (`HourChip`), a linha do dia
vertical que liga as refeições (`DayLine`) e o relógio do dia (`DayDial`), e de seis ícones. Peça de UI que falta nasce
aqui, nunca no app (`.claude/rules/ux.md` §2). Este cartão é o dono da especificação do `HourChip` e do `DayDial`: a F4
(o Hoje) os reaproveita e só acrescenta props opcionais. No protótipo, o relógio da Rotina é o `B.DayClock` e o do Hoje
é o `B.DayDial`; na Coluna os dois são uma peça só.

Nenhuma peça calcula: a fatia, as kcal, o horário e os textos chegam prontos de quem usa (no Basalto, do servidor).

## Decisão

### 1. Um token novo para o desenho da hora: `--co-hora-mark`

O preenchimento da hora (`--co-hora`, L 0,76 no claro) mede 1,56 a 2,15:1 sobre os fundos do claro: um hexágono ou um
arco nele não passa nos 3:1 do WCAG 1.4.11. A tinta (`--co-hora-ink`, L 0,46) passa, mas é escura demais para um
desenho grande e some o ícone de dentro. O token novo `hora-mark-l` é a luminosidade do desenho que precisa se ver:

| tema | L | pior contra bg/surface/surface-2 | pior do ícone `on-hora` sobre ele |
|---|---|---|---|
| claro | 0,56 | 3,23:1 | 3,31:1 |
| escuro | 0,72 (a do preenchimento) | 6,24:1 | 6,27:1 |

medidos a cada 15 minutos e a todo minuto, nos dois jeitos de voltar ao sRGB (`src/tokens/contraste.test.ts`). O
composto `--co-hora-mark` é declarado em cada elemento, como os outros da hora (ADR-022). O hexágono, o arco do relógio,
o hexágono que separa os arcos e o fio da linha do dia são `--co-hora-mark`; o horário é `--co-hora-ink` (4,5:1).

### 2. `HourChip`: o horário é o nome

- `<time datetime="HH:MM">` em Sofia Sans Extra Condensed com `tabular-nums`, na tinta da hora, ao lado de um hexágono
  de topo pontudo (a coluna de basalto em pé, 28 × 32 no `sm` e 36 × 41 no `md`), com o ícone do tipo dentro, na tinta
  escura fixa (`--co-on-hora`). O hexágono é `aria-hidden`; o tipo é texto de quem usa.
- Dois tamanhos: `sm` (a linha do dia) e `md` (o cartão de uma refeição, no Hoje).
- Não é botão. A cor vem de `hourStyle` pela prop `style` (CSSOM, ADR-024), e uma hora que não existe é `RangeError`.
- A cor desliza quando o horário muda: transição da cor computada (`fill`, `color`) em `--co-duration-base` com
  `--co-ease-move`; com `prefers-reduced-motion`, a duração é `--co-duration-reduced` (120 ms), mais específica que o
  corte geral. Cor não é deslocamento: a regra "só `transform` e `opacity` animados" é sobre o `@keyframes` e o que move.

### 3. `DayLine`: a lista em pé

- `<ol aria-label>`, um `<li>` por item: o hexágono no trilho, o horário no começo do cartão e o conteúdo de quem usa ao
  lado. O `HourChip` se desfaz na grade (`display: contents`) e as duas partes dele caem cada uma na sua coluna, como no
  protótipo (o horário dentro do cartão, o hexágono no trilho). O cartão é um desenho atrás (`aria-hidden`), com a
  fissura que acende no limite de controle sob o ponteiro e com o foco dentro.
- O fio vai do pé de um hexágono ao topo do seguinte, num gradiente da cor de um à do outro (a do seguinte por duas
  propriedades no `<li>`, `--co-dayline-next-h` e `-c`, pelo CSSOM). O último item (a hora de dormir, com `moon`) não
  tem fio.
- A faixa do intervalo: o tempo, "até onde" e o efeito, com o sinal em texto e ícone (`trending-up`, `trending-down`,
  `minus`), nunca só em cor. O "mais comida aqui" usa o lavado e a tinta da hora (4,5:1, já medidos).
- `density`: `auto` (o padrão) fica compacta a partir de 7 itens (o contrato do protótipo, "Rotina com 7 ou mais
  refeições: linha compacta"). A compacta encurta o respiro e as letras, e não tira nenhum texto — o protótipo tirava
  o "até {próxima}" na compacta; aqui não, porque o cartão pede "sem tirar nenhum texto".
- Reordenar anima por `flip`: depois de cada render, a posição de cada item é medida contra a lista, e, se a ORDEM das
  chaves mudou, cada item que andou recebe `element.animate()` de `translateY(Δ)` a `none` (só `transform`), no tempo
  e na curva dos tokens lidos do elemento. Com `prefers-reduced-motion`, o item que mudou de lugar esmaece em 120 ms.
  Sem `element.animate`, nada anima e nada quebra.
- A 320 px nada rola de lado: a coluna do conteúdo é `minmax(0, 1fr)`, o texto quebra em qualquer ponto, a faixa quebra
  em linhas.

### 4. `DayDial`: o relógio de 24 h

- Um anel (0 h no topo, no sentido do relógio, marcas de 6 em 6 h, desenhadas e escritas), um arco por refeição do
  horário dela ao da seguinte (o fim antes do começo é o dia seguinte), na cor da hora dela, com a espessura
  `3 + 30 × fatia` (teto em 45 %), e a noite tracejada no limite de controle, da hora de dormir à primeira refeição.
- **O separador** (WCAG 1.4.1): cada arco começa num hexágono (com o contorno da superfície) e termina num vão de
  1,6°. Dois arcos vizinhos se separam pela forma, e não só pelo matiz.
- **O destaque** (`highlighted`) é forma: um contorno na tinta por trás do arco. O protótipo apagava os outros arcos a
  40 %; isso derrubaria os outros abaixo de 3:1, e não entrou.
- A figura é `role="img"`, o SVG e o centro são `aria-hidden`, e o nome é `label` seguido dos `label` dos arcos, na
  ordem, separados por "; " (`dayDialName`). É esse nome que o E2E do app lê.
- O centro: até três linhas de quem usa; com três, a do meio é o número grande (`--co-text-30`); com uma ou duas, a
  primeira.
- Fluido: `width: min(100%, 360px)`, quadrado: 240 px numa aba do celular a 320 px, 360 px na coluna do desktop, e
  nunca mais largo que o contêiner.
- **O movimento é só `transform` e `opacity`.** Cada arco é um `<g>` girado ao começo dele (atributo `transform`), com o
  caminho do topo até o tamanho dele. Ao abrir, cada arco gira 24° até o lugar e aparece, um depois do outro (60 ms),
  uma vez. Quando `arcs` muda, o arco que mudou gira do ângulo velho ao novo pelo caminho curto (atravessando a
  meia-noite), e a forma nova (tamanho, espessura) entra num esmaecer de 0,6 a 1. O protótipo animava o
  `stroke-dasharray`, que não é `transform` nem `opacity`; o "redesenha ao vivo" de `telas.md` fica como giro e
  esmaecer. Com `prefers-reduced-motion`, nada gira: o arco esmaece em 120 ms.
- A geometria do SVG vai em atributo, a cor por `hourStyle` (CSSOM), o movimento por `element.animate()`: nenhum
  `style` de marcação, nenhum `<style>` (ADR-024).

### 5. Os ícones

`coffee`, `apple`, `moon`, `trending-up`, `trending-down` e `pencil`, do Lucide 0.460 (ISC, com o aviso no
`Icon.tsx`), na grade de 24 e com o traço de 1,5 do conjunto.

## Como se prova

- `src/rotina.test.tsx`: o nome do `HourChip`, a cor pelo CSSOM nas cinco paradas, a hora que não existe; a lista, a
  faixa com o ícone de cada efeito, o fio, a compacta com o mesmo texto, o `flip` e o esmaecer com `element.animate`
  espionado, os 320 px; o nome do relógio na ordem, a geometria, a noite, o centro, o destaque, o giro ao abrir, o
  deslizar pelo caminho curto e o esmaecer; o axe nos dois temas (o `HourChip` nas cinco paradas e nos dois tamanhos,
  a linha com 1, 5 e 8, o relógio com 5, 1 e a madrugada); a CSP com a ordem e os arcos mudando.
- `src/tokens/contraste.test.ts`: o horário a 4,5:1 e o hexágono, o arco e o separador a 3:1 contra bg, surface e
  surface-2, a cada 15 min e todo minuto, nos dois temas, lendo o papel da folha; o ícone a 3:1 sobre o hexágono; a
  isca do hexágono no `--co-hora`.
- `src/csp.test.tsx` (as três montadas), `src/escala-de-letra.test.tsx` (as letras novas com papel), as histórias.

## O que a F4 acrescenta (sem quebra)

Props opcionais, versão menor: `done` por arco do `DayDial` (sinal que não é só cor), o destaque da próxima refeição se
o `highlighted` não bastar, a soma das opções no centro se o `center` não bastar. O `Roll` e o `Deck` são da F4.

## Adendo (2026-12-15) — a revisão de UX do PR

A revisão independente (o `ux-revisor`, com axe a 320 px nos dois temas: zero violações; nenhuma rolagem lateral) mediu
um defeito de piso e três recomendações, e o PR os conserta, cada um com o teste que reprova o código de antes:

1. **BLOCK — o arco contra o trilho.** O relógio tinha um trilho em `surface-3` (12 de espessura) atrás dos arcos. O
   arco de fatia abaixo de 30 % é mais fino que o trilho, e a cor vizinha dele era o trilho, e não o fundo: no claro,
   `hora-mark` contra `surface-3` media 2,86:1 às 12h36 (188 minutos do dia abaixo de 3:1), e o teste só medira contra
   `bg`, `surface` e `surface-2`. O trilho saiu: o anel é feito dos arcos e da noite, que encostam só nos fundos
   medidos. O teste prova que não há trilho e mede a isca (o arco contra `surface-3`, abaixo de 3:1).
2. **O arco curto sob o hexágono.** O hexágono do começo (raio 4,2, uns 12,7°) cobria um arco de 45 min (11,25°). Agora
   ele não passa de um terço do arco (`dayDialMarkRadius`, piso de 1,6): o arco de 30 min continua à vista. Abaixo de
   15 min o app já avisa ("duas refeições a menos de 15 minutos").
3. **A pílula do efeito é neutra.** O "mais comida aqui" usava o lavado da hora do item: verde-água ao meio-dia,
   salmão às 16h, e o salmão lia como alerta. A cor da hora é cor de lugar; a pílula agora é a mesma nos três efeitos,
   e quem diz o efeito é o texto com o ícone. O protótipo pintava o "mais" com a hora; aqui não.
4. **O relógio não transborda**: `min(100%, 360px)` no lugar de `clamp(240px, …)`, que rolava de lado num contêiner
   menor que 240 px (uma folha a 320 px).
5. **`onHighlight` na `DayLine`**: o item sob o ponteiro ou com o foco dentro (o hexágono e o horário também), e `null`
   quando sai; o foco que anda dentro do mesmo item não apaga. É por ele que o app liga o item ao `highlighted` do
   relógio, sem procurar o `<li>` no evento.
