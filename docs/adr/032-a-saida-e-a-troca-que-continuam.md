# ADR-032 — A saída e a troca que continuam de onde estão

**Data:** 2026-12-26
**Status:** aceito
**Emenda:** o [ADR-020](020-a-folha-de-altura-cheia.md) (`Deck`) e o [ADR-025](025-o-prato-o-cartao-o-aviso-e-o-esqueleto.md) (`Toast`), só no movimento

## Contexto

O dono pediu, em 2026-12-26, movimento fluido. A medida da 2.8.1, com o relógio das animações parado no meio do
caminho (Chromium e WebKit, 390 e 1440 px), achou quatro cortes:

| Gesto | O que a 2.8.1 fazia |
|---|---|
| fechar a folha, ou o véu dela | sumia no mesmo quadro, também no meio da entrada |
| fechar o aviso passageiro | sumia no mesmo quadro |
| trocar o card do `Deck` | corte seco entre um card e o outro |
| soltar o card além do limiar | o card sumia de onde o dedo o deixou, e o outro aparecia no centro |

A causa é uma só: quem consome desmonta a peça, e o React tira o nó na hora. A entrada da folha também não era o
caminho da saída: subia 16 px esmaecendo, e não do rodapé.

## Decisão

1. **A API não muda.** `open` continua dizendo se a peça está aberta. Fechada, ela sai da árvore do React na hora: o
   foco volta a quem abriu, as barras de baixo se rearmam (ADR-013) e o leitor de tela já não a acha.
2. **O que anda até fora é um fantasma**, só para o olho. Na folha é o próprio nó, devolvido ao lugar antes da
   pintura seguinte; no aviso é uma cópia, porque a região viva fica. O fantasma é `inert` e `aria-hidden`, perde o
   papel de diálogo, não recebe toque e se remove no fim. O toque que o atravessa para num escudo transparente, ao lado
   dele e com o mesmo fim: sem ele, o segundo toque de um toque duplo no "×" acionava o botão que estava atrás. O escudo
   não toma o foco, e sai na hora se a folha volta.
3. **As duas pontas são a mesma.** A folha sobe do rodapé e desce até ele. O aviso sobe 16 px e desce 16 px. O véu
   clareia e escurece com a folha.
4. **Interrompida, a peça parte de onde a tela a mostra.** O estilo computado é lido antes de a animação velha ser
   desfeita. Fechada no meio da entrada, a folha desce dali; reaberta no meio da saída, sobe dali.
5. **No `Deck`, os dois cards andam juntos**, com 12 px de vão. O que sai continua `hidden` e só volta à vista pelo
   caminho. Solto além do limiar, segue de onde o dedo o deixou, com o giro; pego no meio da troca, segue o dedo.
   Numa troca nova com um card ainda saindo, a fileira anda inteira: os três na mesma distância, duração e curva. Antes,
   dois toques a 60 ms punham um card sobre o outro em até 126 px.
6. **Só `transform` e `opacity`, com os tokens da casa**: `slow` com `settle` ao entrar, `base` com `exit` ao sair.
7. **O foco entra sem rolar a página** (`preventScroll`): ele vai para a folha enquanto ela ainda está embaixo da tela, e
   um navegador que rola até o alvo move o que está atrás. Medido com a folha na moldura (`position="absolute"`): sem isso
   a página pulava até 549 px no Chromium e 173 no WebKit. Na tela inteira (`fixed`) nenhum dos dois a movia. Só o corpo
   da folha rola, o mínimo para o `Field` inteiro ficar à vista: rótulo, dica, erro e os 4 px do anel de foco. Num campo
   mais alto que o corpo, quem aparece é o controle com o anel. O corpo tem os mesmos 4 px de `scroll-padding`, para o
   Tab. Em `inline`, no fluxo, continua como era.
8. **Com menos movimento ninguém anda**: a peça esmaece em 120 ms (`--co-duration-reduced`).
9. **Nenhum estilo injetado** (ADR-024): `element.animate()`, atributo e classe.

O aviso `position="static"` não tem saída: ele está no fluxo, e a cópia empurraria a página.

## Consequências

- Durante a saída (260 ms) o texto da folha ou do aviso ainda está no documento, fora do alcance do leitor de tela. Um
  teste de navegador que procure por texto, e não por papel, pode achar os dois: procure por papel, ou espere a saída.
- Sem layout (happy-dom, jsdom) não há fantasma: os testes de quem consome veem a peça sair na hora, como antes.
- Quem mede a tela parada espera as animações acabarem, como já fazia com a entrada.

## Como se prova

`src/movimento-continuo.test.tsx`, com layout e relógio simulados (`src/test/relogio.ts`): o fantasma sem papel, sem
foco e sem toque, que some no fim; a retomada de onde está; o modo estrito; o movimento reduzido; a troca e a volta do
`Deck`. O salto em pixel, medido no Chromium e no WebKit a 390 e 1440 px, é 0 em cada gesto da tabela acima (no
máximo 0,1 px na folha do WebKit), com nenhum resto no documento e nenhum erro de console sob a CSP estrita.

## O que não cobre

- O WebKit do Playwright não é o Safari do iPhone. A fluidez no aparelho é conferida nele.
- O teclado do iPhone. Com `preventScroll` a página não rola atrás do campo, mas quem abre o teclado e decide o quanto a
  tela sobe é o iOS, e isso só se vê no aparelho.
- Com a folha na moldura e o foco num campo que nasce abaixo da tela, o WebKit ainda rola a página até o cursor (162 px
  na medida), mesmo com `preventScroll`: é o recorte `overflow: clip` da camada, e trocá-lo faz a moldura rolar.
- O Tab até um campo cortado pelo recorte do corpo, no WebKit. Ele rola até a linha do texto, e não até a moldura: o anel
  fica com até 12 px fora (15,8 px na 2.8.1), e um campo já à vista a 1 px da borda perde até 3,7 px do anel, como antes.
  No Chromium o anel aparece inteiro nos dois casos.
- A `Sheet` `inline` e a troca de painel das `Tabs` continuam sem movimento.
