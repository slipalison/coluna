# ADR-027 — As peças da cara do protótipo, sem o vidro

**Data:** 2026-12-16
**Status:** aceito
**Cartão:** [slipalison/basalto#210](https://github.com/slipalison/basalto/issues/210), parte (a)

## Contexto

O Basalto não consegue ter a cara do protótipo (`basalto-reformulacao/prototipo`) enquanto as peças não existirem
aqui: peça de UI que falta nasce na Coluna, nunca no app (ADR-003). O cartão corta o trabalho em dois PRs, nesta ordem:
(a) as peças sem vidro, de risco baixo, e (b) o vidro do celular (a cápsula, a ação da tela, a barra de tarefa e a
regra de rolagem). Este ADR é o da parte (a); a parte (b) vem no PR seguinte, com o adendo dela.

A Coluna testa com `vitest` + `happy-dom`, que não tem layout nem pixel e não aplica `matchMedia` à folha. Ela prova o
que o `happy-dom` vê — classe, atributo, ARIA, teclado, a regra escrita na folha, a guarda da CSP — e a conta de
contraste pelos tokens. A medida em navegador real é do E2E do Basalto (#211).

## Decisão

### 1. A marca (`Brand`) e a roda do sol (`--co-sun-wheel`)

O hexágono de 26 × 30 px, recortado por `clip-path`, com o fundo `--co-sun-wheel` (um token composto novo: as cores
das horas do dia em volta, na luminosidade do preenchimento da hora do tema), e o nome "Basalto" na Bricolage 800,
24 px, largura de 85%. O hexágono é `aria-hidden`; o nome é texto. Mora no cabeçalho do `Rail`; o celular não tem
marca. O composto é declarado em cada elemento, como os da hora (ADR-022), e é desenho, nunca fundo de texto.

### 2. A malha de hexágonos (`co-hexmesh`) é só classe

A malha do palco (o painel do número grande) é a classe `co-hexmesh`: um `::before` com a tinta do tema a 5% e uma
máscara de SVG em `data:` (a CSP do app tem `img-src 'self' data:`). Não há componente e não há `style`: um teste
confere que nenhum fonte fora das histórias escreve a máscara. O texto do painel (`ink`, `ink-2` e `ink-3`) passa em
4,5:1 sobre o traço composto a 5% em `bg` e `surface`, nos dois temas; a isca é a malha a 40%. A malha não vai no
rebaixado (`surface-2`): ali a legenda (`ink-3`) mede 4,39:1 no claro.

### 3. O ícone em hexágono (`HexIcon`)

40 × 44 px, o recorte do hexágono, o fundo `--co-surface-3` (o ícone na tinta) ou `--co-hora` (o ícone em
`--co-on-hora`). É decorativo: sai `aria-hidden`, e o nome da `ListRow` em que ele abre a linha é o mesmo com ou sem
ele. O `EmptyState` passa a usá-lo como selo (o fundo vai de `surface-2` para `surface-3`, e o ícone de `ink-2` para
`ink`, o mesmo do menu). O ícone passa em 3:1 sobre o fundo nos dois tons, na hora a cada 15 minutos e em cada parada.

### 4. Os ícones

Entram os de linha do trilho e dos menus de Você e Privacidade — `sun`, `book-open`, `clock-3`, `circle-user-round`,
`target`, `ruler`, `leaf`, `calculator`, `shield-check`, `key-round`, `arrow-left`, `utensils-crossed`, `chart-line`,
`palette`, `copy`, `mail`, `server`, `sparkles`, `lock-keyhole`, `rotate-ccw` —, do Lucide 0.460 em
`prototipo/tools/icons/`, e o `log-out` (o Sair), que o protótipo não tem, do mesmo Lucide 0.460. O Instalar é o
`download` que já existia. Os círculos, retângulos e linhas do original viraram trechos do mesmo caminho, cada trecho
com o seu moveto absoluto, no traço de 1,5 do conjunto.

Entram também os nove cheios da camada de vidro (`fill-hoje`, `fill-livro`, `fill-rotina`, `fill-voce`,
`fill-sparkles`, `fill-plus`, `fill-check`, `fill-undo`, `fill-escala`), desenhados para o Basalto sobre a mesma grade.
Um cheio é uma lista de partes (preenchida, ou traçada mais grossa, ou com a regra par-ímpar), escrita em atributo de
apresentação do SVG, nunca em `style`. O `fill-sparkles` só é usado com a F8, e entra agora para não voltar à Coluna.
Os cheios e os de linha não dividem a mesma fileira.

### 5. O cabeçalho de tela

O `ScreenHeader` ganha a sobrancelha (`eyebrow`, o rótulo em caixa-alta acima do título), o voltar (`back`, o botão
de ícone `arrow-left` à esquerda do título, com o nome "Voltar" ou o que o app der) e a ação da tela com rótulo
(`screenAction`, um `Button` com texto). A ordem do foco é a da leitura: o voltar, a ação de ícone, a ação da tela.

A ação da tela é a que, no celular, fica ao lado da cápsula de vidro; no desktop, sem a camada de baixo, ela vem para
o cabeçalho. Quem decide se é desktop é o app, que já escolhe entre o `Rail` e a `TabBar`; a peça desenha o que recebe,
e não esconde nada por media query (uma decisão de largura aqui e outra no app poderiam deixar a ação em lugar nenhum).

O título do cabeçalho segue o protótipo medido: o `.scr-title` tem 26 px no celular (é o `--fs-h2`, e não o
`--fs-h1` de 34 px, que o protótipo só usa no primeiro acesso e na criação por IA) e 40 px no desktop. No toque ele é o
`title-lg` de 26 px que já existia; com ponteiro fino, a classe `co-screen-header__title` o sobe a 40 px. A variante
`title-lg` continua 26/30 px para os outros títulos. O cartão pedia 34 px no celular, dizendo que "o título segue o
protótipo"; o protótipo mede 26 px, e a referência visual é ele.

### 6. O progresso em segmentos (`StepProgress`)

Não é o `Pager` (a paginação de uma lista, que se navega): só diz onde a pessoa está. É o `<progress>` do navegador,
fora da vista, cujo nome e `aria-valuetext` são o texto à vista, "Passo N de M" (que sai `aria-hidden` para não ser
lido duas vezes); os segmentos são `aria-hidden` e dizem o estado também
pela forma — o feito é cheio de tinta, o de agora é cheio da hora, com o contorno na tinta e 12 px de altura (os outros
têm 8), e o que falta é vazio, com o contorno de controle.

### 7. A barra de divisão dos macros (`MacroSplit`)

Uma faixa em três partes proporcionais à energia de cada macro (4, 4 e 9 kcal por grama), com a legenda em texto: o
nome e os gramas de cada um, numa lista com nome, em três colunas como no protótipo. A faixa é `aria-hidden`; cada parte tem o padrão do grupo no prato
(`plate-pattern.ts`), o mesmo da amostra da legenda, para ligar a parte ao nome sem depender da cor. As frações vão em
`--co-split-*` pelo CSSOM, e o `grid-template-columns` da folha as lê. Não substitui a `MacroBar`, que é uma barra por
macro contra o alvo.

### 8. A seção sempre aberta no largo (`Disclosure wideOpen`)

Com `wideOpen`, o `Disclosure` ganha a classe `co-disclosure--wide-open` e `data-wide-open`. Quando a consulta do largo
(`(pointer: fine)`, a mesma do título e do número) casa, o componente abre o `<details>` e escreve `data-wide`; a folha
então esconde o convite e mostra o texto dele como título da seção. Sem `matchMedia` ou sem script, nada some: o
convite fica. A pergunta é o ponteiro, como no resto da Coluna (ADR-022). O layout da tela de Privacidade se prova no
app (#214).

### 9. O número grande (`Stat size="display"`)

64 px no toque e 80 px com ponteiro fino (`num-xl`, CONTRATO §0f), e a unidade ao lado a 26 px, como o protótipo
mede (26,9 px), na folha — e não pelo CSSOM, como os outros
tamanhos, porque muda com o ponteiro. Um por tela.

### 10. O interruptor (`Switch`)

O `<input type="checkbox" role="switch">` do navegador, com `aria-checked`, dentro do rótulo: o Espaço alterna, e a
linha inteira (rótulo, nota e trilho, com pelo menos `--co-target-min`) é o alvo. O nome é o rótulo à vista
(`aria-labelledby`), e a nota é a descrição. O estado está escrito ao lado ("Ligado"/"Desligado", trocável), e sai
`aria-hidden` para o nome não mudar quando ele vira. Desligado, o trilho é o contorno de controle sem fundo, e o botão
fica à esquerda na tinta 2; ligado, o trilho enche de tinta, e o botão vai à direita, em `on-ink`, com o visto. O botão
do protótipo era da cor da superfície, e sumia sobre ela: aqui ele passa em 3:1 sobre cada superfície desligado, e
sobre o trilho ligado.

## Consequências

- O pacote sobe uma versão menor. Nenhuma prop existente mudou de sentido; o `EmptyState` muda de tom no selo.
- As contas de contraste das peças novas moram em `src/tokens/contraste.test.ts`, cada uma com a isca; a letra de cada
  texto novo tem papel em `src/escala-de-letra.test.tsx`; cada peça entra na guarda da CSP.
- O que só o navegador mede (o pixel da malha sobre o conteúdo, o layout de Privacidade no largo, o foco coberto) é do
  E2E do Basalto (#211 e #214). Uma regressão aqui aparece lá quando o Basalto sobe o pino, e o conserto é uma versão de
  correção da Coluna.
- A parte (b), o vidro, vem no próximo PR, com a `TabBar variant="glass"` e o contrato de medida com a guarda do
  Basalto.

## Adendo: a revisão de UX

A revisão independente (ux-revisor, 390 px com toque, 1440 px com ponteiro fino e 320 px nos dois, nos dois temas)
achou um defeito do piso e dois menores, todos consertados neste PR:

- **O `ScreenHeader` com a ação da tela cobria o título a 320 px** (188 px de sobreposição; WCAG 1.4.10). O cabeçalho
  quebra a linha (`flex-wrap: wrap`), o corpo do título pede pelo menos 12rem, e a ação desce para baixo dele.
- **O título do `Disclosure` no largo era um parágrafo**: quem navega por cabeçalhos não achava a seção. Agora é um
  cabeçalho, `h2` por padrão (`wideTitleAs`).
- **A unidade do número grande encostava na borda** do cartão a 320 px com ponteiro fino: a linha do valor quebra, e a
  unidade desce.

Fica como hipótese para validar com quem usa: a faixa da `MacroSplit` reparte pela energia, e a legenda mostra gramas.
Se alguém ler a faixa como gramas, a legenda ganha a parte da energia.

## Adendo 2.6.0 (2026-12-24) — o peso da ação da tela e o alvo do voltar

**O peso.** A `screenAction` saía sempre como a principal. Numa tela cujo conteúdo já tem a ação principal, ficavam
duas dominantes, e o piso pede uma. Ela ganha `variant`, `"primary"` (o padrão, e o que já era) ou `"secondary"` (a
superfície com o limite de controle). `ghost` e `danger` ficam de fora: no cabeçalho, a ação sem caixa vira texto solto,
e apagar pede o lugar longe das ações frequentes.

**O voltar.** Ele é um `IconButton`, e com ponteiro fino media 40 × 40 px. Passa nos 24 px do WCAG 2.5.8, mas o app que
usa a peça pede 44 também por ponteiro. Só o voltar do cabeçalho muda, para `--co-target-min` nos dois aparelhos; os
outros botões de ícone e a `screenAction` seguem a escala do ADR-022. Nada no cabeçalho dependia dos 40 px: no toque ele
já media 44. Com ponteiro, o título anda 4 px para a direita.

**Como se prova.** `src/botao.test.tsx` mede o voltar no estilo computado dos dois aparelhos;
`src/cara-do-prototipo.test.tsx`, o padrão e o secundário.

## Adendo (2026-12-24) — a legenda da `MacroSplit` não separa o número da unidade

As três colunas fixas partiam "46 g" com a letra no dobro. A legenda passa a ser uma fileira que quebra: as colunas
continuam iguais enquanto cabem; a que tem um número mais largo que um terço alarga, e, se as três não couberem, a
última desce. Os gramas e a unidade não quebram (`white-space: nowrap`).

**Como se prova.** `src/numero-e-unidade.test.tsx`.

**Medido** (Chromium, 320 a 760 px). Antes: os gramas em duas linhas a 320 px com a letra no dobro ("135 g", "246 g",
"1.072 g" numa faixa de 256 px). Depois, em Chromium e WebKit: uma linha e nada fora, a 100 % e 200 %.

## Adendo 2.7.0 (2026-12-24) — o fio do grupo depois do hexágono

O menu de Você (slipalison/basalto#212) abre cada linha com o `HexIcon`. O texto começa em 72px (a calha de 20, o
hexágono de 40 e o vão de 12), e o fio do `Group` começava em 20, cortando por baixo do hexágono.

**O `Group` ganha `inset="hex"`**, com o token `--co-inset-hex` (72px). É o mesmo desenho dos recuos `dot` e `mark`:
quem monta a lista diz o que abre a linha. O grupo não olha os filhos para adivinhar. `src/recuo-do-hexagono.test.tsx`
refaz a soma pela folha, e reprova se a calha, o hexágono ou o vão mudarem sem o token.

O embrulho do `Group` com rótulo ganha `min-width: 0` (`.co-group__wrap`). Medido a 320px com a letra no dobro, dentro
de um `grid`, a linha de baixo das linhas em hexágono, quando ainda não quebrava, alargava o grupo para 461px e a página
rolava de lado. A linha agora quebra (ADR-015, adendo), e o embrulho segue sem crescer com o conteúdo.

## Adendo 2.7.0 (2026-12-24) — a `Disclosure` como seção de uma tela

Privacidade (slipalison/basalto#214) troca três subtelas por seções que se abrem no lugar. A dobra do §8 não serve de
seção: fechada, ela não tem cabeçalho (quem navega por cabeçalhos não acha a seção), não há como levar o foco ao
título, o corpo sai inteiro na nota de 14px apagada, e o "sempre aberta" depende de `(pointer: fine)`, que um tablet
com caneta casa e um computador com toque não casa do jeito que o app decide as colunas.

**Com `titleAs` ou `alwaysOpen`, a peça é uma seção.** O padrão, sem as duas, é o de antes.

- **O título é um cabeçalho do nível pedido**, aberta e fechada, com o `<button aria-expanded aria-controls>` dentro: o
  padrão de acordeão do WAI-ARIA. Há leitor de tela que lê o `<summary>` como botão e
  perde o nível de um `<h2>` que esteja dentro. O preço é a busca da página não abrir a seção fechada; o `<details>` continua na dobra.
- **`titleRef`** entrega o cabeçalho, com `tabindex="-1"`: o app abre com `defaultOpen` e chama `focus()`. Uma troca de
  `defaultOpen` depois de montada reaplica, como no `<details>`.
- **O corpo sai em `body`**, na tinta, e não em `footnote` apagado. O corpo fechado fica no DOM com `hidden`, e não
  perde o que a pessoa marcou.
- **`alwaysOpen`** tira o botão e mostra o título e o corpo. Quem decide o largo é o app, como na ação da tela (§5): a
  peça não pergunta nada ao navegador. Quem passa a prop, com qualquer valor, recebe a seção, para a árvore não trocar
  (e o corpo não remontar) quando a largura muda.

- **`description`** é a linha de apoio sob o título, à vista só com a seção fechada, como o protótipo desenha ("5 tipos
  de dado, cada um com a sua finalidade"). É a descrição do botão (`aria-describedby`) e fica fora dele, com a área do
  botão estendida sobre ela para o toque abrir: dentro, com o nome só no título, o nome deixaria de conter o que se lê
  no botão (WCAG 2.5.3, como na `ListRow`, ADR-015). O nome do botão e o do cabeçalho seguem só com o título. Quebra
  onde precisar.

## Adendo 2.7.0 (2026-12-24) — os ícones das próximas telas

Entram `search-x` (o vazio do filtro do Livro, slipalison/basalto#224), `arrow-right-left` (mover um espaço, trocar),
`dumbbell` (a proteína reforçada), `layers` (os espaços e o que mudou) e `layout-grid` (pôr num espaço), do Lucide
0.460 em `prototipo/tools/icons/`, convertidos como os do §4: um caminho no traço de 1,5, com cada trecho em moveto
absoluto e os retângulos do original em arcos.

Entra também o **`fill-download`**, para "Exportar" na camada de vidro (slipalison/basalto#214), onde o `download` de
linha some. O protótipo não tem esse cheio; ele foi desenhado aqui sobre a mesma grade, no traço de 3 do `fill-undo`.

## Adendo 2.8.0 (2026-12-24) — o cabeçalho tingido pela hora

A Refeição do dia (slipalison/basalto#219) abre com o cabeçalho na cor da hora da refeição. Sem peça, o app pintaria
por fora uma classe da Coluna.

**O `ScreenHeader` ganha `hour` (`"HH:MM"`).** Com ela, o cabeçalho leva o `hourStyle` (CSSOM, ADR-024), um gradiente
de `--co-hora-soft` para o transparente, respiro e o raio de contêiner, e a sobrancelha sai em `--co-hora-ink`. O
título e o subtítulo seguem na tinta. Sem `hour`, a árvore é a de antes. A cor é de lugar (ADR-022): quem diz a hora é
o texto de quem usa.

**Medido a cada minuto, nos dois temas e nos dois jeitos de voltar ao sRGB**, sobre o gradiente inteiro, em `bg` e
`surface`. O pior caso de texto é o subtítulo no claro, às 6h57 (5,00:1); o limite do botão fica em 3,51:1.

**Como se prova.** `src/pecas-da-f4.test.tsx` e `src/tokens/contraste.test.ts`, com a isca.

## Adendo 2.8.1 (2026-12-24) — a ação da tela cabe no cabeçalho

A 320 px com a letra a 200 %, o botão da ação da tela descia para a linha dele, mas não encolhia (`flex-shrink: 0`):
passava do lavado do cabeçalho tingido e, com rótulo mais longo, do próprio cabeçalho sem tinta.

**A ação encolhe até a largura da linha, e o rótulo quebra dentro do botão**, com um respiro curto em cima e embaixo
e a entrelinha do título, para o botão que cabe numa linha continuar do mesmo tamanho. O ícone não encolhe. Só muda quando o botão, sozinho, já não cabia: a linha quebra antes de
encolher.

**A palavra maior que o cabeçalho quebra** (`break-word` no corpo). Com ponteiro fino o título tem 40px, e a 320 px
com a letra a 200 % (o zoom do desktop) uma palavra só, como "Privacidade", já passava da tela.

**Como se prova.** `src/cara-do-prototipo.test.tsx`.
