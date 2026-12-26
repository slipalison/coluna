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
