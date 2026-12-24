# ADR-007 — A marca de escolha diz quantas

Data: 2026-09-18
Situação: aceita

## Contexto

O [ADR-004](004-raio-conteiner-e-conteudo.md) decidiu que o raio depende do
papel do elemento: contêiner arredonda, conteúdo é reto. E listou, entre os
elementos de conteúdo, a **marca de escolha** — por isso o quadrado do
`ListRow` com `mark`.

A regra é boa e continua boa. Mas ela foi escrita sobre uma pergunta — "este
elemento segura outra coisa?" — e a marca de escolha responde a uma segunda
pergunta que o ADR-004 não fazia: **quantas a pessoa pode marcar.**

Toda pessoa que já usou um telefone traz essa resposta pronta, e ela não vem
de nenhum sistema de design: redondo é escolha uma, quadrado é marque quantas
quiser. iOS, Android, formulário de papel, prova de múltipla escolha. É uma
das poucas convenções visuais que atravessam plataforma.

O `ListRow` com `mark` emitia `role="radio"` — escolha uma — e desenhava um
quadrado. Para quem usa leitor de tela, a tela dizia "escolha uma". Para quem
enxerga, dizia "marque quantas quiser". As duas leituras discordavam, e a
discordância só aparecia quando alguém abria a tela e olhava: nenhum teste
pegava, porque a semântica estava certa.

O caso que forçou a decisão foi o onboarding do Basalto, onde a pergunta é
sobre o próprio corpo e tem exatamente duas respostas. Ler "marque quantas
quiser" ali não é imprecisão de estilo: é a pessoa não entender a pergunta.

## Decisão

A forma da marca de escolha **carrega a informação de cardinalidade**, e por
isso ela é a exceção — escrita, única e fechada — ao "conteúdo é reto":

- **Escolha uma** (`mark="single"`, ou o `mark` booleano): marca **redonda**,
  `--co-radius-pill`, e `role="radio"`.
- **Marque quantas quiser** (`mark="multiple"`): marca **quadrada**,
  `--co-radius-content`, e `role="checkbox"`.

A mesma decisão produz o `role` e o raio. Elas saem da mesma expressão no
componente de propósito: `radio` com marca quadrada é um estado que não deve
ser construível.

`mark={true}` continua querendo dizer escolha única — era o `role` que ele já
entregava. O que mudou foi a forma passar a concordar com o papel.

## Por que isto não abre a porta para outras exceções

O critério que sustenta esta é verificável, e quase nada passa nele: **a forma
é a única portadora de uma informação que a pessoa precisa ter antes de agir.**

Não é "fica melhor assim". O ponto de macro continua quadrado, a ripa continua
reta, o fio continua reto — a forma deles é textura, e textura é exatamente o
que o ADR-004 protege. Uma proposta futura de arredondar conteúdo tem de
mostrar que informação a curva carrega, e que ela se perde sem a curva.

É a mesma família do [ADR-005](005-cor-nunca-sozinha.md): lá, a cor não pode
ser o único portador de um significado; aqui, a forma não pode contradizer o
significado que o `role` já declara.

## Consequências

**O que ganha.** A tela passa a dizer a mesma coisa a quem enxerga e a quem
escuta. E o sistema ganha o `checkbox`, que ele não tinha: antes, marcar
várias coisas numa lista não tinha componente — quem precisasse ia inventar
um, fora do sistema.

**O que custa.** O ADR-004 deixa de ser lido de uma vez só: quem for decidir
um raio agora tem duas páginas para ler, não uma. O antídoto é o critério
acima, que é estreito de propósito.

**Para quem consome.** Não quebra API: `mark` booleano continua compilando e
continua sendo escolha única. Quebra APARÊNCIA — quem já usava `mark` vê a
marca virar redonda. Se a lista era de marcar várias (e estava com o `role`
errado junto), a correção é `mark="multiple"`, que devolve o quadrado e ainda
conserta o que o leitor de tela anunciava.

## Adendo 2.8.0 (2026-12-24) — a opção indisponível diz o motivo

"Pôr num espaço" (slipalison/basalto#216) lista as refeições, e a que já tem a receita não pode ser escolhida. A
`ListRow` não tinha como dizer isso: ou a linha sumia, ou o app a deixava escolhível e recusava depois.

**A `ListRow` ganha `unavailable`, que é o motivo, e não um booleano.** Assim não se desliga uma opção sem explicar.
Com o texto, ele aparece sob o conteúdo, com o ícone de informação, e entra no nome do botão, na ordem da tela (a mesma
regra da linha de baixo, ADR-015). O botão ganha `aria-disabled`, e não `disabled`: o foco continua chegando, e quem
usa leitor de tela ouve o motivo. O toque não chama `onClick`. Ausente ou vazio, a linha é a de antes.

**Sem opacidade.** O `Button` desligado esmaece a 45%, e aqui isso apagaria o próprio motivo. A linha indisponível se
diz pelo texto, pela tinta 2 (4,5:1 em todo fundo) e pela moldura tracejada da marca, que continua no limite de
controle (3:1). Com o motivo, o que está à direita desce em vez de espremer o texto.

**Como se prova.** `src/pecas-da-f4.test.tsx`.

## Adendo 2.8.0 (2026-12-24) — o `RadioGroup` dá o teclado da escolha única

A linha com `mark="single"` sai como `role="radio"`, mas o grupo não andava pelo teclado: cada linha era uma parada do
Tab e as setas não faziam nada. O Basalto contornou no app (`shell/radio-group-keys.ts`), tela por tela, e a folha que
esqueceu o contorno ficou sem setas. Comportamento de padrão mora aqui.

**Uma peça nova, `RadioGroup`, e não um efeito novo no `Group role="radiogroup"`.** Quem já trata as setas por fora
passaria a andar duas opções por tecla. O `RadioGroup` é o `Group` (rótulo, nota, erro, recuo, com `mark` por padrão)
com o padrão do WAI-ARIA:

- um Tab só: a parada é a opção marcada; sem marca, a primeira que se pode escolher;
- **sem escolha, nada se marca sozinho**: entrar no grupo não é escolher;
- setas com volta, Home e End levam o foco e marcam, pelo `onClick` da própria linha;
- a indisponível recebe o foco, para o motivo ser ouvido, e não é marcada; a escolha anterior fica;
- Alt, Ctrl e Meta com seta passam para o navegador.

**`arrows="focus"`** é a exceção escrita: a lista em que escolher já age (a folha que grava e fecha) não pode agir a
cada seta (WCAG 3.2.2). Ali as setas só andam, e o Espaço ou o Enter escolhem.

A parada é escrita no `tabindex` das linhas, lidas do DOM pelo `role`: assim a linha embrulhada num `div` (a que abre
um painel) continua valendo, sem a `ListRow` saber em que grupo está.

**Como se prova.** `src/pecas-da-f4.test.tsx`.

