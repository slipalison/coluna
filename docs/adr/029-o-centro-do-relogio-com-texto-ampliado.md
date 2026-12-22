# ADR-029 — O centro do relógio do dia com o texto ampliado

**Data:** 2026-12-22
**Status:** aceito

## Contexto

Com só o texto a 200 % a 320 px, as linhas do centro do `DayDial` caíam sobre os arcos, umas sobre as outras e para
fora da figura (WCAG 1.4.4). A revisão do ADR-028 registrou o defeito como aberto. O miolo de um anel de 240 px tem
cerca de 114 px de diâmetro, e o número do meio a 200 % não cabe nele.

## Decisão

- A figura é um contêiner (`container-type: inline-size`), e o anel ganha o seu próprio quadrado (`__dial`).
- Abaixo do limite de largura (ver a emenda), as linhas do centro deixam de ser absolutas e seguem o anel, e a figura fica mais alta.
  As quatro horas passam para o miolo, que ficou livre, no lugar das quatro marcas, porque a 200 % elas encostavam
  nos arcos.
- A consulta é em `em` de propósito: quando o texto cresce, a mesma largura em px tem menos letras. O menor relógio a
  100 % (240 px) entra no modo de baixo (ver a emenda).
- Só CSS de arquivo, sem medir em script e sem estilo injetado (ADR-024).

## O que não cobre

- Uma ampliação que dobre cada linha sem mexer na letra herdada pela figura não aciona a consulta.
- Acima do limiar, o desenho é o de antes (ver a emenda).

## Como se prova

`src/rotina.test.tsx` prova a estrutura e as regras da consulta, e a história "Texto a 200 %, a 320 px" mostra o modo.
O happy-dom não faz layout: a medida (320, 390 e 1440 px, 100 % e 200 %) foi feita no Chromium, fora da suíte, e está
no PR.

## Emenda (2026-12-22): o relógio estreito a 100 %

As capturas da figura de 240 px a 100 % mostraram o centro de três linhas sobre os arcos e as marcas das horas
cortando o texto. A conferência de antes, por amostras na caixa do texto, tinha visto o encontro e o tratado como
folga. Agora a medida compara a tinta do texto com a dos arcos, discos, hexágonos e marcas, com 1 px de folga, de 240
a 360 px: há toque até 270 px, e nenhum de 280 px em diante.

- A consulta passa a `(max-width: 279px) or (max-width: 17.4em)`. O px é o limite medido a 100 %; o `em` o leva junto
  quando o texto cresce. Os `13em` de antes deixavam um buraco: o relógio de 310 px ficaria com o centro dentro do anel
  até o texto passar de 140 %.
- Isso muda o desenho a 100 % abaixo de 280 px, o que a decisão de cima dizia não acontecer. A partir de 280 px nada
  muda.
- O limite em `em` segue a letra que a figura herda. Com 16 px são 278 px; com 18 px seriam 313 px, e o relógio de
  310 px (uma aba no celular de 390 px) passaria ao modo de baixo.
