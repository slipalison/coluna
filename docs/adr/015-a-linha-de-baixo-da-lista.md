# ADR-015 — A linha de baixo da `ListRow`

**Data:** 2026-10-09
**Status:** aceito

## Contexto

A linha da refeição no diário do Basalto tem o nome em cima e o resumo dos
alimentos embaixo ("Arroz, tipo 1, cozido · Feijão, carioca, cozido · Frango…").
O aplicativo montava o resumo como segundo filho da `ListRow`, e ele quebrava:
num telefone de 393px, com cinco alimentos no almoço, a linha ia de 63px para
119px no WebKit e 137px no Chromium (quatro e cinco linhas de resumo). A lista
mudava de altura com o que a pessoa comeu.

O `NavList` já resolve isso com a linha de baixo dele: uma linha só, e o que
passa vira reticências (`.co-nav-list__description`). Faltava a mesma linha na
`ListRow`.

## Decisão

**A `ListRow` ganha `description?: ReactNode`, a linha de baixo do `NavList`.**

- **O último item do corpo**, depois do `children`. O corpo já é coluna e já
  encolhe (`min-width: 0`); ser item dele é o que faz da linha um bloco, que o
  `text-overflow` exige.
- **A tipografia da descrição do `NavList`**: `Text` `caption`, tom `subtle`.
  O corte mora na **mesma regra** que o do `NavList`
  (`.co-nav-list__description, .co-list-row__description`): nenhum número novo,
  e as duas linhas não têm como divergir.
- **Sem `description`, a árvore é a de antes**, nó por nó — o teste compara o
  HTML com o da 1.9.0. Ausente é só `undefined`, como no `leading` e no
  `trailing`.
- **O nome do botão inclui a linha de baixo**, e aqui a `ListRow` difere do
  `NavList`. Com `onClick`, o nome sai do conteúdo, na ordem da tela: "12:40
  Almoço Arroz, tipo 1, cozido · … 612 kcal". O `NavList` aponta o nome só para
  o rótulo (`aria-labelledby`) e manda a linha de baixo e a direita para a
  descrição; a mesma divisão, aplicada aqui, faz o nome deixar de conter o que
  se lê no botão — é o critério 2.5.3 do WCAG (A), na regra ACT `2ee8b8`. O axe
  4.14 tirou essa regra do experimental e a liga por padrão: na história nova,
  com a divisão, ele acusou as duas linhas com resumo; sem a divisão, nada. Quem
  pula de linha em linha ouve "12:40 Almoço" primeiro, porque é o que vem
  primeiro na tela.

A prop é um `ReactNode`, e não um objeto do domínio (ADR-003).

## A medição

Chromium e WebKit do Playwright 1.63, janela de 393×852, a história
"Moléculas/ListRow › Com descrição comprida, no telefone" (moldura de 361px, um
telefone de 393px menos a calha de 16px de cada lado), nos temas claro e escuro,
com as fontes do pacote:

| | Chromium | WebKit |
|---|---|---|
| altura da linha, resumo curto (café) | 62,7px | 62,7px |
| altura da linha, resumo de cinco alimentos (almoço) | 62,7px | 62,7px |
| linhas de resumo, almoço | 1 (`scrollWidth` 619 > `clientWidth` 190) | 1 (631 > 189) |
| o mesmo resumo como segundo filho, `footnote` `muted` (antes) | 136,8px, 5 linhas | 118,8px, 4 linhas |
| linha sem resumo (lanche) | 56px, a de antes | 56px |
| transborda a linha ou o documento | não | não |

O axe nos dois temas, em "Com descrição comprida, no telefone", nas outras
quatro histórias da `ListRow`, em "Moléculas/NavList › Lista e detalhe" e em
"Padrões/Tela do diário › Diário": 0 violações com o axe 4.13 do
`@storybook/addon-a11y`, padrão; 0 com o 4.13 nas tags do e2e do Basalto
(`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`); e, com o 4.14 padrão, 0 em todas
menos a do `NavList`, que já tinha `label-content-name-mismatch` em 5 nós antes
desta mudança.

### O que fica de fora

- **A divisão do `NavList`.** O nome dele continua só o rótulo, e o axe 4.14
  acusa isso. Mudar é decisão sobre o `NavList`, e fica para outra mudança.
- **Duas linhas.** A linha de baixo é uma; um resumo que precise de duas é
  outra peça.
- **O texto inteiro num `title`.** Não aparece no toque, e o leitor de tela já
  lê tudo pelo nome; quem quer ver os alimentos abre a refeição.

## Consequências

- **Minor, e não quebra.** A prop é nova e opcional, e sem ela nada muda. A
  única regra da folha que mudou é a do `NavList`, que ganhou um seletor.
- **No Basalto, o resumo troca de lugar e o nome fica o mesmo.** O resumo sai
  do `children` e vai para `description`; o texto do botão, e com ele o nome
  acessível, é o mesmo de hoje, na mesma ordem. Muda a letra do resumo, de
  `footnote` `muted` para a do `NavList`.

## Adendo (2026-12-24) — a linha de baixo quebra

**O defeito.** Com a letra no dobro, a linha única cortava a descrição com reticências, e não havia onde ler o resto
(WCAG 1.4.4 e 1.4.10; visto no uso, em slipalison/basalto#245).

**A decisão, que substitui a de "uma linha".** A `description` da `ListRow` e a do `NavList` quebram em quantas linhas
precisarem (`overflow-wrap: break-word`, sem `nowrap`, sem `overflow: hidden` e sem reticências). Continuam na mesma
regra da folha, para não divergirem. A premissa antiga, de a lista não mudar de altura com o conteúdo, cede ao piso: a
linha com um resumo comprido agora é mais alta. Nada muda na API nem na árvore.

**A linha estreita.** Com a letra no dobro, o que está nas pontas (a hora, as kcal) deixava o corpo com poucas dezenas
de pixels, e o texto quebraria a uma letra por linha. Só na linha com `description`, o corpo não encolhe abaixo da
palavra mais longa dele (`width: min-content` como base da quebra) nem a descrição abaixo de sete letras de largura
(`min-width: calc(var(--co-text-14) * 7)`, 98 px a 100 % e 196 px a 200 %), e o que está à direita desce para a linha
de baixo.
Onde tudo cabe, o desenho é o de antes.

**O que se recusou.** Cortar em duas ou três linhas (`line-clamp`) também perde texto. Uma prop para voltar a uma linha
só reabriria o defeito.

**Como se prova.** `src/linha-de-baixo.test.tsx`: a regra computada das duas linhas, com a isca da linha única.

**Medido** (Chromium e WebKit, 320, 390 e 760 px, a 100 % e 200 %). Antes, o resumo perdia até 406 px a 320 px com a
letra normal e até 1014 px com a letra no dobro. Depois: 0 px cortado em todas as combinações e nada fora da linha. Na
linha com hora e kcal, a 200 %, o que está à direita desce, e o corpo tem 248 px a 320 px e 235 px a 390 px (antes,
26 px e 96 px).

## Adendo 2.8.1 (2026-12-24) — sem `description`, o que está à direita também desce

A regra de cima valia "só na linha com `description`". Medido a 320 px com a letra a 200 %, a `ListRow` só com
`trailing` deixava o título passar por cima do que está à direita ("Jantar" sobre "alvo 495"): o corpo encolhia até
zero (`min-width: 0`) e a palavra, que não quebra, saía dele.

**Quem tem `trailing` segue a mesma regra de quem tem `description`:** a linha quebra, o corpo não fica mais estreito
que a palavra mais longa dele, e o que está à direita desce, alinhado à direita. Enquanto tudo cabe numa linha, o
desenho é o de antes (comparado elemento a elemento no Chromium e no WebKit).

**A palavra maior que a própria linha quebra** (`break-word` no corpo, em qualquer linha), em vez de passar por baixo
da seta. Linha sem nada à direita nem embaixo não ganha quebra de itens.

**No item do `NavList` vale o mesmo** quando há `trailing`: a causa era a mesma, e o número caía por cima do rótulo.

**Como se prova.** `src/linha-de-baixo.test.tsx`.
