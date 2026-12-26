import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRef, useState } from "react";
import { Button } from "../atoms/Button";
import { SearchField } from "../atoms/SearchField";
import { Stack } from "../atoms/Stack";
import { Text } from "../atoms/Text";
import { Deck } from "./Deck";
import { Group } from "./Group";
import { ListRow } from "./ListRow";
import { Sheet } from "./Sheet";
import { Tabs } from "./Tabs";

/**
 * O painel que abre por cima (telefone) ou por dentro (desktop).
 *
 * Um componente só para os dois, e não dois componentes, porque é o **mesmo**
 * painel: mesmo título, mesmo conteúdo, mesmas ações. Separar em `Sheet` e
 * `Panel` faria as duas versões divergirem no primeiro ajuste feito com pressa —
 * e a que diverge é sempre a que menos gente testa.
 *
 * `mode="inline"` é a regra **"largura nunca vira modal"** escrita como código.
 * No desktop, trocar a porção de uma refeição não pode escurecer a tela inteira
 * e esconder a conta do dia — que é justamente o número que faz a pessoa
 * escolher a porção.
 *
 * Em `overlay` ele é um diálogo de verdade: `aria-modal`, foco que entra ao
 * abrir, Tab que dá a volta dentro do painel, Esc que fecha e foco que **volta**
 * para quem abriu. Esse último é o que mais falta por aí — sem ele, fechar o
 * painel joga o teclado no começo da página.
 */
const meta = {
  title: "Moléculas/Sheet",
  component: Sheet,
  args: {
    open: true,
    onClose: () => undefined,
    title: "Trocar a porção",
    children: null,
  },
} satisfies Meta<typeof Sheet>;

export default meta;
type Story = StoryObj<typeof meta>;

const PORÇÕES = [
  { rotulo: "1 unidade média", medida: "120 g", kcal: "62 kcal" },
  { rotulo: "1 unidade grande", medida: "160 g", kcal: "83 kcal" },
  { rotulo: "Meia unidade", medida: "60 g", kcal: "31 kcal" },
  { rotulo: "100 g", medida: "100 g", kcal: "52 kcal" },
];

/** No telefone: sobe do rodapé, com véu por trás. */
export const Sobreposto: Story = {
  render: () => {
    const [aberto, definir] = useState(true);
    const [porção, definirPorção] = useState(PORÇÕES[0]?.rotulo ?? "");

    return (
      <div
        style={{
          position: "relative",
          width: "390px",
          height: "520px",
          overflow: "hidden",
          borderRadius: "var(--co-radius-container)",
          background: "var(--co-bg)",
        }}
      >
        <Stack gap={12} style={{ padding: "20px" }}>
          <Text variant="title-lg">Maçã</Text>
          <Text variant="footnote" tone="muted">
            Porção escolhida: {porção}
          </Text>
          <Button onClick={() => definir(true)}>Trocar a porção</Button>
        </Stack>

        <Sheet
          open={aberto}
          onClose={() => definir(false)}
          title="Trocar a porção"
          position="absolute"
          footer={
            <Button full onClick={() => definir(false)}>
              Registrar
            </Button>
          }
        >
          <Group inset="text">
            {PORÇÕES.map((p) => (
              <ListRow
                key={p.rotulo}
                mark
                selected={p.rotulo === porção}
                trailing={p.kcal}
                onClick={() => definirPorção(p.rotulo)}
              >
                {p.rotulo}
                <Text variant="subhead" tone="muted">
                  {p.medida}
                </Text>
              </ListRow>
            ))}
          </Group>
        </Sheet>
      </div>
    );
  },
};

/**
 * No desktop: o mesmo painel, dentro do cartão que o chamou. Sem véu, sem
 * sombra, sem prender o foco — a conta do dia continua visível ao lado, que é o
 * motivo de existir a versão larga.
 */
export const DentroDoCartão: Story = {
  name: "Dentro do cartão",
  render: () => {
    const [aberto, definir] = useState(true);

    return (
      <Stack
        gap={12}
        style={{
          width: "440px",
          padding: "20px",
          background: "var(--co-surface)",
          borderRadius: "var(--co-radius-container)",
        }}
      >
        <Text variant="headline" weight="semibold">
          Almoço
        </Text>
        <Text variant="footnote" tone="muted">
          Arroz, feijão, frango grelhado — 640 kcal
        </Text>
        {aberto ? (
          <Sheet
            open
            mode="inline"
            title="Trocar a porção"
            onClose={() => definir(false)}
            footer={
              <Button full onClick={() => definir(false)}>
                Registrar
              </Button>
            }
          >
            <Group inset="text" elevation="none">
              {PORÇÕES.map((p) => (
                <ListRow key={p.rotulo} trailing={p.kcal}>
                  {p.rotulo}
                  <Text variant="subhead" tone="muted">
                    {p.medida}
                  </Text>
                </ListRow>
              ))}
            </Group>
          </Sheet>
        ) : (
          <Button variant="secondary" onClick={() => definir(true)}>
            Trocar a porção
          </Button>
        )}
      </Stack>
    );
  },
};

const ALIMENTOS = [
  { nome: "Arroz, branco, cozido", kcal: "128 kcal" },
  { nome: "Arroz, integral, cozido", kcal: "124 kcal" },
  { nome: "Arroz, carreteiro", kcal: "154 kcal" },
  { nome: "Feijão, carioca, cozido", kcal: "76 kcal" },
  { nome: "Feijão, preto, cozido", kcal: "77 kcal" },
  { nome: "Frango, peito, grelhado", kcal: "159 kcal" },
  { nome: "Ovo de galinha, cozido", kcal: "146 kcal" },
  { nome: "Banana, prata", kcal: "98 kcal" },
  { nome: "Batata, inglesa, cozida", kcal: "52 kcal" },
  { nome: "Mandioca, cozida", kcal: "125 kcal" },
  { nome: "Pão, francês", kcal: "300 kcal" },
  { nome: "Queijo, minas, frescal", kcal: "264 kcal" },
];

function FolhaComBusca({ termoInicial = "arroz" }: { termoInicial?: string }) {
  const [aberto, setAberto] = useState(true);
  const [termo, setTermo] = useState(termoInicial);
  const achados = ALIMENTOS.filter((a) => a.nome.toLowerCase().includes(termo.trim().toLowerCase()));

  return (
    <div
      style={{
        position: "relative",
        width: "390px",
        height: "560px",
        overflow: "hidden",
        borderRadius: "var(--co-radius-container)",
        background: "var(--co-bg)",
      }}
    >
      <Stack gap={12} style={{ padding: "20px" }}>
        <Text variant="title-lg">Almoço</Text>
        <Button onClick={() => setAberto(true)}>Registrar alimento</Button>
      </Stack>

      <Sheet
        open={aberto}
        onClose={() => setAberto(false)}
        title="Registrar alimento"
        position="absolute"
        initialFocus="first-field"
      >
        <Stack gap={16}>
          <SearchField
            label="Buscar alimento"
            placeholder="arroz, feijão, banana"
            value={termo}
            onChange={(evento) => setTermo(evento.target.value)}
            count={achados.length === 1 ? "1 resultado" : `${achados.length} resultados`}
            full
          />
          <Group inset="text" label="Resultados">
            {achados.map((a) => (
              <ListRow key={a.nome} trailing={a.kcal} onClick={() => setAberto(false)}>
                {a.nome}
              </ListRow>
            ))}
          </Group>
        </Stack>
      </Sheet>
    </div>
  );
}

/**
 * A busca dentro da folha, que é onde ela mais some: o fundo da folha é o
 * mesmo da moldura, e quem diz "aqui se escreve" é o contorno. O foco entra
 * direto no campo (`initialFocus="first-field"`), o anel aparece inteiro no
 * topo do corpo que rola, e o × de limpar é o da coluna.
 *
 * A folha grava quem abriu ANTES de mover o foco: ao fechar, o foco volta ao
 * botão que a abriu, e não ao campo que sumiu com ela.
 */
export const ComBuscaClaro: Story = {
  name: "Com busca — claro",
  globals: { tema: "light" },
  render: () => <FolhaComBusca />,
};

export const ComBuscaEscuro: Story = {
  name: "Com busca — escuro",
  globals: { tema: "dark" },
  render: () => <FolhaComBusca />,
};

/**
 * A busca presa no topo do corpo que rola, com o rótulo junto. Role a lista, ou
 * vá de Tab pelas linhas: "Buscar alimento" e a moldura ficam juntos no topo, a
 * lista passa por baixo da faixa, e a linha que recebe o foco para abaixo dela.
 *
 * Antes da 1.11.1, o Tab que levava o foco a uma linha só em parte à vista
 * rolava o corpo o mínimo, e o rótulo saía do recorte com a moldura ainda
 * inteira à vista — um campo sem rótulo visível (ADR-017).
 */
export const ComBuscaPresaClaro: Story = {
  name: "Com busca presa — claro",
  globals: { tema: "light" },
  render: () => <FolhaComBusca termoInicial="" />,
};

export const ComBuscaPresaEscuro: Story = {
  name: "Com busca presa — escuro",
  globals: { tema: "dark" },
  render: () => <FolhaComBusca termoInicial="" />,
};

const PASSOS = [
  "Lave o arroz em água corrente até a água sair clara.",
  "Aqueça um fio de óleo na panela e refogue o alho até dourar.",
  "Junte o arroz e mexa por dois minutos, até os grãos ficarem opacos.",
  "Acrescente a água fervente e o sal, e mexa uma vez só.",
  "Tampe parcialmente e cozinhe em fogo baixo por quinze minutos.",
  "Quando a água secar, desligue o fogo e deixe tampado por cinco minutos.",
  "Solte os grãos com um garfo antes de servir.",
  "Prove o sal e, se faltar, acerte com uma pitada sobre os grãos ainda quentes.",
  "Guarde o que sobrar em pote fechado na geladeira, por até três dias.",
  "Para requentar, borrife um pouco de água e aqueça tampado.",
];

function FolhaDeLeitura() {
  const [aberto, setAberto] = useState(true);
  return (
    <div
      style={{
        position: "relative",
        width: "390px",
        height: "560px",
        overflow: "hidden",
        borderRadius: "var(--co-radius-container)",
        background: "var(--co-bg)",
      }}
    >
      <Stack gap={12} style={{ padding: "20px" }}>
        <Text variant="title-lg">Almoço</Text>
        <Button onClick={() => setAberto(true)}>Ver o modo de preparo</Button>
      </Stack>

      <Sheet open={aberto} onClose={() => setAberto(false)} title="Arroz branco" position="absolute">
        <Stack gap={16}>
          <Text variant="headline" as="h3">
            Ingredientes
          </Text>
          <Text>1 xícara de arroz, 2 xícaras de água, 1 dente de alho, 1 colher de chá de sal e um fio de óleo.</Text>
          <Text variant="headline" as="h3">
            Passo a passo
          </Text>
          <ol style={{ margin: 0, paddingInlineStart: "1.25em" }}>
            {PASSOS.map((passo) => (
              <li key={passo}>
                <Text>{passo}</Text>
              </li>
            ))}
          </ol>
        </Stack>
      </Sheet>
    </div>
  );
}

/**
 * Uma folha só de leitura — ingredientes e passos, nenhum controle no corpo — que
 * passa da altura e rola. O corpo é uma parada do Tab (região com o nome do
 * título): depois do fechar, o Tab pousa nele, o anel aparece por dentro, e as
 * setas e o Page Down rolam a receita (ADR-018).
 *
 * Antes da 1.11.2, o WebKit não deixava rolar esse corpo pelo teclado, e o axe
 * acusava `scrollable-region-focusable` (medido no Basalto, #99).
 */
export const SoDeLeituraClaro: Story = {
  name: "Só de leitura — claro",
  globals: { tema: "light" },
  render: () => <FolhaDeLeitura />,
};

export const SoDeLeituraEscuro: Story = {
  name: "Só de leitura — escuro",
  globals: { tema: "dark" },
  render: () => <FolhaDeLeitura />,
};

/**
 * As três receitas, escritas como se leem: o prato, os ingredientes, o preparo
 * e os macros, um bloco de cada, um item por linha. A história é uma só, e o
 * dado não repete a forma três vezes.
 */
const RECEITAS = [
  `Arroz, feijão e frango grelhado

Arroz branco cozido: 150 g
Feijão carioca cozido: 120 g
Peito de frango grelhado: 140 g
Alface e tomate: 80 g
Azeite de oliva: 5 g
Banana prata: 70 g

Tempere o frango com alho e sal e grelhe por quatro minutos de cada lado.
Aqueça o arroz e o feijão.
Monte o prato com a salada e regue com o azeite.

Energia: 620 kcal
Proteína: 48 g
Carboidrato: 72 g
Gordura: 12 g`,
  `Macarrão com carne moída

Macarrão cozido: 180 g
Carne moída refogada: 120 g
Molho de tomate: 80 g
Cebola: 30 g
Queijo ralado: 10 g
Laranja: 130 g

Refogue a cebola e a carne até dourar.
Junte o molho de tomate e cozinhe por dez minutos.
Misture ao macarrão e finalize com o queijo.

Energia: 640 kcal
Proteína: 42 g
Carboidrato: 78 g
Gordura: 16 g`,
  `Omelete de legumes com batata

Ovo inteiro: 150 g
Batata cozida: 200 g
Espinafre: 50 g
Tomate: 60 g
Azeite de oliva: 5 g
Mamão: 120 g

Refogue o espinafre e o tomate no azeite.
Junte os ovos batidos e deixe firmar em fogo baixo.
Sirva com a batata cozida.

Energia: 590 kcal
Proteína: 30 g
Carboidrato: 70 g
Gordura: 20 g`,
].map((texto) => {
  const [prato = "", ingredientes = "", preparo = "", macros = ""] = texto.split("\n\n");
  return { prato, ingredientes: ingredientes.split("\n"), preparo: preparo.split("\n"), macros: macros.split("\n") };
});

/** As linhas de uma aba de pares: "nome: quanto" vira a linha com o quanto no fim. */
function Pares({ linhas }: Readonly<{ linhas: readonly string[] }>) {
  return (
    <Group inset="text">
      {linhas.map((linha) => {
        const [nome, quanto] = linha.split(": ");
        return (
          <ListRow key={linha} trailing={quanto}>
            {nome}
          </ListRow>
        );
      })}
    </Group>
  );
}

function CardDaReceita({ receita }: Readonly<{ receita: (typeof RECEITAS)[number] }>) {
  return (
    <Stack gap={12}>
      <Text variant="headline" as="h3">
        {receita.prato}
      </Text>
      <Tabs
        label={`Receita: ${receita.prato}`}
        items={[
          { value: "ingredientes", label: "Ingredientes", content: <Pares linhas={receita.ingredientes} /> },
          {
            value: "preparo",
            label: "Preparo",
            content: (
              <ol style={{ margin: 0, paddingInlineStart: "1.25em" }}>
                {receita.preparo.map((passo) => (
                  <li key={passo}>
                    <Text>{passo}</Text>
                  </li>
                ))}
              </ol>
            ),
          },
          { value: "macros", label: "Macros", content: <Pares linhas={receita.macros} /> },
        ]}
      />
    </Stack>
  );
}

function ReceitaEmTelaCheia() {
  const [aberto, definir] = useState(true);
  return (
    <>
      <Stack gap={12}>
        <Text variant="title-lg">Almoço</Text>
        <Button onClick={() => definir(true)}>Ver a receita</Button>
      </Stack>

      <Sheet
        open={aberto}
        onClose={() => definir(false)}
        title="Almoço"
        size="full"
        footer={
          <>
            <Button variant="secondary" full onClick={() => definir(false)}>
              Trocar
            </Button>
            <Button full onClick={() => definir(false)}>
              Comi
            </Button>
          </>
        }
      >
        <Deck
          label="Receitas do almoço"
          previousLabel="Receita anterior"
          nextLabel="Próxima receita"
          cardLabel={(i, total) => `${RECEITAS[i]?.prato ?? ""}, ${i + 1} de ${total}`}
        >
          {RECEITAS.map((receita) => (
            <CardDaReceita key={receita.prato} receita={receita} />
          ))}
        </Deck>
      </Sheet>
    </>
  );
}

/** A folha de altura cheia gruda na janela: na página de documentação, cada história abre na própria moldura. */
const NA_PROPRIA_MOLDURA = { docs: { story: { inline: false, height: "852px" } } };

/**
 * O card flutuante em tela cheia (`size="full"`, ADR-020) — a receita de uma
 * refeição no telefone (slipalison/basalto#155). É a composição de referência:
 * a `Sheet` com um `Deck` de três receitas direto no corpo, cada card com as
 * `Tabs` (Ingredientes, Preparo, Macros), e dois botões no `footer`. Nenhum
 * estilo além das peças.
 *
 * **O que conferir.** O painel tem a altura da janela menos a faixa do véu em
 * cima, e não muda de tamanho ao trocar de aba ou de receita: o cabeçalho e o
 * rodapé ficam onde estão, e as setas do carrossel ficam embaixo. Num iPhone 16
 * (393×852), as seis linhas de ingrediente aparecem sem rolagem nenhuma.
 * Estreite a janela até 320px e ponha o zoom em 200%: quem rola é o corpo da
 * folha, inteiro — nunca o painel da aba com uma linha de altura —, e a página
 * não rola de lado. Arrastar o card para os lados troca de receita; para cima
 * e para baixo, rola o corpo.
 *
 * Em `inline`, `size` não muda nada.
 */
export const TelaCheiaClaro: Story = {
  name: "Receita em tela cheia — claro",
  globals: { tema: "light" },
  parameters: NA_PROPRIA_MOLDURA,
  render: () => <ReceitaEmTelaCheia />,
};

export const TelaCheiaEscuro: Story = {
  name: "Receita em tela cheia — escuro",
  globals: { tema: "dark" },
  parameters: NA_PROPRIA_MOLDURA,
  render: () => <ReceitaEmTelaCheia />,
};

function ConfirmarApagar() {
  const [aberta, abrir] = useState(true);
  const [apagada, apagar] = useState(false);
  const cancelar = useRef<HTMLButtonElement>(null);
  return (
    <div
      style={{
        position: "relative",
        width: "390px",
        height: "480px",
        overflow: "hidden",
        borderRadius: "var(--co-radius-container)",
        background: "var(--co-bg)",
      }}
    >
      <Stack gap={12} style={{ padding: "20px" }}>
        <Text variant="title-lg">Privacidade</Text>
        <Text variant="footnote" tone="muted">
          {apagada ? "A conta seria apagada agora." : "Nada foi apagado."}
        </Text>
        <Button variant="danger" onClick={() => abrir(true)}>
          Apagar minha conta
        </Button>
      </Stack>

      <Sheet
        open={aberta}
        onClose={() => abrir(false)}
        title="Apagar a conta?"
        role="alertdialog"
        position="absolute"
        initialFocus={cancelar}
        footer={
          <>
            <Button ref={cancelar} variant="secondary" onClick={() => abrir(false)}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                apagar(true);
                abrir(false);
              }}
            >
              Apagar de vez
            </Button>
          </>
        }
      >
        <Text>Isto apaga o seu livro, a sua meta e o seu histórico. Não dá para desfazer.</Text>
      </Sheet>
    </div>
  );
}

/**
 * A confirmação de uma ação destrutiva: apagar a conta. É `role="alertdialog"`:
 * o leitor de tela a anuncia como alerta e lê o corpo junto do título. O foco inicial vai para
 * **Cancelar**, a ação menos destrutiva (o padrão de diálogo de alerta da
 * WAI-ARIA), por `initialFocus` com o `ref` do `Button`.
 *
 * **O que conferir.** Abra pelo teclado (Tab até "Apagar minha conta", Enter) e
 * tecle Enter de novo: a folha fecha, nada é apagado, e o foco volta ao botão
 * que abriu. Apagar pede um Tab a mais até "Apagar de vez". Esc também cancela.
 */
export const ConfirmacaoClaro: Story = {
  name: "Confirmação — claro",
  globals: { tema: "light" },
  render: () => <ConfirmarApagar />,
};

export const ConfirmacaoEscuro: Story = {
  name: "Confirmação — escuro",
  globals: { tema: "dark" },
  render: () => <ConfirmarApagar />,
};

/** Botões de rótulo comprido no rodapé, um embaixo do outro, na largura da folha. */
export const RodapeEmpilhado: Story = {
  name: "Rodapé empilhado",
  args: {
    title: "Descartar o rascunho?",
    mode: "inline",
    footerLayout: "stack",
    footer: (
      <>
        <Button variant="danger">Descartar o que escrevi</Button>
        <Button variant="secondary">Manter e voltar à receita</Button>
      </>
    ),
    children: <Text>A receita que você começou some deste aparelho.</Text>,
  },
};
