/// <reference types="vite/client" />
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState, type KeyboardEvent } from "react";
import { describe, expect, it, vi } from "vitest";
import { ListRow } from "./molecules/ListRow";
import { RadioGroup } from "./molecules/RadioGroup";
import { bloco } from "./test/folha";
import "./styles.css";

/**
 * O que as telas da F4 do Basalto pedem à Coluna (cartões slipalison/basalto#216,
 * #217, #218, #219 e #223). O happy-dom não faz layout: o pixel é do navegador,
 * e aqui se prova a árvore, o nome acessível, o teclado e a regra da folha.
 */

const regra = (seletor: string) => Object.fromEntries(bloco(seletor));

// ------------------------------------------------ a opção indisponível --

describe("a ListRow indisponível diz o motivo (ADR-007, adendo)", () => {
  const linha = (motivo: string | undefined, escolher = vi.fn()) => (
    <ListRow mark="single" unavailable={motivo} onClick={escolher}>
      Almoço
    </ListRow>
  );

  it("mostra o motivo à vista, e ele entra no nome que o leitor de tela ouve", () => {
    render(linha("Já está aqui"));
    const radio = screen.getByRole("radio", { name: /Almoço.*Já está aqui/ });
    expect(radio.querySelector(".co-list-row__reason")?.textContent).toBe("Já está aqui");
  });

  it("fica com aria-disabled, continua no foco e o toque não escolhe", () => {
    const escolher = vi.fn();
    render(linha("Já está aqui", escolher));
    const radio = screen.getByRole("radio");
    expect(radio.getAttribute("aria-disabled")).toBe("true");
    expect((radio as HTMLButtonElement).disabled).toBe(false);
    radio.focus();
    expect(document.activeElement).toBe(radio);
    fireEvent.click(radio);
    expect(escolher).not.toHaveBeenCalled();
  });

  it.each([undefined, ""])("sem motivo (%j) não há desligado: a linha escolhe, como antes", (motivo) => {
    const escolher = vi.fn();
    const { container } = render(linha(motivo, escolher));
    const radio = screen.getByRole("radio");
    expect(radio.hasAttribute("aria-disabled")).toBe(false);
    expect(container.querySelector(".co-list-row__reason")).toBeNull();
    fireEvent.click(radio);
    expect(escolher).toHaveBeenCalledTimes(1);
  });

  it("se vê indisponível sem apagar o texto: tinta 2, moldura tracejada, e nenhuma opacidade", () => {
    expect(regra('.co-list-row[aria-disabled="true"]')).toMatchObject({
      color: "var(--co-ink-2)",
      cursor: "not-allowed",
    });
    expect(regra('.co-list-row[aria-disabled="true"] .co-list-row__mark')).toMatchObject({
      "border-style": "dashed",
    });
    expect(regra('.co-list-row[aria-disabled="true"]')).not.toHaveProperty("opacity");
    // Com o motivo, o que está à direita desce em vez de espremer o texto (ADR-015).
    expect(regra('.co-list-row[aria-disabled="true"]')).toMatchObject({ "flex-wrap": "wrap" });
  });
});

// -------------------------------------------------------- o grupo de rádio --

const REFEICOES = ["Café", "Almoço", "Lanche", "Jantar"] as const;

interface GrupoProps {
  inicial?: string;
  indisponivel?: string;
  arrows?: "select" | "focus";
  aoEscolher?: (nome: string) => void;
}

function Grupo({ inicial, indisponivel, arrows, aoEscolher }: Readonly<GrupoProps>) {
  const [escolhida, definir] = useState(inicial);
  return (
    <>
      <RadioGroup label="Em qual refeição?" {...(arrows ? { arrows } : {})}>
        {REFEICOES.map((nome) => (
          <ListRow
            key={nome}
            mark="single"
            selected={escolhida === nome}
            unavailable={indisponivel === nome ? "Já está aqui" : undefined}
            onClick={() => {
              definir(nome);
              aoEscolher?.(nome);
            }}
          >
            {nome}
          </ListRow>
        ))}
      </RadioGroup>
      <button type="button">Depois</button>
    </>
  );
}

const radio = (nome: string) => screen.getByRole("radio", { name: new RegExp(`^${nome}`) });
/** As refeições que são parada de Tab. */
const paradas = () =>
  screen
    .getAllByRole("radio")
    .filter((r) => r.tabIndex === 0)
    .map((r) => r.textContent);
const marcadas = () =>
  screen
    .getAllByRole("radio")
    .filter((r) => r.getAttribute("aria-checked") === "true")
    .map((r) => r.textContent);

describe("o RadioGroup dá o teclado do radiogroup (ADR-007, adendo)", () => {
  it("é um radiogroup com o nome do rótulo", () => {
    render(<Grupo />);
    expect(screen.getByRole("radiogroup", { name: "Em qual refeição?" })).toBeTruthy();
  });

  it("um Tab só: entra na escolhida, e o seguinte já sai do grupo", async () => {
    const pessoa = userEvent.setup();
    render(<Grupo inicial="Lanche" />);
    expect(paradas()).toEqual(["Lanche"]);
    await pessoa.tab();
    expect(document.activeElement).toBe(radio("Lanche"));
    await pessoa.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Depois" }));
    await pessoa.tab({ shift: true });
    expect(document.activeElement).toBe(radio("Lanche"));
  });

  it("sem escolha, o Tab entra na primeira disponível e não marca nada", async () => {
    const pessoa = userEvent.setup();
    const aoEscolher = vi.fn();
    render(<Grupo indisponivel="Café" aoEscolher={aoEscolher} />);
    await pessoa.tab();
    expect(document.activeElement).toBe(radio("Almoço"));
    expect(marcadas()).toEqual([]);
    expect(aoEscolher).not.toHaveBeenCalled();
  });

  it.each([
    ["{ArrowDown}", "Lanche"],
    ["{ArrowRight}", "Lanche"],
    ["{ArrowUp}", "Café"],
    ["{ArrowLeft}", "Café"],
    ["{Home}", "Café"],
    ["{End}", "Jantar"],
  ])("%s leva o foco e a marca para %s", async (tecla, destino) => {
    const pessoa = userEvent.setup();
    render(<Grupo inicial="Almoço" />);
    await pessoa.tab();
    await pessoa.keyboard(tecla);
    expect(document.activeElement).toBe(radio(destino));
    expect(marcadas()).toEqual([destino]);
    expect(paradas()).toEqual([destino]);
  });

  it("as setas dão a volta nas duas pontas", async () => {
    const pessoa = userEvent.setup();
    render(<Grupo inicial="Jantar" />);
    await pessoa.tab();
    await pessoa.keyboard("{ArrowDown}");
    expect(marcadas()).toEqual(["Café"]);
    await pessoa.keyboard("{ArrowUp}");
    expect(marcadas()).toEqual(["Jantar"]);
  });

  it("a indisponível recebe o foco, para o motivo ser ouvido, e a escolha fica onde estava", async () => {
    const pessoa = userEvent.setup();
    const aoEscolher = vi.fn();
    render(<Grupo inicial="Café" indisponivel="Almoço" aoEscolher={aoEscolher} />);
    await pessoa.tab();
    await pessoa.keyboard("{ArrowDown}");
    expect(document.activeElement).toBe(radio("Almoço"));
    expect(marcadas()).toEqual(["Café"]);
    expect(aoEscolher).not.toHaveBeenCalled();
    // Ela é a parada enquanto tem o foco: o Tab sai do grupo, sem voltar à marcada.
    await pessoa.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Depois" }));
    // Fora do grupo, a parada volta à marcada.
    expect(paradas()).toEqual(["Café"]);
  });

  it('com arrows="focus", as setas só andam, e o Espaço escolhe', async () => {
    const pessoa = userEvent.setup();
    const aoEscolher = vi.fn();
    render(<Grupo arrows="focus" aoEscolher={aoEscolher} />);
    await pessoa.tab();
    await pessoa.keyboard("{ArrowDown}{ArrowDown}");
    expect(document.activeElement).toBe(radio("Lanche"));
    expect(aoEscolher).not.toHaveBeenCalled();
    await pessoa.keyboard(" ");
    expect(aoEscolher).toHaveBeenCalledExactlyOnceWith("Lanche");
  });

  it("a seta com Alt, Ctrl ou Meta é do navegador, e a tecla que não anda passa", () => {
    const aoEscolher = vi.fn();
    render(<Grupo inicial="Almoço" aoEscolher={aoEscolher} />);
    for (const modificador of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }]) {
      expect(fireEvent.keyDown(radio("Almoço"), { key: "ArrowLeft", ...modificador })).toBe(true);
    }
    expect(fireEvent.keyDown(radio("Almoço"), { key: "a" })).toBe(true);
    expect(aoEscolher).not.toHaveBeenCalled();
  });

  it("os ouvintes de quem usa continuam, e o preventDefault dele cala o do grupo", () => {
    const onKeyDown = vi.fn((evento: KeyboardEvent) => evento.preventDefault());
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    const escolher = vi.fn();
    render(
      <RadioGroup aria-label="Tipo" onKeyDown={onKeyDown} onFocus={onFocus} onBlur={onBlur}>
        <ListRow mark="single" onClick={escolher}>
          Um
        </ListRow>
        <ListRow mark="single" onClick={escolher}>
          Dois
        </ListRow>
      </RadioGroup>,
    );
    act(() => radio("Um").focus());
    fireEvent.keyDown(radio("Um"), { key: "ArrowDown" });
    act(() => radio("Um").blur());
    expect([onKeyDown, onFocus, onBlur].map((ouvinte) => ouvinte.mock.calls.length)).toEqual([1, 1, 1]);
    expect(escolher).not.toHaveBeenCalled();
  });

  it("a linha que chega depois, por estado de dentro, não vira uma segunda parada", async () => {
    let chegar = () => {};
    function Depois() {
      const [veio, definir] = useState(false);
      chegar = () => definir(true);
      return veio ? (
        <ListRow mark="single" onClick={vi.fn()}>
          Ceia
        </ListRow>
      ) : null;
    }
    render(
      <RadioGroup aria-label="Refeição">
        <ListRow mark="single" onClick={vi.fn()}>
          Café
        </ListRow>
        <Depois />
      </RadioGroup>,
    );
    act(() => chegar());
    await waitFor(() => expect(paradas()).toEqual(["Café"]));
    expect(radio("Ceia").tabIndex).toBe(-1);
  });

  it("o erro que aparece no grupo sem rótulo não perde o teclado", async () => {
    const pessoa = userEvent.setup();
    function ComErro() {
      const [escolhida, definir] = useState<string>();
      return (
        <RadioGroup aria-label="Refeição" error={escolhida ? "Essa refeição está cheia." : undefined}>
          {REFEICOES.map((nome) => (
            <ListRow key={nome} mark="single" selected={escolhida === nome} onClick={() => definir(nome)}>
              {nome}
            </ListRow>
          ))}
        </RadioGroup>
      );
    }
    render(<ComErro />);
    await pessoa.tab();
    await pessoa.keyboard(" ");
    expect(screen.getByText("Essa refeição está cheia.")).toBeTruthy();
    expect(paradas()).toEqual(["Café"]);
  });
});
