# ADR-029 — O centro do relógio do dia com o texto ampliado

**Data:** 2026-12-22
**Status:** aceito

## Contexto

Com só o texto a 200 % a 320 px, as linhas do centro do `DayDial` caíam sobre os arcos, umas sobre as outras e para
fora da figura (WCAG 1.4.4). A revisão do ADR-028 registrou o defeito como aberto. O miolo de um anel de 240 px tem
cerca de 114 px de diâmetro, e o número do meio a 200 % não cabe nele.

## Decisão

- A figura é um contêiner (`container-type: inline-size`), e o anel ganha o seu próprio quadrado (`__dial`).
- Abaixo de `13em` de largura, as linhas do centro deixam de ser absolutas e seguem o anel, e a figura fica mais alta.
  As quatro horas passam para o miolo, que ficou livre, no lugar das quatro marcas, porque a 200 % elas encostavam
  nos arcos.
- A consulta é em `em` de propósito: quando o texto cresce, a mesma largura em px tem menos letras. O menor relógio a
  100 % (240 px, letra de 17 px) tem 14 em, e o desenho não muda.
- Só CSS de arquivo, sem medir em script e sem estilo injetado (ADR-024).

## O que não cobre

- Uma ampliação que dobre cada linha sem mexer na letra herdada pela figura não aciona a consulta.
- Entre 100 % e o limiar, o desenho é o de antes.

## Como se prova

`src/rotina.test.tsx` prova a estrutura e as regras da consulta, e a história "Texto a 200 %, a 320 px" mostra o modo.
O happy-dom não faz layout: a medida (320, 390 e 1440 px, 100 % e 200 %) foi feita no Chromium, fora da suíte, e está
no PR.
