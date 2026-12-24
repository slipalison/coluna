# ADR-028 — O número que rola, o carrossel de opções e a refeição feita

**Data:** 2026-12-22
**Status:** aceito
**Cartão:** [slipalison/basalto#215](https://github.com/slipalison/basalto/issues/215) (F4 O Hoje)

## Contexto

O Hoje e a Refeição do dia do Basalto pedem três coisas que a Coluna não tinha: um número que rola quando muda, um
carrossel que saiba qual opção é a de hoje, termine num card de ação e se abra lado a lado no desktop, e a marca de
"feita" no relógio do dia. Peça de UI que falta nasce aqui (ADR-003). O `HourChip`, a `DayLine` e o `DayDial` são da
#203 (ADR-026), e este cartão só acrescenta ao `DayDial` a prop que ela deixou para a F4.

Tudo é opcional: quem usa o `Deck` e o `DayDial` de hoje não vê mudança.

## Decisão

### 1. `Roll`: o número é texto, e o rolar é um desenho que passa

- No DOM há um texto só, o número final, desde o primeiro instante. O leitor de tela lê um valor, uma vez, sem região
  viva. Enquanto rola, o texto fica transparente (e na árvore de acessibilidade), e por cima dele há uma coluna por
  dígito, `aria-hidden`. Os algarismos das colunas são `content` da folha: `textContent`, a busca da página e a cópia
  veem só o número. No protótipo, as colunas ficavam sempre no DOM, com dez algarismos em texto cada uma.
- Os dígitos se casam pela direita: a unidade continua sendo a mesma coluna quando o número cresce.
- O movimento é `element.animate()` de `transform`, em `--co-duration-roll` (700 ms) com `--co-ease-settle`. Se o valor
  muda no meio, cada coluna parte de onde está. Sem `element.animate`, troca de uma vez.
- Com `prefers-reduced-motion` nada rola: o número novo esmaece em 120 ms.
- **Não rola ao abrir a tela.** O protótipo rolava do zero a cada entrada. O rolar diz "mudou, e quanto", e um número
  que só apareceu não mudou.
- Formatos em pt-BR: `int`, `dec` (uma casa, ou `decimals`) e `signed`. O menos é o sinal "−", e o zero, inclusive o que
  arredonda para zero, não tem sinal (o protótipo escrevia "±0").
- A letra é herdada, e a unidade é de quem usa: o `Stat` já tem a dele.

### 2. `Deck`: o selo "Hoje" (`today`)

- `today` é a posição do card de hoje. O nome dele ganha ", hoje" ("Opção 2 de 3, hoje"). À vista, o selo tem o sol, o
  texto e a borda na tinta, e o card tem a borda na tinta com o dobro da grossura.
- Com `today`, todo card ganha a moldura e a faixa de cima com a posição ("2 de 3"), para os conteúdos ficarem na mesma
  altura lado a lado. `null` diz que nenhum é o de hoje e mantém a moldura.

### 3. `Deck`: o card de ação (`action`)

- Vem depois do último. É um grupo com o nome da ação, tracejado no limite de controle.
- Fica fora da contagem: as setas, o End e o arrasto chegam a ele, mas o "N de M" e o indicador não o contam (com ele na
  tela, nenhuma vaga está cheia).
- **`onIndexChange` não é chamado ao chegar nele**, como no protótipo: a opção vista continua a mesma, e a ação da tela
  ("Feita" ou "Comer esta hoje") não muda por causa dele. Quando o `index` ou o número de cards muda, o carrossel volta
  às opções: é o que acontece quando a opção nova entra.
- Ele fica com a altura do card que saiu, para as setas não fugirem do dedo de quem toca em sequência.
- O foco de quem abriu uma folha pelo botão do card e a fechou com uma opção nova é do app: o botão já não está à vista.

### 4. `Deck`: lado a lado (`sideBySideFrom`)

- A medida é a largura do carrossel, e não a da janela, por `ResizeObserver`, com a primeira antes da pintura. É medida
  em script, e não por `@container`, porque o modo muda mais que o desenho: saem o `hidden`, as setas, o arrasto, as
  teclas e o `aria-roledescription="carrossel"`. Uma regra de folha deixaria o leitor de tela com um carrossel que não
  existe.
- É opcional: o cardápio de hoje continua um card de cada vez em qualquer largura. `DECK_LADO_A_LADO` (760 px) é o
  valor de costume.
- Entra a partir do limiar e só sai 24 px abaixo dele (`DECK_FOLGA_DA_LARGURA`), mais que uma barra de rolagem: sem a
  folga, a barra que aparece com a página mais alta desfaria o modo, e ele piscaria.
- O foco não se perde na troca: ao estreitar, fica na tela o card que tem o foco; ao alargar, o foco da seta que some
  vai para o card atual.
- Na fileira, cada card tem de 240 a 320 px (o do protótipo tem 317). O card que não couber desce para a linha de baixo, na
  mesma largura, em vez de espremer os outros ou rolar de lado.

### 5. `DayDial`: a refeição feita (`done`)

- O arco ganha um disco na tinta com o visto em pé, e o nome dele termina em ", feita". A cor do arco não muda.
- O disco fica no meio do arco. No arco curto (abaixo de cerca de 1 h 30), ele esconderia o arco inteiro, e vai para
  fora do anel, menor quanto mais curto o arco. Para dentro ele cairia sobre o texto do centro. Os discos são desenhados depois de todos os arcos, para o seguinte não os cobrir, e giram junto do
  arco deles.

## Como se prova

- `src/o-hoje.test.tsx`: os formatos; o nome e o texto do `Roll` durante o rolar, o rolar, a mudança no meio e o
  movimento reduzido; o nome e o selo; o card de ação com 1, 2 e 3 opções pelas setas, Home, End e arrasto; o lado a
  lado sem `hidden` e com o Tab; o `done`; o axe nos dois temas.
- `src/csp.test.tsx`: as peças montadas com as props novas, e o `Roll` rolando, com a isca.
- `src/escala-de-letra.test.tsx`: o papel das letras novas.
- O contraste não tem par novo: a tinta sobre as superfícies, o texto sobre a tinta e o limite de controle já estão em
  `src/tokens/contraste.test.ts`.
- O layout no navegador, nos dois aparelhos, é do E2E do Basalto (#219).

## Adendo: a revisão de UX

A revisão independente (ux-revisor; 320, 390 e 1440 px, dois temas, teclado, letra a 200%) achou dois defeitos do piso e
quatro menores, todos consertados neste PR, cada um com teste: o modo que piscava perto do limiar com a barra de
rolagem; o disco de "feita" do arco curto sobre o texto do centro e sobre o disco vizinho; as setas que subiam no card de
ação; o foco perdido na troca de modo; o primeiro Enter engolido depois de um arrasto com o dedo (este de antes, no
`Deck`); e o card de ação mais largo que os outros na linha de baixo.

Ficam em aberto:

- **O centro do `DayDial` com só o texto a 200%, a 320 px, invade o anel.** É de antes deste cartão (ADR-026), e pede
  outro lugar para as linhas do centro.
- Hipótese para validar com quem usa: na última opção, nada avisa que a seta leva ao "Adicionar opção".

## Adendo 2.8.0 (2026-12-24) — o número que rola dentro das peças de número

O Hoje e o editor de receita (slipalison/basalto#218 e #223) pedem o rolar nas kcal, nos macros e no fator que moram
dentro do `DayDial`, da `MacroSplit` e da `MacroBar`, e as três só aceitavam texto.

**Nada de modo de rolar em cada peça: elas passam a aceitar o `Roll` onde já escreviam o número.**

| Peça | O que muda | O nome acessível |
|---|---|---|
| `DayDial` | `center` aceita nó, e não só texto | continua sendo o `label` (o centro é `aria-hidden`) |
| `MacroSplit` | `format` pode devolver nó | a lista lê o texto do `Roll`, que é o número final |
| `MacroBar` | `valueContent`, o que se vê no lugar do texto | continua sendo o `valueText`, em texto |

A `MacroBar` é a única com prop nova, porque o `valueText` dela também é o nome da barra, e nome é texto. O `Roll` já
cumpre o resto: o texto é o final desde o primeiro quadro (a largura não muda no meio, e nada se anuncia quadro a
quadro), e com `prefers-reduced-motion` não rola.

**O `Roll` ganha `unit`.** Ele é `inline-block`, e o navegador pode quebrar a linha ao lado de um bloco assim, mesmo
com espaço inquebrável: "135" numa linha e "g" na outra, o defeito que o ADR-027 pagou. Com a unidade dentro da peça,
os dois são uma palavra só. A unidade não rola.

**Como se prova.** `src/pecas-da-f4.test.tsx`.

