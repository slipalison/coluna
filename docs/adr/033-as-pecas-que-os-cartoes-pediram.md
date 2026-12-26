# ADR-033 — As peças que os cartões da F4 pediram

**Data:** 2026-12-26
**Status:** aceito
**Emenda:** o [ADR-010](010-o-grupo-amarra-rotulo-nota-e-erro.md), no recuo do rótulo do grupo
**Cartões:** slipalison/basalto#204, #206, #207, #211, #213, #219, #223, #224 e #242

## Contexto

Os cartões do Basalto foram registrando em "Falta na Coluna" o que a 2.8.1 não tinha, e o app contornou com CSS próprio ou
ficou sem. Esta decisão junta as peças pequenas. Todas entram por prop nova ou componente novo: quem usa a 2.8.1 e não mexe
em nada vê o mesmo desenho.

## Decisão

1. **A espera longa gira.** `Activity` é o anel na cor do texto, e não para enquanto existir. O `Skeleton` continua
   parando em 4,2 s: ele guarda o lugar, e o giro diz que o trabalho segue. Com menos movimento, o anel esmaece e volta em
   vez de girar; parado de vez, ele diria que travou.
2. **A linha de estado reserva o lugar.** `StatusLine` recebe em `reserve` cada frase que pode dizer. Elas ocupam a mesma
   célula, invisíveis e fora do leitor de tela, e a mais alta dá a altura na largura que houver. Medir o DOM daria o mesmo
   resultado um quadro depois.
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
   em 3:1.
