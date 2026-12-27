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
   fundo de um pouco mais para dentro: 7 px no próprio contorno, caindo com o quadrado da distância até zero. Dali para
   dentro o mapa é neutro. O desvio fica abaixo de metade da faixa de propósito: a partir daí a curva dobra sobre si, e o
   fundo aparece espelhado, em manchas soltas na beira e com o texto virando barras. Foi o que se viu com 14 px em 16.
   Vale para a cápsula, para a ação ao lado e para a `TaskBar`. A pílula não tem lente: ela é quase opaca.
   **Camada com peça de mais de 400 px fica sem lente**: o vidro ali é o de antes. O custo do filtro cresce com a largura,
   e na barra larga tirava quadros da rolagem (os números estão abaixo). As barras de um celular em pé cabem no limite. A
   regra vale para a camada inteira, porque uma peça com lente ao lado de outra sem ela pareceria defeito.
3. **A lente vem antes do desfoque.** O filtro do Chromium copia o fundo ponto a ponto, sem suavizar, e a curva sai em
   degraus. Os 2 px de desfoque que o vidro já tem os alisam. O protótipo fazia ao contrário.
4. **Ela entra e sai pela força, nunca de uma vez.** A força é o atributo `scale` do filtro, de zero ao total. Com ela em
   zero o quadro é igual, pixel a pixel, ao do vidro sem filtro, e só ali o `data-lens` liga ou desliga.
   - Na rolagem acima de 1,2 px por ms, sai em 120 ms. Volta em 280 ms, depois de 160 ms sem rolagem rápida. Um salto só,
     como a tela nova que volta ao topo, não conta.
   - Enquanto a peça muda de tamanho (a cápsula que encolhe e abre, a letra que cresce), sai do mesmo jeito. As medidas do
     filtro são frações da peça, e por isso a lente que sai se estica com ela, em vez de ficar para trás.
5. **O mapa se refaz só quando o tamanho ou o canto muda**, com a peça parada e a força em zero. Os oito últimos ficam
   guardados: a cápsula vai e volta entre dois tamanhos, e desenhar o mapa a cada ida custava quadros longos.
6. **O motor se detecta pelo nome.** Procuramos uma prova de capacidade, e não há: `CSS.supports` diz sim nos três
   motores, porque só olha a sintaxe, e um script não lê o pixel do que está atrás de um elemento. A lente liga com
   `CSS.supports` **e** a marca "Chromium" em `navigator.userAgentData`, ou, sem ela (página em `http`), `Chrome/` ou
   `Chromium/` no agente. O Chrome do iPhone se apresenta como `CriOS`, é WebKit, e fica fora. No dia em que outro motor
   pintar o filtro, muda uma função, `curvaOFundo`.
7. **Dispensam a lente** os cinco casos do sólido e quem pediu menos movimento: um fundo que se curva ao passar é movimento
   acrescentado. A folha decide na hora; o script, além disso, nem desenha o mapa.
8. **Cabe na CSP de quem usa** (`style-src 'self'`, `img-src 'self' data:`). O mapa é um PNG em `data:`, sem `blob:`. O
   endereço do filtro vai numa variável pelo CSSOM. Nenhum `<style>` e nenhum atributo `style`.
9. **O `<svg>` dos filtros mora no `body`, fora da camada**: a guarda de contraste do Basalto conta cada `svg` de dentro da
   camada como ícone. O id é único por peça e desvia de um que já exista na página. Ao desmontar, saem o `<svg>`, os
   observadores, os relógios e a variável. No servidor nada roda: tudo nasce num efeito.

## O que se descobriu do Chromium

- O `feImage` não dispara `load`. Quem diz que o mapa está pronto é uma `Image` com o mesmo endereço, pelo `decode()`. Antes
  disso a lente não acende.
- O filtro com medidas em fração da peça e o com medidas em px dão o mesmo quadro, a 1x, 2x e 3x.

## O que se mediu

Chromium 153 sem tela e **sem GPU**: tudo pintado pela CPU (SwiftShader), com o compositor por software e com o de GPU
emulado. Antes e depois intercalados, seis voltas de cada, medianas. Quadros por segundo, antes → depois:

| Tela, CPU, compositor | rolagem lenta | rolagem rápida | cápsula encolhe | troca de aba |
| --- | --- | --- | --- | --- |
| 393 px, 4x mais lenta, software | 59,2 → 57,7 | 60 → 60 | 60 → 59,3 | 57,2 → 60 |
| 393 px, normal, GPU emulada | 57,6 → 56,8 | 60 → 57,9 | 59,3 → 58,6 | 60 → 60 |
| 393 px, 4x mais lenta, GPU emulada | 48,8 → 46,6 | 60 → 60 | 47,3 → 45,7 | 56,4 → 56,5 |
| 1440 px, 4x mais lenta, software | 60 → 57,6 | 60 → 60 | 58,5 → 58,6 | 57,2 → 58,1 |
| 1440 px, normal, GPU emulada | 38,4 → 40 | 60 → 60 | 57,8 → 58,5 | 60 → 60 |

- **No celular a lente custa um pouco.** Na pior linha, a rolagem lenta perde de 1 a 5 quadros por segundo, conforme a
  bateria, e os quadros longos vão de 12 para 14. O 1440 px não tem lente: a diferença dele é o ruído da medida.
- **A largura é o que pesa.** Com a lente em qualquer largura, a rolagem lenta em 1440 px caía de 33 para 9 quadros por
  segundo. Por largura da cápsula, sem → com lente: 222 px, 58 → 51; 412 px, 56 → 48; 572 px, 58 → 38; 1222 px, 58 → 10.
  Tirar a lente só durante a rolagem não resolveu: com quadros tão longos, ela saía e voltava entre um e outro.
- **Contraste**, pixel a pixel, nos dois temas, com a letra a 100 % e a 200 %: o pior rótulo tem 4,96:1 e o pior ícone
  4,57:1, antes e depois. Nada abaixo do piso.
- **O miolo não anda.** A mais de 20 px do contorno, a maior diferença é de 1 em 255; fora da peça, zero. Na beira, até 107.
- **No WebKit e na barra larga**, a captura de antes e a de depois são iguais.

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

- **Um aparelho de verdade.** Não havia GPU nem telefone na medição. Num aparelho o filtro roda na GPU, e o custo pode ser menor ou maior que o
  da tabela. Falta rolar a tela num Android modesto.
- **O iPhone.** O WebKit só aplica esse filtro ao próprio conteúdo de um elemento, e não ao que está atrás dele. Curvar o
  fundo ali pede uma cópia viva da página por baixo da barra, que o protótipo ensaiou. Ela ficou fora da biblioteca até ser
  testada num iPhone.
- **Tela com gama larga (P3).** O mapa é uma imagem, e o navegador pode converter a cor dela. O neutro é cinza e não muda; a
  curva pode sair um pouco mais fraca.
