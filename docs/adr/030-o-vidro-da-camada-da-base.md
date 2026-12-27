# ADR-030 — O vidro da camada da base

**Data:** 2026-12-22
**Status:** aceito
**Cartão:** [slipalison/basalto#210](https://github.com/slipalison/basalto/issues/210), parte (b)
**Emendado por:** o [ADR-034](034-a-lente-na-beira-do-vidro.md), que curva o fundo na beira do vidro, só no Chromium

## Contexto

O protótipo aprovado do "Relógio de Sol" tem, no celular, uma camada de vidro quase transparente embaixo: a cápsula das
abas, com a ação da tela ao lado, ou, na tela de tarefa, a barra com a ação principal. O ADR-022 deixou o vidro de
fora da 2.0, e o ADR-027 trouxe a cara do protótipo sem ele.

O risco do vidro é o contraste. O que passa por baixo é o conteúdo, e ninguém o escolhe: um rótulo de 11 px pode cair
sobre uma foto, sobre texto ou no limite entre o claro e o escuro. A guarda de UX do Basalto captura a camada e mede
**cada pixel** da faixa do texto (4,5:1) e da caixa do ícone (3:1), com o halo contando como fundo.

## Decisão

1. **A cápsula é a `TabBar` com `variant="glass"`**, e não um componente novo: o app troca uma prop, e a barra opaca
   fica para quem não quer vidro. Sem a prop, a árvore é a de antes. A `TabBar` ganha também `solid` (o "Menu sólido"
   do app) e `action`, a ação da tela ao lado, com o mesmo formato do `screenAction` do `ScreenHeader`: a tela a
   descreve uma vez, e o app a põe na cápsula (celular) ou no cabeçalho (desktop). `label` é o nome inteiro, que o
   leitor de tela diz; `shortLabel` é o que se vê, e está contido nele (WCAG 2.5.3).
2. **A barra de tarefa é a `TaskBar`**, nova: uma ação principal e no máximo uma secundária, por tipo. É a camada do
   ADR-013, agora de vidro, e vai no `tabBar` ou no `actionBar` da `Screen`, que não muda de props.
3. (Revogado em parte pelo adendo 2.9.0: o véu é um só, na peça inteira, e sempre o do tema.) **O halo garante o piso, e a amostra
   só escolhe o lado.** Atrás de cada ícone com rótulo há uma área suave na cor
   oposta à da tinta, que cobre a faixa inteira. O halo comum (62 % de preto ou 56 % de branco) fecha 4,5:1 sobre
   qualquer fundo; os pisos da conta são 54 % e 46 %. O forte (90 % e 92 %) vale no fundo misto e, sempre, na aba
   ativa, cujo destaque é a cor da hora. O protótipo desenhava o halo como contorno de texto, e entre as letras ficava
   o fundo cru. A folga é maior que o canto: com 4 por 2 px, o arredondado de 14 px deixava a ponta do rótulo largo no
   fundo cru (1,6:1 medido no navegador). Com os rótulos apertados (`data-tight`), o halo perde o esfumado, para
   não cobrir a ponta do vizinho, e, se partes iguais não bastam, cada aba tem a largura do rótulo mais a do halo.
   Com a letra ampliada (`data-tall`), o canto da camada cai de 30 para 20 px: na curva de 30, a quina do rótulo da
   ponta ficava fora do vidro (1,0:1 medido a 200 %).
4. (Revogado pelo adendo 2.9.0: a tinta é a do tema, e nada olha o fundo.) **A tinta é branca ou preta, uma por item**, a de melhor *pior* contraste nos pontos amostrados. A amostra usa
   `elementFromPoint` e o estilo computado, sem ler pixel. Fundo que não se lê (foto, degradê) vale os dois extremos.
   O intervalo é de 220 ms ou 8 vezes o custo da última passada, o que for maior, e nada se amostra em rolagem rápida:
   só a passada final. Como o halo já garante o piso, uma amostra atrasada muda a estética, e não a leitura.
5. **O destaque da aba ativa tem luminosidade fixa por fundo** (0,645 no escuro, 0,49 no claro), com o croma e o matiz
   da hora. Assim ele fica a 3:1 da tinta das outras abas a todo minuto: a diferença se vê sem cor, junto com a pílula
   e o `aria-current`. A pílula é pelo **fundo** (38 % de preto no escuro, 10 % no claro), e não pelo tema.
   (Desde o adendo 2.9.0, a luminosidade e a pílula são as do tema.)
6. **O sólido é um conjunto de `--co-glass-solid-*`** que toda pintura do vidro lê primeiro. Os cinco casos só as
   declaram: a prop, `prefers-reduced-transparency`, `prefers-contrast: more`, `forced-colors` e o `@supports not` com
   as **duas** formas do `backdrop-filter`. O script pergunta à folha se `--co-glass-solid-bg` existe, para a condição
   não ficar escrita em dois lugares. Sólida, a seleção tem contorno e pula de aba em aba.
7. **A regra de rolagem é da peça.** Encolhe ao descer, passados 120 px, e abre ao subir; o primeiro toque na encolhida
   só a abre; o foco do teclado que entra a abre, e ela não encolhe com ele dentro. O elástico do iOS não conta como
   direção. Quem usa leitor de tela, sem ponteiro, vai direto à aba que escolheu.
8. **A reserva acompanha a camada.** A `Screen`, o `scroll-padding` e o `Toast` leem o mesmo `bottom` da camada mais
   `--co-glass-height` (60 px). Quando o texto ampliado a faz crescer, o script escreve a altura medida no `<html>`,
   pelo CSSOM. Se os rótulos não cabem ao lado da ação, ela sobe uma linha (WCAG 1.4.4).
9. **O contrato de medida é da folha**: `.co-glass-layer` marca a camada, `--probe-ink` deixa o texto transparente e
   `--probe-icon` tira o desenho; o halo fica nos dois. A guarda as liga por `classList`. Por isso a tinta não tem
   transição, e a amostra espera enquanto uma delas está ligada: no meio do caminho a guarda compararia a tinta de
   antes com o halo de depois. (Desde o adendo 2.9.0 não há amostra, e a tinta só muda com o tema.)
10. **Nenhum estilo injetado** (ADR-024). Pílula e altura vão pelo CSSOM e por `element.animate()`; o resto é atributo
    e classe.

## Consequências

- Encolher anima `flex-grow` e `min-width`, e não só `transform`: com `transform` o raio e os rótulos se deformariam.
  É a exceção à regra do ADR-022, e vale só aqui, porque a camada está fora do fluxo e nada do conteúdo se move com ela.
- O `-webkit-backdrop-filter` vai por extenso, sem o brilho do tema: o iOS anterior ao 18 não lê `var()` nele. O
  contraste não depende disso.
- O rótulo da cápsula e o da ação têm 11 px, na exceção que já era da barra de abas.
- No desktop não há camada flutuante. A Coluna não olha a largura: quem monta a cápsula ou o `Rail` é o app.
- As regras da reserva pesam mais que as das barras opacas por um `#co-nunca` dentro do `:not()`, que não casa com
  nada. A alternativa era repetir os seletores de seis classes delas.

## Como se prova

- `src/tokens/contraste.test.ts`: a tinta do tema sobre o véu em qualquer fundo, com a isca do véu mais fraco; a ação
  principal contra o véu; o destaque da ativa a cada minuto, nos dois caminhos de volta ao sRGB; e os pares do sólido.
- `src/molecules/vidro-vigia.test.ts`: a rolagem, o arranjo e a altura, e que nada atrás do vidro é lido.
- `src/vidro.test.tsx`: Tab e `aria-current`, primeiro toque, foco que abre, arrasto, ordem do foco, os cinco casos, as
  duas formas no `@supports` e as classes de medida. `src/csp.test.tsx` cobre a `TabBar` de vidro e a `TaskBar`.

## O que não cobre

O happy-dom não pinta, não faz layout e não avalia as mídias. O pixel sobre fundo real, as mídias do sistema e o iPhone
são do cartão [#211](https://github.com/slipalison/basalto/issues/211), com a guarda do Basalto. A medida feita com uma
cópia dela, fora da suíte, está no PR.

## Adendo 2.5.1 (2026-12-23) — o vão entre as ações da barra de tarefa

**O defeito.** A `TaskBar` punha 4 px entre a secundária e a principal: o mesmo valor do respiro da borda de dentro. Em
"Descartar | Guardar", a ação que joga fora o trabalho ficava colada na que se toca toda hora. O piso pede a ação
destrutiva longe das frequentes, e o espaço entre grupos maior que o de dentro deles.

**A decisão.** O `gap` da barra é `--co-space-16`, nos dois eixos: lado a lado, e uma sobre a outra quando o rótulo
comprido quebra a linha. O respiro da borda (4 px), as alturas e os raios não mudam. Vale para toda secundária, e não só
para a que descarta: a peça não sabe qual das duas é destrutiva.

**O que muda para quem usa.** Nada na API. Com as duas ações em linhas separadas, a barra cresce 12 px, e a reserva da
tela cresce junto (item 8). Um par de rótulos que cabia na mesma linha por menos de 12 px passa a quebrar.

**Como se prova.** `src/vidro.test.tsx` lê o vão da folha nos dois eixos, com três iscas: os 4 px de antes e o conserto
num eixo só, de cada lado. A medida no navegador está no PR.

## Adendo 2.5.2 (2026-12-24) — a cápsula encolhida cresce com a letra

**O defeito.** Encolhida, a cápsula tinha 68 px fixos. Com a letra no dobro, o rótulo "Rotina" mede 67 px: encostava nas
bordas, e a quina dele caía fora do vidro, no fundo cru. No Basalto, o contraste ali caiu até 1,00:1.

**A decisão.** A largura mínima é o maior entre os 68 px e `3,1 × --co-text-11 + 20 px`: 68 px com a letra a 100 %,
78 px a 170 % e 88 px a 200 %. A regra fica na cápsula, e não no estado encolhido: aberta, ela é sempre mais larga que
isso, e encolher continua animando só o `flex-grow`. `flex-basis: auto` não serve: no WebKit a cápsula encolhida abria
para 241 px.

**O limite.** A folha não conhece o rótulo. Os 3,1 cobrem um do tamanho de "Rotina"; um mais longo com a letra no dobro
volta a encostar na borda, e quem usa a peça mede.

**Como se prova.** `src/vidro.test.tsx` avalia a largura de 100 % a 200 %, com a isca dos 68 px fixos. A medida no
navegador está no PR.

## Adendo 2.6.0 (2026-12-24) — nenhum quadro com o rótulo ilegível ou fora do vidro

**O defeito.** Com o app aberto, a letra que crescia deixava quadros com o rótulo abaixo de 4,5:1. A guarda de UX do
Basalto mediu 3,27:1 e 3,26:1 num runner lento. No WebKit, quadro a quadro, três causas:

1. a vigia respondia à mudança de tamanho da tinta um quadro depois: o primeiro quadro saía com o arranjo antigo, um
   rótulo sobre o vizinho ou além do canto (até 1,0:1);
2. essa resposta só media o arranjo, e não refazia a amostra da tinta e do halo, que ficavam os do lugar antigo;
3. encolhida, a medida era pulada inteira: o canto, o empilhado e o aperto ficavam os da letra menor.

E, ao encolher e ao abrir, as abas animavam junto com a cápsula: rótulos saíam do vidro ou ficavam meio transparentes.

**A decisão.**

- O aviso do `ResizeObserver` de cada tinta arruma e amostra na hora, antes da pintura. A camada deixa de ser observada
  até o quadro seguinte, para o navegador não acusar um laço, e a reserva da tela fica para ele.
- O arranjo vale também encolhida. Só a reserva continua a da cápsula aberta.
- A janela que muda de largura arruma no próprio evento.
- (Revogado pelo adendo 2.9.0.) Só o encolher anima, e só a largura da cápsula. As outras abas saem no mesmo quadro, e abrir é na hora. Isto
  substitui, nas Consequências, "encolher anima `flex-grow` e `min-width`", e o abrir deixa de ter movimento.

- A página que encurta puxa a posição para o novo fim. Isso não é subir: a encolhida abria sozinha. A rolagem passa a
  medir do fim curto, e só abre sozinha quando não sobra rolagem além dos 120 px do topo.

**O que se perde.** O abrir animado e o esmaecer das abas. Com eles, algum quadro do caminho tinha um rótulo ilegível.

**Como se prova.** `src/molecules/vidro-vigia.test.ts` simula o `ResizeObserver` e exige o arranjo e a tinta sem um
quadro de espera, encolhida inclusive; `src/vidro.test.tsx` exige que só o encolher tenha transição. A medida no
WebKit está no PR.

## Adendo 2.6.0 (2026-12-24) — a ação que troca de rótulo continua o mesmo botão

**O defeito.** A `TaskBar` usava o rótulo como `key`. De "Guardar" para "Guardando…", o React montava outro botão, e o
foco caía no `body`: quem usa teclado ou leitor de tela perdia o lugar no meio do envio.

**O que a `key` fazia.** Montar um nó novo é o que arma a ação contra o toque duplo (ADR-013, adendo 1.8.1): o rótulo
novo pode ser outra ação, embaixo do dedo que tocou a anterior. Só tirar o rótulo da chave traria o toque duplo de
volta.

**A decisão.** A chave é o lugar (principal ou secundária) com o `type` e o `form`. A cada troca de rótulo o botão
alterna o `data-rearm`, e a folha troca o `animation-name` para `co-acao-rearmando`, com os mesmos quadros: a animação
recomeça no mesmo nó, e os 400 ms sem ponteiro valem como antes. Nenhum estilo injetado.

O `type` e o `form` ficam na chave porque mudam o que o clique faz. Um "Editar" (`button`) que vira "Guardar"
(`submit`) no mesmo nó enviaria o formulário no próprio clique que o trocou.

**O que não muda.** A API é a mesma. A ação ao lado da cápsula continua com o nome como `key` (`GlassTabBar`).

**Como se prova.** `src/vidro.test.tsx`: o foco sobrevive à troca nas duas ações, o atributo alterna só quando o rótulo
muda, os dois `@keyframes` são iguais, e o `type` novo não envia o formulário.

## Adendo 2.9.0 (2026-12-26) — o vidro que não pisca, não se remonta e não corta

O dono pediu, em 2026-12-26, movimento fluido e vidro impecável. A medida da 2.8.1, com o relógio parado e captura lado
a lado com o protótipo, achou os quatro primeiros defeitos abaixo; a revisão independente, os três últimos.

**1. A vigia se remontava à toa.** O `GlassLayer` a desmontava e criava de novo a cada troca de rótulo ou de `solid`:
zerava a direção da rolagem e tirava a reserva da tela no meio do caminho. Agora ela nasce uma vez e recebe `trocou()`,
que observa os rótulos novos, solta os que saíram e mede antes da pintura.

**2. A cápsula saltava.** Abrir era na hora (adendo 2.6.0), e interromper o encolher dava um salto de 211 px a 390 px de
largura e de 999 px a 1440. Agora ela é uma janela: a fileira de abas tem o arranjo da cápsula ABERTA do primeiro ao
último quadro e desliza por baixo do vidro, que a recorta. Nenhum rótulo se espreme, esmaece ou sai da borda, e era por
isso que o adendo 2.6.0 tinha tirado o abrir animado. Este adendo o traz de volta e revoga aquela parte. Interrompida, a
cápsula parte de onde está; com menos movimento, ou com a ação empilhada, muda na hora.

**3. A pílula saltava** 53 px (390) e 250 px (1440) quando a aba mudava no meio da volta, e 159 e 749 px quando o dedo a
pegava. Agora ela parte do ponto do caminho, e a diferença até o dedo some em 160 ms.

**4. O halo se via como caixa, e piscava.** Sobre tom médio, foto e listras, cada ícone com rótulo ficava num azulejo
separado do vidro; na aba ativa, o branco a 92 % abria outro dentro da pílula. Com texto rolando por baixo, a amostra
ligava e desligava o halo forte a cada linha: 8 trocas em 110 px. O limiar do forte somava uma folga de 1,8 vez para o
que a amostra não vê, e por isso ligava até no cinza liso, onde a tinta preta já dá mais de 6:1.

Duas saídas foram montadas e medidas por pixel nos mesmos seis fundos, com a amostra em dia e com a tinta trocada:

| | Pior contraste | Medidas abaixo do piso |
|---|---|---|
| A: halo que segue a letra e o desenho, com os valores do protótipo | 1,0:1 | 134 de 264 |
| A reforçada: nove sombras, até 12 px de desfoque | 1,0:1 | 141 de 264 |
| B: véu contínuo na peça inteira | 4,91:1 | 0 de 1.056, nos dois motores e a 390 e 1440 px |

A variante A não fecha: entre as letras sobra fundo cru, e reforçá-la até perto do piso devolve a mancha em volta de cada item.
**Ficou a variante B.**

- **O véu é um só na peça inteira** (a cápsula, a ação ao lado, a barra de tarefa), com a força do halo comum: 56 % de
  branco ou 62 % de preto. Ele sozinho fecha 4,5:1 sobre qualquer fundo, então o halo forte deixou de existir, e com
  ele o limiar e a piscada. O vidro fica menos transparente que o do protótipo: é o preço do piso.
- **A pílula é quase opaca** (`glass-pill-fill`), porque o destaque é a cor da hora e só passa em 4,5:1 sobre ela. Um
  contorno (`glass-pill-edge`) a mostra quando o fundo tem o tom dela.
- **A aba só acende quando a pílula a cobre**, na troca e no arrasto. Antes, ela acendia no toque e levava um fundo só
  dela enquanto a pílula vinha: o azulejo voltava por cerca de 200 ms. O `aria-current` e o `onChange` não esperam.
- **Nenhum rótulo tem fundo próprio.** Na aba acesa, quem o cobre é a pílula, e ela cresce com a letra: a aba tem 4 px de
  respiro em cima e embaixo, o que só muda a altura com a letra ampliada, e aí o canto dela cai para 12 px. Sem isso, a
  200 %, a quina do rótulo saía da pílula (2,6:1) ou caía no contorno dela (3,2:1). O aperto `halo` do arranjo saiu, porque não há mais esfumado que toque o vizinho.

**5. A cor do vidro dependia do que passava por baixo.** A amostra escolhia branco ou preto pelo fundo, e o véu ia junto.
A revisão independente deste adendo, também em 2026-12-26, mediu o estrago:

- na `TaskBar`, com um botão ou um segmento passando atrás de "Descartar", a peça inteira trocava de lado e o véu ficava
  da cor de "Guardar": 1,38:1 no claro, 1,56:1 e 1,08:1 no escuro. A ação principal sumia;
- rolando 1.500 px devagar, a cápsula invertia de cor e voltava, e a barra de tarefa também, cerca de 220 ms de cada vez.

O véu já fecha o piso em qualquer fundo, então a amostra só trazia o risco. **A tinta e o véu passam a ser sempre os do
tema**, na cápsula, na ação ao lado e na `TaskBar`: preto sobre véu branco no claro, branco sobre véu preto no escuro.
O destaque da aba ativa tem a luminosidade do tema (`glass-accent-l`: 0,49 no claro, 0,645 no escuro). Saem do código a
leitura do fundo, a escolha de tinta, o intervalo, o `data-ink` e a classe `co-glass-layer--sampling`. A vigia continua com
a rolagem, o tamanho e a reserva.

**6. A letra ampliada separava a cápsula da ação.** A 200 %, a cápsula tinha 71 px de altura e a ação ao lado, 60. Agora
as duas têm a altura da maior.

**7. O toque duplo na encolhida trocava de aba.** O primeiro toque abria, e o segundo caía na aba que chegava embaixo do
dedo. Nos 420 ms da abertura, um segundo toque na cápsula não faz nada; a ação ao lado continua valendo.

**O que este adendo revoga da decisão.** O item 3, no halo por item e no forte. O item 4 inteiro. O item 5, na escolha
pelo fundo e nas cores da pílula. O item 9, na espera da amostra: as duas classes de medida continuam.

**Tokens sem uso.** `glass-tint`, `glass-pill`, `pill-on-*-1`, `glass-ink-on-*`, `glass-halo-on-*`,
`glass-halo-strong-on-*` e `glass-accent-on-*` ficam até a próxima versão maior, para não quebrar quem os lê.

**A exceção ao "só `transform` e `opacity`".** A largura da janela de vidro e a da aba atual animam, e é layout a cada
quadro. Escalar a cápsula deformaria o canto e o fio de luz, e recortá-la com `clip-path` cortaria a sombra. A camada
está fora do fluxo e nada do conteúdo se move com ela. O custo, com a CPU do Chromium 4 vezes mais lenta: cerca de 10 ms
de layout somados nos 420 ms, perto do que o encolher já custava. O deslize das abas e a pílula animam só `transform` e
`opacity`.

**Como se prova.** `src/capsula-continua.test.tsx` (as duas pontas, a interrupção, a vigia criada uma vez só),
`src/molecules/vidro-vigia.test.ts` (o rótulo que chega depois, e nenhuma leitura do fundo ao rolar), `src/vidro.test.tsx`
(o véu único, sem ilha por item; o toque duplo) e `src/tokens/contraste.test.ts` (o véu e a pílula sobre qualquer fundo, a todo minuto).

**O que não cobre.** O WebKit do Playwright no Linux diz que aceita `backdrop-filter` e não o pinta, nem numa página
mínima: o contraste nele foi medido sem o desfoque, que é o caso pior, e a aparência do vidro no Safari só se confere
no iPhone.
