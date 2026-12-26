# ADR-031 — O aviso de atenção e o de falha

**Data:** 2026-12-26
**Status:** aceito
**Emenda:** o [ADR-003](003-fronteira-do-sistema.md), na recusa "`Notice` não tem variante de erro"
**Cartões:** slipalison/basalto#207, #211 e #242

## Contexto

O ADR-003 recusou um tom de erro no `Notice` por uma boa razão: o aviso informa e nunca bloqueia, e o vermelho não
repreende quem comeu mais do que planejou. A recusa cobria a pessoa, e acabou cobrindo a máquina. Sem outro tom, o app
escreveu "Não deu para guardar" e "O servidor não respondeu" no `status`: verde, com o "i" de informação. Quem bate o olho
lê que deu certo. Três cartões do Basalto pediram o tom.

## Decisão

1. **Dois tons novos, da operação e não da pessoa.** `attention` é o que pede cuidado e não impede ("Sem sinal");
   `error` é a operação que não aconteceu ("Não deu para guardar"). O número fora do que a literatura sustenta continua
   no `accent`, e a entrada sem significado continua no `Field`.
2. **Três sinais.** O ícone tem desenho próprio (o "i", o triângulo, o "!" no círculo), o leitor de tela diz a palavra
   antes do texto ("Atenção", "Falha"; `toneLabel` a troca ou a tira) e o fundo é o lavado do estado. Tirada a cor, os três
   sentidos ainda se separam.
3. **`size="body"`** para o aviso que é o conteúdo da tela: título e texto com a letra de corpo. A nota de 14 px continua
   sendo o padrão.
4. **`action`** é o lugar do "Tentar de novo". Com ela, a região viva passa a ser só o texto: um botão dentro do
   `role="status"` seria lido junto da falha.
5. **A linha para em 52ch, no próprio texto**, menos de 80 caracteres em qualquer tom e tamanho. O `ch` é a largura do
   "0", maior que a da letra média: medida no navegador, a 1440 px, a linha mais cheia tem 73 caracteres na nota de 14 px
   e no corpo de 17 px. O primeiro desenho punha 64ch no contêiner, onde o `ch` é o da letra herdada, e a linha chegava a
   101 caracteres na nota e a 83 no corpo.

## O que não muda

`accent` e `status` sem `size` nem `action` têm a árvore da 2.8.1. O aviso continua sem botão de fechar, e a região
continua educada (`polite`): a falha não corta a fala do leitor de tela.

## Como se prova

`src/aviso-com-tom.test.tsx` (ícones, palavra, nome da região, ação fora dela, axe) e `src/tokens/contraste.test.ts` (o
texto a 4,5:1 e o limite do botão e o foco a 3:1 sobre os três lavados).
