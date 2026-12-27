# ADR-034 — A lente na beira do vidro

**Data:** 2026-12-27
**Status:** aceito
**Emenda:** o [ADR-030](030-o-vidro-da-camada-da-base.md), que descreve o vidro sem a lente

## Contexto

O protótipo aprovado tem, no Chromium, uma distorção sutil: junto do contorno da peça de vidro, o fundo se curva, como na
beira de um vidro grosso. O ADR-030 trouxe o vidro sem ela. O dono pediu a distorção em 2026-12-26, com o efeito de vidro
"impecável" e o movimento fluido.

O caminho é um `feDisplacementMap` no `backdrop-filter`. Só o Chromium o pinta. O WebKit e o Gecko aceitam a sintaxe e não
desenham nada diferente.

## Decisão

1. **A lente é um acréscimo, e não outro vidro.** A regra de `.co-glass::before` fica como era. Uma segunda, em
   `.co-glass[data-lens]::before`, põe o filtro na frente do mesmo desfoque. O script só escreve `data-lens` no Chromium,
   então no Safari e no Firefox nem o documento muda.
2. **Só a beira curva.** O mapa tem o tamanho e o canto da peça. Numa faixa de 20 px junto do contorno, cada ponto mostra o
   fundo de um pouco mais para dentro: até 4 px perto do contorno, caindo com o quadrado da distância até zero. Dali para
   dentro o mapa é neutro. No próprio fio do contorno também: o desvio sobe de zero a inteiro entre 0,5 e 2 px dele. O que limita o desvio é o texto que passa por baixo: no contorno ele estica
   `1 / (1 − 2 × desvio ÷ faixa)` vez, que com 4 em 20 dá 1,67. O teto é 1,7. Acima de metade da faixa a curva dobra sobre
   si, e o fundo aparece espelhado.
   Vale para a cápsula, para a ação ao lado e para a `TaskBar`. A pílula não tem lente: ela é quase opaca.
   **Camada de mais de 448 px fica sem lente**: o vidro ali é o de antes. O custo do filtro cresce com a largura, e na barra
   larga tirava quadros da rolagem (os números estão abaixo). O maior celular em pé, de 480 px, cabe no limite. A medida é a
   da camada, e não a da peça: a barra larga que encolhe continua sem lente.
3. **A lente vem antes do desfoque.** O filtro do Chromium copia o fundo ponto a ponto, sem suavizar, e a curva sai em
   degraus. Os 2 px de desfoque que o vidro já tem os alisam. O protótipo fazia ao contrário.
4. **Ela entra e sai pela força, nunca de uma vez.** A força é o atributo `scale` do filtro, de zero ao total, e é **uma só
   para a camada**: a cápsula e a ação entram e saem juntas. Com ela em zero o quadro é igual, pixel a pixel, ao do vidro
   sem filtro, e só ali o `data-lens` liga ou desliga.
   - Enquanto uma peça muda de tamanho (a cápsula que encolhe e abre, a letra que cresce, a tela que gira), sai em 120 ms.
     Volta em 280 ms, depois de 160 ms com a camada **e a página** paradas. As medidas do filtro são frações da peça, e por isso a lente que
     sai se estica com ela, em vez de ficar para trás.
   - **A rolagem não mexe na lente acesa.** A primeira versão a tirava na rolagem rápida, e ela piscava; está na revisão,
     abaixo. A que saiu porque a cápsula mudou de tamanho é que espera a rolagem acabar para voltar.
5. **O mapa se refaz só quando o tamanho ou o canto muda**, com a peça parada e a força em zero. Os oito últimos ficam
   guardados: a cápsula vai e volta entre dois tamanhos, e desenhar o mapa a cada ida custava quadros longos.
6. **O motor se detecta pelo nome.** Procuramos uma prova de capacidade, e não há: `CSS.supports` diz sim nos três
   motores, porque só olha a sintaxe, e um script não lê o pixel do que está atrás de um elemento. A lente liga com
   `CSS.supports` **e** a marca "Chromium" em `navigator.userAgentData`, ou, sem ela (página em `http`), `Chrome/` ou
   `Chromium/` no agente. O Chrome do iPhone se apresenta como `CriOS`, é WebKit, e fica fora. No dia em que outro motor
   pintar o filtro, muda uma função, `curvaOFundo`.
7. **Dispensam a lente** os cinco casos do sólido e quem pediu menos movimento: um fundo que se curva ao passar é movimento
   acrescentado. A folha decide na hora; o script, além disso, nem desenha o mapa. Ele escuta as quatro preferências do
   sistema: desligada uma delas, a lente vem sem esperar a peça mudar de tamanho.
8. **Cabe na CSP de quem usa** (`style-src 'self'`, `img-src 'self' data:`). O mapa é um PNG em `data:`, sem `blob:`. O
   endereço do filtro vai numa variável pelo CSSOM. Nenhum `<style>` e nenhum atributo `style`.
9. **O `<svg>` dos filtros mora no `body`, fora da camada**: a guarda de contraste do Basalto conta cada `svg` de dentro da
   camada como ícone. O id é único por peça e desvia de um que já exista na página. Ao desmontar, saem o `<svg>`, os
   observadores, os relógios e a variável. No servidor nada roda: tudo nasce num efeito.

## O que se descobriu do Chromium

- O `feImage` não dispara `load`. Quem diz que o mapa está pronto é uma `Image` com o mesmo endereço, pelo `decode()`. Antes
  disso a lente não acende.
- O filtro com medidas em fração da peça e o com medidas em px dão o mesmo quadro, a 1x, 2x e 3x.

## A revisão, antes de publicar

A primeira versão (faixa 20, desvio 7) passou por uma revisão de UX independente. Os seis achados se reproduziram:

| O que se via | Medida | O que mudou |
| --- | --- | --- |
| O texto que cruza o contorno vira meia letra | esticava 3,3 vezes; sobrava 17 % da tinta das letras na beira | desvio 4: 1,67 vez, e sobra 67 % |
| A lente piscava ao rolar perto de 1,2 px por ms | apagava 4 vezes em 2 s de velocidade constante, e 4 em cinco empurrões de leitura | a rolagem não a tira mais: zero |
| Girar a tela e voltar a deixava apagada | 393 → 852 → 393: sem lente até a peça mudar de tamanho | o estado é "a camada está parada", conferido a cada mudança |
| A barra larga ganhava a lente ao encolher | **de 501 px em diante, 1440 px incluído**: aberta sem, encolhida com | decide a largura da camada |
| A cápsula e a ação se descasavam ao encolher | uma no total com a outra em zero | uma força só |
| Preferência ligada na carga e desligada depois: a lente não vinha | nos quatro casos | os ouvintes das preferências |

O texto anterior deste ADR dizia que o 1440 px não tinha lente. **Estava errado**: não tinha com a cápsula aberta, e tinha
com ela encolhida. As linhas de 1440 px medidas naquela versão misturavam os dois estados.

Os desvios comparados, com texto de receita passando na beira, nos dois temas, a 3x:

| Faixa, desvio | estica no contorno | tinta das letras que sobra | a curva se vê? |
| --- | --- | --- | --- |
| 20, 7 | 3,33 | 17 % | muito |
| 20, 5 | 2,00 | 55 % | sim |
| **20, 4** | **1,67** | **67 %** | **sim** |
| 20, 3 | 1,43 | 79 % | pouco, na ponta redonda |
| 14, 3 | 1,75 | 88 % | pouco, e só rente ao fio |
| 12, 2,5 | 1,71 | 94 % | quase nada na faixa larga de cor; um pouco na risca fina |

Tirar a lente na rolagem também não compensava. Com ela sempre acesa, a rolagem rápida dá os mesmos 60 quadros por segundo
do vidro sem lente, até com um núcleo só. Entrando e saindo, ela ainda obrigava o compositor a apresentar um quarto a mais
de quadros (72 contra 58 por segundo). Por isso essa parte saiu inteira, em vez de ganhar uma histerese.

### A segunda volta

- **O contorno saía pontilhado** na ponta redonda, sobre risca fina de preto e branco. O pixel do recorte é meio peça e meio
  página, e misturava um fundo que vinha de 4 px para dentro: até 77 em 255 de diferença para o vidro sem lente. Com o
  desvio em zero no fio e inteiro a 2 px, cai para 24 (de 67 para 24 a 2x), sem linha nem halo novo, e o texto na beira fica
  igual (68 % da tinta, contra 67 %). O que sobra é um cotovelo de 1,5 px na faixa de cor, junto do fio, que só se acha
  com a imagem ampliada. Zerar só o primeiro pixel deixava 29; subir em 3 px deixava os mesmos 24, com o cotovelo maior.
- **A volta da lente durante a rolagem custava quadros** com a CPU 4x mais lenta. Agora ela espera a página parar, e entra
  sem perder nenhum (60 por segundo). Sair em quatro degraus, em vez de um valor por quadro, não ganhou nada; não sair, e
  trocar o mapa no fim, também não.

## O que se mediu

Chromium 153 sem tela e **sem GPU**: tudo pintado pela CPU (SwiftShader), com o compositor de GPU emulado, a 3x, tela de
393 px. As versões se intercalam, medianas. O "antes" entra duas vezes, como duas versões: a distância entre as duas é o
ruído, de até 1,6. Quadros por segundo:

| Rolagem | CPU | antes | antes, de novo | 1ª revisão | agora |
| --- | --- | --- | --- | --- | --- |
| lenta, cápsula parada (aberta ou encolhida) | normal, 4x mais lenta, 2 núcleos, 1 núcleo | 60 | 60 | 60 | não refeita |
| rápida | as quatro | 60 | 60 | 60 | não refeita |
| lenta, a cápsula encolhe no caminho (4 voltas) | normal | 59,6 | 59,2 | 57,7 | 59,2 |
| lenta, a cápsula abre no caminho (4 voltas) | normal | 59,2 | 57,6 | 58,4 | 58,4 |
| lenta, a cápsula encolhe no caminho (14 voltas) | 4x mais lenta | 52,8 | 52,9 | 52,5 | **52,8** |
| lenta, a cápsula abre no caminho (14 voltas) | 4x mais lenta | 53,0 | 53,5 | 51,5 | **52,3** |

- **A lente acesa não custa quadro na rolagem**, e isso não mudou: nada roda por quadro com ela parada. Por isso as duas
  primeiras linhas não foram refeitas.
- **Com a cápsula mudando de tamanho, a diferença fica no ruído.** Uma volta varia de 45 a 58 quadros por segundo com a CPU
  4x mais lenta, e por isso são 14, de duas rodadas (a primeira ainda sem o conserto do contorno, que só muda o mapa). As
  duas não concordam na abertura da cápsula: 53,5 contra 53,0 na primeira, e 51,2 contra 53,5 na segunda.
- **A largura é o que pesa.** Medido na primeira versão, com a lente em qualquer largura: em 1440 px a rolagem lenta caía de
  33 para 9 quadros por segundo. Por largura da cápsula, sem → com lente: 222 px, 58 → 51; 412 px, 56 → 48; 572 px,
  58 → 38; 1222 px, 58 → 10. Na tela de 480 px, a mais larga com lente, a rolagem fica em 60 com a CPU 4x mais lenta.
- **Contraste**, pixel a pixel, nos dois temas, com a letra a 100 % e a 200 %: o pior rótulo tem 4,96:1 e o pior ícone
  4,61:1, antes e depois. Nada abaixo do piso.
- **O miolo não anda.** A mais de 20 px do contorno, a captura é igual, pixel a pixel; fora da peça também. Na beira, a
  maior diferença é de 60 em 255 (era 103 com desvio 7).
- **No WebKit e na tela de 1440 px**, a captura de antes e a de depois são iguais.

## Consequências

- `scripts/varrer-csp.mjs` ganha uma exceção exata: o nome do espaço do SVG, que o `createElementNS` exige, não é uma URL
  que se busca. Qualquer coisa a mais nele continua sendo achado.
- Quem mede a tela parada (a guarda do Basalto observa o documento inteiro) vê a lente entrar: cerca de meio segundo a mais
  até a tela assentar, no Chromium.

## Como se prova

`src/molecules/vidro-lente.test.ts`: o mapa ponto por ponto (miolo neutro, beira para dentro, sem quina), a tabela de
navegadores, a entrada e a saída sem salto, o mapa refeito só quando a forma muda, os ids, a limpeza e a CSP.
`src/csp.test.tsx`: a exceção da varredura, com iscas. A história "Cápsula · a lente na beira" mostra o efeito.

## O que não cobre

- **Um aparelho de verdade.** Não havia GPU nem telefone na medição. Num aparelho o filtro roda na GPU, e o custo pode ser
  menor ou maior que o da tabela. Falta rolar a tela num Android modesto.
- **O iPhone.** O WebKit só aplica esse filtro ao próprio conteúdo de um elemento, e não ao que está atrás dele. Curvar o
  fundo ali pede uma cópia viva da página por baixo da barra, que o protótipo ensaiou. Ela ficou fora da biblioteca até ser
  testada num iPhone.
- **Tela com gama larga (P3).** O mapa é uma imagem, e o navegador pode converter a cor dela. O neutro é cinza e não muda; a
  curva pode sair um pouco mais fraca.
