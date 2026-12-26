import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Button } from "./atoms/Button";
import { Screen } from "./atoms/Screen";
import { TabBar } from "./molecules/TabBar";
import { TaskBar } from "./molecules/TaskBar";
import * as vigia from "./molecules/vidro-vigia";
import "./styles.css";
import folhaCrua from "./styles.css?raw";
import { aparelho, avaliar, bloco, dentroDe, normalizar, partes, REGRAS, SEM_AREA, VIDRO, type Declaracao } from "./test/folha";
import { ThemeProvider } from "./theme/ThemeProvider";

/**
 * A camada de vidro (ADR-030, slipalison/basalto#210 parte b): a cápsula, a
 * ação da tela, a barra de tarefa e o contrato de medida.
 *
 * O happy-dom não pinta e não tem layout. O pixel, a mídia do sistema e o
 * contraste medido na captura são do Playwright do Basalto (cartão #211); aqui
 * ficam o comportamento, a árvore e a folha publicada.
 */
const ITENS = [
  { value: "hoje", label: "Hoje", icon: "fill-hoje" },
  { value: "livro", label: "Livro", icon: "fill-livro" },
  { value: "rotina", label: "Rotina", icon: "fill-rotina" },
  { value: "voce", label: "Você", icon: "fill-voce" },
] as const;
type Aba = (typeof ITENS)[number]["value"];

const nada = () => undefined;

function App({
  comAcao = true,
  solid = false,
  aoCriar = nada,
}: Readonly<{ comAcao?: boolean; solid?: boolean; aoCriar?: () => void }>) {
  const [aba, setAba] = useState<Aba>("hoje");
  return (
    <Screen
      tabBar={
        <TabBar
          variant="glass"
          label="Principal"
          items={ITENS}
          value={aba}
          onChange={setAba}
          solid={solid}
          action={
            comAcao
              ? { label: "Criar receita à mão", shortLabel: "Criar", icon: "fill-plus", onClick: aoCriar }
              : undefined
          }
        />
      }
    >
      <Button>Conteúdo</Button>
    </Screen>
  );
}

const camada = () => document.querySelector<HTMLElement>(".co-glass-layer") as HTMLElement;
const capsula = () => screen.getByRole("navigation", { name: "Principal" });
const aba = (nome: string) => screen.getByRole("button", { name: nome });
const atual = () => document.querySelector('.co-capsule__item[aria-current="page"]')?.textContent;

function rolarAte(...posicoes: number[]) {
  Object.defineProperty(document.documentElement, "scrollHeight", { configurable: true, value: 5000 });
  for (const y of posicoes) {
    document.documentElement.scrollTop = y;
    act(() => {
      document.dispatchEvent(new Event("scroll"));
    });
  }
}
const encolher = () => {
  rolarAte(100, 400);
  expect(camada()).toHaveAttribute("data-compact", "true");
};

afterEach(() => {
  cleanup();
  document.documentElement.scrollTop = 0;
  vi.restoreAllMocks();
});

describe("a TabBar de hoje não muda", () => {
  it("sem variant, e com variant bar, a árvore é a mesma, e não há vidro", () => {
    const barra = (variant?: "bar") => (
      <TabBar label="Principal" items={ITENS} value="hoje" onChange={nada} {...(variant ? { variant } : {})} />
    );
    const { container, rerender } = render(barra());
    const antes = container.innerHTML;
    expect(antes).toMatch(/^<nav class="co-tabbar" aria-label="Principal">/);
    rerender(barra("bar"));
    expect(container.innerHTML).toBe(antes);
    expect(container.innerHTML).not.toContain("co-glass");
  });
});

describe("a cápsula", () => {
  it("são botões comuns: o Tab passa por cada um, sem tabindex, e a ativa tem aria-current", async () => {
    const usuario = userEvent.setup();
    render(<App />);
    const ordem = ["Conteúdo", "Hoje", "Livro", "Rotina", "Você", "Criar receita à mão"];
    for (const nome of ordem) {
      await usuario.tab();
      expect(document.activeElement, nome).toBe(aba(nome));
    }
    await usuario.tab();
    expect(document.body).toHaveFocus();
    expect(camada().querySelectorAll("[tabindex]")).toHaveLength(0);
    expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
    expect(atual()).toBe("Hoje");

    aba("Rotina").focus();
    await usuario.keyboard("{Enter}");
    expect(atual()).toBe("Rotina");
    expect(aba("Rotina")).toHaveFocus();
  });

  it("a ação tem o nome inteiro, que contém o rótulo à vista (WCAG 2.5.3)", async () => {
    const usuario = userEvent.setup();
    const aoCriar = vi.fn();
    render(<App aoCriar={aoCriar} />);
    const acao = aba("Criar receita à mão");
    expect(acao).toHaveTextContent(/^Criar$/);
    expect(acao.getAttribute("aria-label")).toContain(acao.textContent);
    await usuario.click(acao);
    expect(aoCriar).toHaveBeenCalledTimes(1);
  });

  it("a pílula mora na aba ativa, e só nela", async () => {
    const usuario = userEvent.setup();
    render(<App />);
    const donas = () => [...document.querySelectorAll(".co-capsule__pill")].map((p) => p.parentElement?.textContent);
    expect(donas()).toEqual(["Hoje"]);
    await usuario.click(aba("Livro"));
    expect(donas()).toEqual(["Livro"]);
  });

  it.each(["light", "dark"] as const)("no tema %s, a cápsula e a barra de tarefa passam no axe", async (tema) => {
    const { container } = render(
      <ThemeProvider theme={tema} attachTo="element" storageKey={null}>
        <App />
        <TaskBar position="static" primary={{ label: "Guardar" }} secondary={{ label: "Descartar" }} />
      </ThemeProvider>,
    );
    const resultado = await axe.run(container, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
      rules: { "color-contrast": { enabled: false } },
    });
    expect(resultado.violations.map((v) => v.id)).toEqual([]);
  });
});

describe("a regra de rolagem", () => {
  it("encolhe ao descer, abre ao subir, e a borda do topo só aparece com a tela rolada", () => {
    render(<App />);
    const borda = document.querySelector(".co-glass-edge");
    expect(borda).not.toHaveAttribute("data-scrolled");
    encolher();
    expect(borda).toHaveAttribute("data-scrolled", "true");
    rolarAte(380);
    expect(camada()).not.toHaveAttribute("data-compact");
    rolarAte(0);
    expect(borda).not.toHaveAttribute("data-scrolled");
  });

  it("o primeiro toque na encolhida SÓ a abre; o segundo, com ela aberta, navega", async () => {
    const usuario = userEvent.setup();
    const relogio = vi.spyOn(performance, "now").mockReturnValue(10_000);
    render(<App />);
    encolher();
    await usuario.click(aba("Livro"));
    expect(camada()).not.toHaveAttribute("data-compact");
    expect(atual()).toBe("Hoje");
    relogio.mockReturnValue(10_420);
    await usuario.click(aba("Livro"));
    expect(atual()).toBe("Livro");
  });

  it("o toque duplo na encolhida abre e não troca de aba: o segundo toque caiu na que chegava ali", async () => {
    const usuario = userEvent.setup();
    const relogio = vi.spyOn(performance, "now").mockReturnValue(10_000);
    render(<App />);
    encolher();
    await usuario.click(aba("Hoje"));
    for (const depois of [90, 419]) {
      relogio.mockReturnValue(10_000 + depois);
      await usuario.click(aba("Livro"));
      expect(atual(), `${depois} ms`).toBe("Hoje");
      expect(camada()).not.toHaveAttribute("data-compact");
    }
    // Aberta sem toque, pela rolagem, o primeiro toque já navega.
    relogio.mockReturnValue(20_000);
    encolher();
    rolarAte(300);
    await usuario.click(aba("Rotina"));
    expect(atual()).toBe("Rotina");
  });

  it("a ação ao lado continua valendo no primeiro toque, com a cápsula encolhida", async () => {
    const usuario = userEvent.setup();
    const aoCriar = vi.fn();
    render(<App aoCriar={aoCriar} />);
    encolher();
    await usuario.click(aba("Criar receita à mão"));
    expect(aoCriar).toHaveBeenCalledTimes(1);
  });

  it("sem ponteiro (o leitor de tela), a aba atual abre, e outra navega", () => {
    render(<App />);
    encolher();
    fireEvent.click(aba("Hoje"));
    expect(camada()).not.toHaveAttribute("data-compact");
    rolarAte(500, 900);
    expect(camada()).toHaveAttribute("data-compact", "true");
    fireEvent.click(aba("Rotina"));
    expect(atual()).toBe("Rotina");
  });
  it("o foco do teclado que entra a abre, e ela não encolhe com ele dentro", async () => {
    const usuario = userEvent.setup();
    render(<App />);
    encolher();
    await usuario.tab();
    await usuario.tab();
    expect(aba("Hoje")).toHaveFocus();
    expect(camada()).not.toHaveAttribute("data-compact");
    rolarAte(700, 1100);
    expect(camada(), "com o foco dentro").not.toHaveAttribute("data-compact");
    act(() => aba("Hoje").blur());
    rolarAte(1500);
    expect(camada(), "sem o foco").toHaveAttribute("data-compact", "true");
  });

  it("trocar de aba a abre", () => {
    const tela = (value: Aba) => <TabBar variant="glass" label="Principal" items={ITENS} value={value} onChange={nada} />;
    const { rerender } = render(tela("hoje"));
    encolher();
    rerender(tela("livro"));
    expect(camada()).not.toHaveAttribute("data-compact");
  });

  it("a barra de tarefa não encolhe", () => {
    render(<TaskBar primary={{ label: "Guardar" }} />);
    rolarAte(100, 400);
    expect(camada()).not.toHaveAttribute("data-compact");
  });
});

/** Quatro abas de 80px numa cápsula em x = 0. */
function comLugares() {
  [...document.querySelectorAll<HTMLElement>(".co-capsule__item")].forEach((item, i) => {
    Object.defineProperty(item, "offsetLeft", { configurable: true, value: i * 80 });
    Object.defineProperty(item, "offsetWidth", { configurable: true, value: 80 });
    Object.defineProperty(item.querySelector(".co-glass-ink"), "offsetWidth", { configurable: true, value: 40 });
  });
}
const dedo = (tipo: "pointerDown" | "pointerMove" | "pointerUp" | "pointerCancel", clientX: number) =>
  fireEvent[tipo](capsula(), { pointerId: 7, clientX, clientY: 5, button: 0 });
const pilula = () => document.querySelector<HTMLElement>(".co-capsule__pill")?.style.transform;
const acesa = () => document.querySelector("[data-hot]")?.textContent;
const deVidro = () => vi.spyOn(vigia, "camadaSolida").mockReturnValue(false);

describe("o arrasto da pílula", () => {
  it("acompanha o dedo, acende a aba de baixo e a escolhe ao soltar", () => {
    deVidro();
    render(<App />);
    comLugares();
    dedo("pointerDown", 40);
    dedo("pointerMove", 46);
    expect(capsula(), "abaixo do limiar é toque").not.toHaveAttribute("data-dragging");
    dedo("pointerMove", 125);
    expect(capsula()).toHaveAttribute("data-dragging");
    expect(pilula()).toBe("translateX(85px)");
    expect(acesa()).toBe("Livro");
    // Entre duas abas ela não cobre rótulo nenhum, e nenhuma acende.
    dedo("pointerMove", 155);
    expect(acesa()).toBeUndefined();
    dedo("pointerMove", 900);
    expect(pilula(), "não sai da cápsula").toBe("translateX(240px)");
    dedo("pointerMove", 190);
    dedo("pointerUp", 190);
    expect(atual()).toBe("Rotina");
    expect(capsula()).not.toHaveAttribute("data-dragging");
    expect(acesa()).toBeUndefined();
    // O clique que o navegador dispara no fim do gesto não é um toque.
    fireEvent.click(aba("Hoje"));
    expect(atual()).toBe("Rotina");
    fireEvent.click(aba("Hoje"));
    expect(atual()).toBe("Hoje");
  });

  it("o gesto que o navegador tomou para rolar não escolhe nada", () => {
    deVidro();
    render(<App />);
    comLugares();
    dedo("pointerDown", 40);
    dedo("pointerMove", 200);
    dedo("pointerCancel", 200);
    expect(atual()).toBe("Hoje");
    expect(pilula()).toBe("");
    expect(acesa()).toBeUndefined();
  });

  it("sólida, a pílula pula de aba em aba em vez de acompanhar o dedo", () => {
    render(<App solid />);
    comLugares();
    dedo("pointerDown", 40);
    dedo("pointerMove", 130);
    expect(pilula()).toBe("translateX(80px)");
    dedo("pointerMove", 155);
    expect(pilula()).toBe("translateX(80px)");
    dedo("pointerMove", 170);
    expect(pilula()).toBe("translateX(160px)");
  });

  it("desliza de uma aba a outra; sólida ou com menos movimento, pula", () => {
    const animar = vi.fn((..._: unknown[]) => ({ effect: null, cancel: nada }));
    const proto = HTMLElement.prototype as { animate?: unknown };
    const antes = proto.animate;
    proto.animate = animar;
    try {
      const trocar = (solid: boolean) => {
        render(<App solid={solid} />);
        comLugares();
        fireEvent.click(aba("Livro"));
        comLugares();
        fireEvent.click(aba("Você"));
        cleanup();
      };
      const espia = deVidro();
      trocar(false);
      const quadros = animar.mock.calls.at(-1)?.[0] as { transform: string }[];
      expect(quadros).toEqual([{ transform: "translateX(-160px) scaleX(1)" }, { transform: "none" }]);
      expect(animar.mock.calls.at(-1)?.[1]).toEqual({ duration: 420, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });

      animar.mockClear();
      vi.spyOn(window, "matchMedia").mockImplementation(
        (media) =>
          ({ matches: media.includes("reduced-motion"), media, addEventListener: nada, removeEventListener: nada }) as unknown as MediaQueryList,
      );
      trocar(false);
      expect(animar, "com menos movimento").not.toHaveBeenCalled();
      vi.mocked(window.matchMedia).mockRestore();

      espia.mockRestore();
      trocar(true);
      expect(animar, "sólida").not.toHaveBeenCalled();
    } finally {
      proto.animate = antes;
    }
  });
});

describe("a barra de tarefa", () => {
  it("vem depois do conteúdo: secundária, principal, e nada depois", async () => {
    const usuario = userEvent.setup();
    const [aoGuardar, aoDescartar] = [vi.fn(), vi.fn()];
    render(
      <Screen
        tabBar={
          <TaskBar
            label="Receita com mudança"
            primary={{ label: "Guardar", onClick: aoGuardar }}
            secondary={{ label: "Descartar", icon: "trash", onClick: aoDescartar }}
          />
        }
      >
        <Button>Conteúdo</Button>
      </Screen>,
    );
    for (const nome of ["Conteúdo", "Descartar", "Guardar"]) {
      await usuario.tab();
      expect(document.activeElement).toBe(aba(nome));
    }
    await usuario.tab();
    expect(document.body).toHaveFocus();
    expect(screen.getByRole("group", { name: "Receita com mudança" })).toContainElement(aba("Guardar"));
    await usuario.click(aba("Guardar"));
    await usuario.click(aba("Descartar"));
    expect([aoGuardar.mock.calls.length, aoDescartar.mock.calls.length]).toEqual([1, 1]);
    expect(screen.queryByRole("navigation"), "o menu some").toBeNull();
  });

  it("no actionBar da Screen, a faixa opaca sai do caminho e a camada é a mesma", () => {
    render(<Screen actionBar={<TaskBar primary={{ label: "Pedir a receita" }} />}>conteúdo</Screen>);
    expect(document.querySelector(".co-screen__actionbar")).toContainElement(camada());
    expect(bloco(VIDRO.naBarraDeAcao)).toEqual([["display", "contents"]]);
  });

  it("a desligada diz isso, fica no Tab, e a principal recebe o que o Button aceita", () => {
    render(<TaskBar primary={{ label: "Guardar", type: "submit", form: "receita", "aria-disabled": true }} />);
    const guardar = aba("Guardar");
    expect(guardar).toHaveAttribute("aria-disabled", "true");
    expect(guardar).toHaveAttribute("form", "receita");
    expect(guardar).toHaveAttribute("type", "submit");
  });
});

describe("a ação da barra de tarefa que troca de rótulo (ADR-030, adendo 2.6.0)", () => {
  const REARME = '.co-glass-layer .co-task-bar__action[data-rearm]';
  const barra = (primaria: string, secundaria = "Descartar") => (
    <TaskBar primary={{ label: primaria }} secondary={{ label: secundaria }} />
  );

  it("é o mesmo botão, e o foco fica nele: a principal e a secundária", () => {
    const { rerender } = render(barra("Guardar"));
    const guardar = aba("Guardar");
    guardar.focus();
    rerender(barra("Guardando…"));
    expect(aba("Guardando…")).toBe(guardar);
    expect(guardar).toHaveFocus();

    const descartar = aba("Descartar");
    descartar.focus();
    rerender(barra("Guardando…", "Cancelar"));
    expect(aba("Cancelar")).toBe(descartar);
    expect(descartar).toHaveFocus();
  });

  it("e se arma de novo a cada troca, sem remontar: o nome da animação se alterna", () => {
    const { rerender } = render(barra("Guardar"));
    const marcas = (principal: string) => [principal, "Descartar"].map((nome) => aba(nome).hasAttribute("data-rearm"));
    expect(marcas("Guardar")).toEqual([false, false]);
    rerender(barra("Guardando…"));
    expect(marcas("Guardando…"), "a que mudou, e só ela").toEqual([true, false]);
    rerender(barra("Guardando…"));
    expect(marcas("Guardando…"), "o mesmo rótulo não arma").toEqual([true, false]);
    rerender(barra("Guardar"));
    expect(marcas("Guardar")).toEqual([false, false]);
  });

  it("a folha troca o nome da animação, com os mesmos quadros, e a folha aberta ainda a desliga", () => {
    expect(bloco(REARME)).toEqual([["animation-name", "co-acao-rearmando"]]);
    const quadros = (nome: string) => dentroDe(`@keyframes ${nome}`).map((r) => [r.seletores, r.declaracoes]);
    expect(quadros("co-acao-rearmando")).toEqual(quadros("co-acao-armando"));
    expect(quadros("co-acao-rearmando")).toHaveLength(2);
    // `animation: none` da folha overlay vence por especificidade, e não pela ordem.
    const classes = (seletor: string) => seletor.match(/\.[\w-]+|\[[^\]]+\]|:root/g)?.length ?? 0;
    expect(classes(":root:has(.co-sheet-overlay) .co-glass-layer .co-task-bar__action")).toBeGreaterThan(classes(REARME));
  });

  it("outro `type` ou `form` é outro botão: o clique que troca a ação não envia o formulário", async () => {
    const usuario = userEvent.setup();
    const enviar = vi.fn((evento: { preventDefault: () => void }) => evento.preventDefault());
    function Editor() {
      const [editando, editar] = useState(false);
      return (
        <>
          <form id="receita" onSubmit={enviar} />
          <TaskBar
            primary={
              editando
                ? { label: "Guardar", type: "submit", form: "receita" }
                : { label: "Editar", onClick: () => editar(true) }
            }
          />
        </>
      );
    }
    render(<Editor />);
    const editar = aba("Editar");
    await usuario.click(editar);
    expect(aba("Guardar")).not.toBe(editar);
    expect(enviar).not.toHaveBeenCalled();
  });
});

// ------------------------------------------------------------ na folha --

const SOLIDO = [
  "--co-glass-solid-bg",
  "--co-glass-solid-filter",
  "--co-glass-solid-spec",
  "--co-glass-solid-shadow",
  "--co-glass-solid-edge",
  "--co-glass-solid-ink",
  "--co-glass-solid-pill",
  "--co-glass-solid-line",
  "--co-glass-solid-current",
];
/** As declarações da única regra do nível de cima com este seletor, com ou sem vírgula nele. */
function daRegra(seletor: string): Readonly<Record<string, string>> {
  const achadas = REGRAS.filter((r) => r.profundidade === 0 && r.seletores.join(", ") === seletor);
  expect(achadas, seletor).toHaveLength(1);
  return Object.fromEntries(achadas[0]?.declaracoes ?? []);
}
const nomes = (declaracoes: readonly Declaracao[]) => declaracoes.map(([p]) => p);
const publicada = normalizar(folhaCrua.replace(/\/\*[\s\S]*?\*\//g, ""));

describe("o sólido, nos cinco casos", () => {
  const SEM_DESFOQUE = "@supports not ((backdrop-filter: blur(2px)) or (-webkit-backdrop-filter: blur(2px)))";

  it("a prop põe o atributo na camada, e só ela", () => {
    const { rerender } = render(<App />);
    expect(camada()).not.toHaveAttribute("data-solid");
    rerender(<App solid />);
    expect(camada()).toHaveAttribute("data-solid", "true");
    cleanup();
    render(<TaskBar solid primary={{ label: "Guardar" }} />);
    expect(camada()).toHaveAttribute("data-solid", "true");
  });

  it("os cinco declaram o mesmo conjunto, inteiro, na camada", () => {
    const doPar = dentroDe("@media (prefers-contrast: more), (forced-colors: active)");
    const casos = [
      bloco('.co-glass-layer[data-solid="true"]'),
      dentroDe("@media (prefers-reduced-transparency: reduce)")[0]?.declaracoes ?? [],
      dentroDe(SEM_DESFOQUE)[0]?.declaracoes ?? [],
      doPar[0]?.declaracoes ?? [],
    ];
    expect(casos.map(nomes)).toEqual([SOLIDO, SOLIDO, SOLIDO, SOLIDO]);
    // Mais contraste vence a prop: o seletor dela entra na lista, e vem depois.
    expect(doPar[0]?.seletores).toEqual([".co-glass-layer", '.co-glass-layer[data-solid="true"]']);
    expect(casos.map((c) => Object.fromEntries(c)["--co-glass-solid-filter"])).toEqual(["none", "none", "none", "none"]);
  });

  it("o @supports publicado pergunta pelas DUAS formas do desfoque, e a isca de uma só reprova", () => {
    const perguntas = (css: string) => css.match(/@supports not [^{]+/g)?.map((p) => p.trim());
    expect(perguntas(publicada)).toEqual([SEM_DESFOQUE]);
    expect(perguntas(publicada.replace(" or (-webkit-backdrop-filter: blur(2px))", ""))).not.toEqual([SEM_DESFOQUE]);
  });

  it("cada pintura do vidro lê o sólido primeiro: nenhuma sobra por baixo dele", () => {
    const leituras = REGRAS.flatMap((r) => r.declaracoes)
      .flatMap(([, v]) => [...v.matchAll(/var\((--co-glass-solid-[\w-]+), /g)].map((m) => m[1] ?? ""));
    expect([...new Set(leituras)].sort()).toEqual([...SOLIDO].sort());
  });

  it("a pílula não tem transição: quem a move é o script, que sólido não a anima", () => {
    expect(nomes(bloco(".co-capsule__pill")).filter((p) => /^(transition|animation)/.test(p))).toEqual([]);
  });
});

describe("o vidro", () => {
  it("tem 2px de desfoque, com e sem prefixo, e nenhuma transição toca nele", () => {
    const vidro = Object.fromEntries(bloco(".co-glass::before"));
    expect(vidro["-webkit-backdrop-filter"]).toBe("blur(2px) saturate(170%)");
    expect(vidro["backdrop-filter"]).toBe("var(--co-glass-solid-filter, var(--co-glass-filter))");
    const doVidro = REGRAS.filter((r) => r.seletores.some((s) => /co-(glass|capsule|task-bar)/.test(s)));
    const animadas = doVidro
      .flatMap((r) => r.declaracoes.filter(([p]) => p === "transition"))
      .flatMap(([, v]) => v.split(", "))
      .filter((v) => /^[a-z]/.test(v))
      .map((v) => v.split(" ")[0]);
    expect([...new Set(animadas)].sort()).toEqual(["opacity", "transform"]);
  });

  it("a folha só diz os dois repousos da cápsula: o caminho é do script, que recorta em vez de espremer", () => {
    const comTransicao = REGRAS.filter(
      (r) => r.seletores.some((s) => /\.co-capsule(__item)?(?![\w-])/.test(s)) && r.declaracoes.some(([p]) => p === "transition"),
    ).flatMap((r) => r.seletores);
    expect(comTransicao).toEqual([]);
    // A janela que recorta a fileira no caminho.
    expect(daRegra(".co-capsule")["overflow"]).toBe("hidden");
  });

  it("a cápsula tem 60px, a aba 52 com 44 de largura, o rótulo 11px, e o fio 1px", () => {
    const de = (seletor: string, propriedade: string) => Object.fromEntries(bloco(seletor))[propriedade] ?? "";
    expect(avaliar(de(".co-capsule", "min-height"), SEM_AREA)).toBe(60);
    expect(avaliar(de(".co-capsule__item", "min-height"), SEM_AREA)).toBe(52);
    expect(avaliar(de(".co-capsule__item", "min-width"), SEM_AREA)).toBe(44);
    expect(avaliar(de(".co-glass::after", "padding"), SEM_AREA)).toBe(1);
    expect(avaliar("var(--co-glass-height)", SEM_AREA)).toBe(60);
  });

  it("a cápsula e a ação têm a mesma altura, a da maior, também quando só uma cresce com a letra", () => {
    expect(daRegra(".co-glass-layer")["align-items"]).toBe("stretch");
    expect(REGRAS.filter((r) => r.seletores.includes(".co-glass-action")).flatMap((r) => r.declaracoes).map(([p]) => p)).not.toContain("align-self");
    // Em outra fileira o `stretch` não age: o respiro da ação é o da cápsula somado ao do item.
    expect(daRegra(".co-capsule")["padding"]).toBe("var(--co-space-4)");
    expect(daRegra(".co-capsule__item")["padding"]).toBe("var(--co-space-4) 0");
    expect(daRegra(".co-glass-action")["padding"]).toBe("var(--co-space-8) var(--co-space-14)");
  });

  it("o véu é UM na peça inteira: nenhum item tem fundo próprio, e nada liga nem desliga por cima dele", () => {
    expect(daRegra(".co-glass::before")["background"]).toBe("var(--co-glass-solid-bg, var(--co-glass-halo))");
    // Nem o rótulo nem a aba pintam área: na acesa, quem pinta é a pílula.
    const doRotulo = REGRAS.filter((r) => r.seletores.some((s) => /\.co-(glass-ink|glass-label|capsule__item)(\[[^\]]*\])*(::?[\w-]+)?$/.test(s)));
    const pintam = doRotulo.flatMap((r) => r.declaracoes).filter(([p, v]) => /^(background|box-shadow|text-shadow)/.test(p) && !/^(transparent|none)$/.test(v));
    expect(doRotulo.length).toBeGreaterThan(5);
    expect(pintam).toEqual([]);
    expect(daRegra(".co-capsule__pill")["background"]).toContain("var(--co-glass-pill-fill)");
    const doDestaque = REGRAS.filter((r) => r.declaracoes.some(([p, v]) => p === "color" && v.includes("--co-glass-accent")));
    expect(doDestaque.flatMap((r) => r.seletores).every((s) => /aria-current="page"|data-hot/.test(s))).toBe(true);
    expect(doDestaque).toHaveLength(1);
    // A tinta, o véu e a pílula são os do tema: nenhum estado da peça troca a cor dela.
    for (const estado of ["data-ink", "data-halo", "--sampling"]) expect(publicada, estado).not.toContain(estado);
  });

  it("o rótulo da acesa fica inteiro na pílula, quina incluída, e ela cresce com a letra", () => {
    const dentro = (raio: number, dx: number, dy: number) => (raio - dx) ** 2 + (raio - dy) ** 2 <= raio ** 2;
    const daAba = daRegra(".co-capsule__item");
    // Por dentro do contorno de 1px, que é mais escuro que a pílula.
    const raio = avaliar(daRegra(".co-glass-layer[data-tall] .co-capsule__item")["border-radius"] ?? "", SEM_AREA) - 1;
    expect(daRegra(".co-capsule__pill")["border-radius"]).toBe("inherit");
    const [y = 0] = partes(daAba["padding"] ?? "").map((v) => avaliar(v, SEM_AREA));
    const apertada = daRegra(
      '.co-glass-layer[data-tight="label"] .co-capsule__item[aria-current="page"], .co-glass-layer[data-tight="label"]:not([data-compact="true"]) .co-capsule__item',
    );
    const x = avaliar(apertada["padding-inline"] ?? "", SEM_AREA);
    expect(dentro(raio, x - 1, y - 1)).toBe(true);
    // As iscas: sem o respiro de cima, que a medida no navegador reprovou (2,6:1 a 200%), e sem o do lado.
    expect(dentro(raio, x - 1, -1)).toBe(false);
    expect(dentro(raio, -1, y - 1)).toBe(false);
    // E o canto de 16px, que segue o da camada: a quina caía no contorno (4,04:1 medido).
    expect(dentro(15, x - 1, y - 1)).toBe(false);
    // O respiro não muda a aba com a letra a 100%: o conteúdo tem 41px, e ela, 52.
    expect(daAba["min-height"]).toBe("52px");
    expect(41 + 2 * y).toBeLessThan(52);
    expect(daRegra(".co-capsule__pill")["inset"]).toBe("0");
    // E a linha é mais alta que a letra da Figtree (1,2): o texto não sai da caixa.
    expect(avaliar(daRegra(".co-glass-ink")["line-height"] ?? "", SEM_AREA)).toBeGreaterThanOrEqual(1.2);
  });

  it("a quina do rótulo da ponta fica dentro do canto da camada, com a letra a 100% e a 200%", () => {
    const dentro = (raio: number, dx: number, dy: number) => (raio - dx) ** 2 + (raio - dy) ** 2 <= raio ** 2;
    const cheio = avaliar(daRegra(".co-glass-layer")["--co-glass-radius"] ?? "", SEM_AREA);
    const ampliado = avaliar(daRegra(".co-glass-layer[data-tall]")["--co-glass-radius"] ?? "", SEM_AREA);
    // A altura sem o atributo vai até 42px; a 60px de camada, sobram 9px.
    expect(dentro(cheio, 9, (60 - vigia.ALTURA_DO_ITEM_NO_CANTO) / 2)).toBe(true);
    // A 200%, o rótulo encosta no respiro de 4px.
    expect(dentro(ampliado, 9, 4)).toBe(true);
    // A isca: o canto de 30px a 200%, que a medida no navegador reprovou.
    expect(dentro(cheio, 9, 4)).toBe(false);
    expect(daRegra(".co-glass")["border-radius"]).toBe("var(--co-glass-radius)");
  });

  it("encolhida, a cápsula cresce com a letra, e o rótulo da ativa cabe na pílula", () => {
    const comLetra = (minimo: string, escala: number) => avaliar(minimo.replaceAll("var(--co-text-11)", `${11 * escala}px`), SEM_AREA);
    const minimo = daRegra(".co-capsule")["min-width"] ?? "";
    expect([1, 1.3, 1.5].map((escala) => comLetra(minimo, escala))).toEqual([68, 68, 71.15]);
    expect(comLetra(minimo, 1.7)).toBeCloseTo(77.97);
    expect(comLetra(minimo, 2)).toBeCloseTo(88.2);
    // "Rotina" mede 67px com a letra no dobro; o respiro da pílula são 6px de cada lado, e o respiro da borda são 4.
    const cabe = (valor: string) => comLetra(valor, 2) >= 67 + 2 * 6 + 2 * 4;
    expect(cabe(minimo)).toBe(true);
    // A isca: os 68px fixos da 2.5.1.
    expect(cabe("calc(var(--co-target-min) + var(--co-space-24))")).toBe(false);
    // Encolher não troca a largura mínima: quem encolhe só deixa de crescer.
    expect(nomes(bloco('.co-glass-layer[data-compact="true"] .co-capsule'))).toEqual(["flex-grow"]);
  });

  it("separa as duas ações da barra de tarefa por 16px, lado a lado e uma sobre a outra", () => {
    // O `gap` escreve as linhas primeiro; com um valor só, ele vale nos dois eixos.
    const vaos = (gap: string) => {
      const [linhas = 0, colunas = linhas] = partes(gap).map((v) => avaliar(v, SEM_AREA));
      return { linhas, colunas };
    };
    const bastam = (gap: string) => Object.values(vaos(gap)).every((v) => v >= 16);
    const barra = daRegra(".co-task-bar");
    expect(vaos(barra["gap"] ?? "")).toEqual({ linhas: 16, colunas: 16 });
    // As iscas: os 4px da 2.5.0, e o conserto num eixo só.
    expect(bastam("var(--co-space-4)")).toBe(false);
    expect(bastam("var(--co-space-4) var(--co-space-16)")).toBe(false);
    expect(bastam("var(--co-space-16) var(--co-space-4)")).toBe(false);
    // Nenhuma outra regra mexe no vão, e a borda de dentro continua nos 4px.
    const comVao = REGRAS.filter(
      (r) => r.seletores.some((s) => /\.co-task-bar(?![\w-])/.test(s)) && nomes(r.declaracoes).some((p) => /(^|-)gap$/.test(p)),
    );
    expect(comVao.map((r) => r.seletores)).toEqual([[".co-task-bar"]]);
    expect(avaliar(barra["padding"] ?? "", SEM_AREA)).toBe(4);
  });

  it("fica a 8px da área segura, nunca a menos de 12 da borda, e a tela reserva o lugar dela", () => {
    const de = (seletor: string, propriedade: string) => daRegra(seletor)[propriedade] ?? "";
    const iphone = aparelho(59, 0, 34, 0);
    const baixo = de(VIDRO.camada, "bottom");
    expect([avaliar(baixo, SEM_AREA), avaliar(baixo, iphone)]).toEqual([12, 42]);
    for (const [seletor, propriedade, folga] of [
      [VIDRO.reserva, "--co-screen-bottom", 24],
      [VIDRO.recuo, "scroll-padding-bottom", 24],
      [VIDRO.aviso, "bottom", 8],
    ] as const) {
      const valor = de(seletor, propriedade);
      expect(valor, `${seletor} lê o mesmo recuo da camada`).toContain(baixo);
      expect(avaliar(valor, iphone), seletor).toBe(60 + 42 + folga);
    }
    // O topo: a borda de rolagem acaba dentro do recuo, com e sem área segura.
    for (const area of [SEM_AREA, iphone]) {
      const borda = avaliar(de(".co-glass-edge", "height"), area);
      expect(avaliar(de(VIDRO.recuo, "scroll-padding-top"), area)).toBeGreaterThanOrEqual(borda);
    }
  });
});

describe("o contrato de medida da guarda do Basalto", () => {
  it("as três peças moram numa .co-glass-layer, e a classe externa chega a ela", () => {
    const { container } = render(
      <>
        <TabBar variant="glass" className="x" position="static" label="Principal" items={ITENS} value="hoje" onChange={nada} />
        <TaskBar className="x" position="static" primary={{ label: "Guardar" }} />
      </>,
    );
    expect([...container.querySelectorAll(".co-glass-layer")].map((c) => c.classList.contains("x"))).toEqual([true, true]);
    for (const peca of container.querySelectorAll(".co-glass")) expect(peca.closest(".co-glass-layer")).not.toBeNull();
  });

  it("--probe-ink deixa cada texto transparente, e --probe-icon tira o desenho, ligadas por classList", () => {
    const TIRA_O_ICONE = ".co-glass-layer--probe-icon svg";
    render(<App />);
    const textos = [...camada().querySelectorAll(".co-glass-label")];
    const icones = [...camada().querySelectorAll("svg")];
    expect([textos.length, icones.length]).toEqual([5, 5]);
    camada().classList.add("co-glass-layer--probe-ink");
    expect(new Set(textos.map((t) => getComputedStyle(t).color))).toEqual(new Set(["transparent"]));
    cleanup();

    render(<App />);
    camada().classList.add("co-glass-layer--probe-icon");
    // O happy-dom não calcula `visibility` num <svg>: prova-se que a regra o alcança.
    expect(daRegra(TIRA_O_ICONE)).toEqual({ visibility: "hidden !important" });
    const desenhos = [...camada().querySelectorAll("svg")];
    expect(desenhos.map((i) => i.matches(TIRA_O_ICONE))).toEqual([true, true, true, true, true]);
    const rotulos = [...camada().querySelectorAll(".co-glass-label")];
    expect(rotulos.map((t) => getComputedStyle(t).color)).not.toContain("transparent");
  });

  it("as classes não tocam no véu: ele é fundo, e não sombra de texto", () => {
    const daMedida = REGRAS.filter((r) => r.seletores.some((s) => s.includes("--probe-")));
    expect(daMedida.flatMap((r) => r.declaracoes)).toEqual([
      ["color", "transparent !important"],
      ["visibility", "hidden !important"],
    ]);
    // O véu e a pílula não estão dentro da tinta que elas apagam.
    for (const seletor of daMedida.flatMap((r) => r.seletores)) expect(seletor).not.toMatch(/\.co-glass(?![\w-])|__pill/);
    expect(daRegra(".co-glass::before")["background"]).toBeDefined();
    const comSombraDeTexto = REGRAS.filter((r) => nomes(r.declaracoes).includes("text-shadow"));
    expect(comSombraDeTexto).toEqual([]);
  });
});
