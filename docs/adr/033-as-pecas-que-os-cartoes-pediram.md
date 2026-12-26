# ADR-033 — As peças que os cartões da F4 pediram

**Data:** 2026-12-26
**Status:** aceito
**Emenda:** o [ADR-010](010-o-grupo-amarra-rotulo-nota-e-erro.md), no recuo do rótulo do grupo
**Cartões:** slipalison/basalto#204, #206, #207, #211, #213, #219, #223, #224 e #242

## Contexto

Os cartões do Basalto foram registrando em "Falta na Coluna" o que a 2.8.1 não tinha, e o app contornou com CSS próprio ou
ficou sem. Esta decisão junta as peças pequenas. Todas entram por prop nova ou componente novo, e nenhuma prop antiga muda de
sentido. O desenho de quem não mexe em nada muda em quatro lugares, medidos em "O que muda para quem não mexe em nada".

## Decisão

1. **A espera longa gira.** `Activity` é o anel na cor do texto, e não para enquanto existir. O `Skeleton` continua
   parando em 4,2 s: ele guarda o lugar, e o giro diz que o trabalho segue. Com menos movimento, o anel esmaece e volta em
   vez de girar; parado de vez, ele diria que travou. Nas cores do sistema, a borda transparente do anel ganha cor e o giro
   deixaria de se perceber; ali uma máscara abre o mesmo quarto.
2. **A linha de estado reserva o lugar.** `StatusLine` recebe em `reserve` cada frase que pode dizer. Elas ocupam a mesma
   célula, invisíveis e fora do leitor de tela, e a mais alta dá a altura na largura que houver. Medir o DOM daria o mesmo
   resultado um quadro depois. **A ação não é reservada:** quando a falha traz o "Tentar de novo", o que vem depois desce 52 px
   (48 com ponteiro fino). Guardado o tempo inteiro, esse lugar somaria 52 px vazios debaixo de "Rascunho guardado", que é o
   que a linha diz quase sempre. Onde nada pode descer, a linha vai por último ou a ação vai para a barra da tela.
3. **A linha ocupada guarda o foco.** `busy` na `ListRow` põe o giro, sai `aria-busy` e ignora o segundo toque, sem
   `disabled`, que derrubaria o foco. O texto ("Saindo…") é de quem usa.
4. **O interruptor não se mexe ao virar.** O lugar do estado tem a largura do maior dos dois textos. Era a única mudança de
   largura numa linha que se toca. Apertado (letra no dobro a 320 px), o estado e o trilho descem juntos; antes o rótulo
   quebrava em sílabas. `describedBy` soma um texto de fora à nota.
5. **A escolha grande.** `ChoiceCard` é uma opção de rádio com caixa própria: hexágono, nome e frase, ou o número grande.
   Mora no `RadioGroup`, que já dá o Tab único e as setas, com `layout="cards"` ou `layout="tiles"`. Marcada, muda o
   contorno, o fundo e o visto; nenhum tamanho muda. A marca é redonda, como o [ADR-007](007-a-marca-de-escolha-diz-quantas.md)
   manda. O protótipo a desenha em hexágono; trocar é decisão do dono, e vale para a `ListRow` também.
6. **Uma borda por formulário.** `align="edge"` no `Group` e no `RadioGroup` põe o rótulo, a nota e o erro na borda onde o
   `Field` põe os dele. O recuo de 4 px continua sendo o padrão, para a tela de listas.
7. **`size="lg"` no `SegmentedControl`**: as opções a 17 px, e a conta das fileiras acompanha a letra. O contorno já passava
   em 3:1. A última fileira se enche: com três opções numa tela de 320 px, a terceira tem a largura inteira.
8. **O cabeçalho do fluxo e o da tarefa.** Com `top`, o voltar sobe para a linha do progresso, e o título começa na borda da
   coluna. `align="edge"` tira o recuo de 4 px, `subtitleSize="body"` dá letra de leitura à frase de apoio, e
   `back.variant="surface"` dá fundo ao voltar. O título e a seta passam a dividir a primeira linha; antes, com o título de
   uma linha, os dois não tinham o mesmo meio. Preso e tingido pela hora, o fundo é um retângulo opaco e o lavado fica por
   cima, com o canto redondo dele: no próprio fundo, o canto deixava ver o que rola.
9. **A barra de ação do computador é o cabeçalho.** `secondaryAction` e `sticky` fazem dele o par "Descartar | Guardar"
   sempre à mão, como o protótipo, com os 16 px da `TaskBar` entre os dois, nos dois eixos. No celular, a barra continua sendo a `TaskBar`: uma segunda peça de vidro no
   computador, longe do polegar, não teria motivo.
10. **`SummaryBand` prende o número no topo.** Ela e o cabeçalho preso medem a própria altura e a escrevem no pai, pelo
    CSSOM. Com isso, o foco pelo Tab não para debaixo deles, e a peça que passar de 35% da janela deixa de ficar presa.
    O que rola se esfuma embaixo dela, como embaixo do cabeçalho.
11. **A conta passo a passo.** `numbered` no `Reckoning` é uma lista ordenada com o número no hexágono; `size="body"` põe a
    parcela a 17 px. O número da direita desce inteiro quando a palavra mais longa do rótulo não cabe com ele, como a
    `MacroBar` já fazia desde a 2.8.1. O hexágono fica na primeira linha do rótulo.
12. **Os três macros que não cabem descem.** `wrap` na `Grid`: `columns` passa a ser o máximo por fileira, e a coluna que não
    cabe inteira desce. A 248 e a 272 px, "Carboidrato" fica inteiro com a letra normal e no dobro; na grade de hoje ele
    quebra em duas e três linhas. A saída mora na grade, e não na `MacroBar`, porque a mesma regra na peça a faria passar da
    coluna em quem a usa hoje numa grade de trilhas fixas. Lá nada muda.
13. **Os lugares que faltavam.** `footerLayout="stack"` no `Sheet` dá a cada botão do rodapé a largura da folha, com 16 px
    entre eles;
    `meals` e `badges` no `RecipeCard` dizem em que refeições a receita está e o que ela é, em texto, sem virar outro alvo
    dentro do cartão. Os ícones `sliders-horizontal` e `list-filter` entram no conjunto.

## O que muda para quem não mexe em nada

Medido contra a 2.8.1, em Chromium e WebKit, a 320, 390 e 1440 px:

| Peça | Antes | Depois |
|---|---|---|
| `ScreenHeader` com `back`, sem sobrancelha nem subtítulo | o título a 16,7 px do topo | 8,3 px no toque; 1 px acima do que era com ponteiro fino |
| O mesmo, com subtítulo | o título a 0 px do topo, cabeçalho de 126,8 px | 8,3 px e 135,1 px no toque; 1 px com ponteiro fino |
| `Switch` ligado | o estado ocupa 42 px | 63 px, a largura de "Desligado": o texto perde 21 px, e um rótulo longo pode ganhar uma linha |
| `Reckoning` com um valor longo | o rótulo quebra no meio da palavra | o valor desce: a 320 px, a linha vai de 39 para 78 px |
| `RecipeCard` | o alvo do link mede 43 px | 44 px |

No DOM, o estado e o trilho do `Switch` passam a morar num `span` (`.co-switch__control`), e o número da conta ganhou uma
classe. `Group`, `SegmentedControl`, `ScreenHeader`, `Sheet`, `Grid` e `RecipeCard` têm a árvore da 2.8.1. A `MacroBar` mede
igual nos três layouts, em oito contêineres e com a letra no dobro.

## Como se prova

`src/espera-e-estado.test.tsx`, `src/linha-e-interruptor.test.tsx`, `src/escolha-grande.test.tsx`,
`src/cabecalho-e-conta.test.tsx` e `src/folha-e-cartao.test.tsx`: papel, nome, teclado, axe, e a forma antiga sem as props.
A CSP, a letra e a classe externa entram nos testes de tabela que já existiam.
