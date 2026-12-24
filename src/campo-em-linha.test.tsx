import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Input } from "./atoms/Input";
import { Field } from "./molecules/Field";
import "./styles.css";

/**
 * O campo em linha com a letra ampliada (adendo do ADR-009). O nome quebra
 * entre palavras, e não no meio delas; quando a palavra mais longa não cabe ao
 * lado do campo, o campo desce. O happy-dom não faz layout: a prova é a regra
 * computada, e a medida em pixel, no navegador, está no adendo.
 */

afterEach(() => {
  for (const isca of document.head.querySelectorAll("style[data-isca]")) isca.remove();
});

/** O que faz o nome partir no meio ou o campo não descer. Vazio é o certo. */
function porQueParte(campo: HTMLElement): string[] {
  const estilo = (seletor: string) => getComputedStyle(campo.querySelector(seletor) as Element);
  const linha = estilo(".co-field__row");
  const texto = estilo(".co-field__text");
  const rotulo = estilo(".co-field__label .co-text");
  const controle = estilo(".co-field__control");
  const defeitos: string[] = [];
  if (linha.flexWrap !== "wrap") defeitos.push("a linha não empilha");
  if (texto.width !== "min-content") defeitos.push("a quebra não se mede pela palavra mais longa");
  // `anywhere` herdado (o painel das abas) parte a palavra onde quiser.
  if (texto.overflowWrap !== "break-word" || rotulo.overflowWrap === "anywhere") {
    defeitos.push("a palavra parte em qualquer ponto");
  }
  if (controle.flexGrow !== "1") defeitos.push("o campo empilhado não ocupa a linha");
  return defeitos;
}

function Gordura() {
  return (
    <div style={{ overflowWrap: "anywhere" }}>
      <Field label="Gordura corporal" hint="18 ou 18,5" layout="row">
        {(control) => <Input {...control} full unit="%" />}
      </Field>
    </div>
  );
}

const campo = () => screen.getByRole("textbox").closest(".co-field") as HTMLElement;

describe("o campo em linha quebra entre palavras e empilha quando não cabe", () => {
  it("a linha empilha, a medida é a palavra mais longa e o nome não parte à toa", () => {
    render(<Gordura />);
    expect(porQueParte(campo())).toEqual([]);
    expect(screen.getByRole("textbox", { name: "Gordura corporal" })).toHaveAccessibleDescription(expect.stringContaining("18 ou 18,5"));
  });

  it("o campo empilhado continua no seu layout: a regra é só do campo em linha", () => {
    render(
      <Field label="Gordura corporal">{(control) => <Input {...control} full />}</Field>,
    );
    expect(campo().querySelector(".co-field__row")).toBeNull();
  });

  it("a isca: a linha que não empilha da 2.5.2 reprova", () => {
    const isca = document.createElement("style");
    isca.dataset["isca"] = "";
    isca.textContent = `
      .co-field__row { flex-wrap: nowrap; }
      .co-field__text { flex: 1 1 auto; width: auto; overflow-wrap: anywhere; }
      .co-field__control { flex: 0 0 var(--co-field-row-control); }
    `;
    document.head.append(isca);
    render(<Gordura />);
    expect(porQueParte(campo())).toEqual([
      "a linha não empilha",
      "a quebra não se mede pela palavra mais longa",
      "a palavra parte em qualquer ponto",
      "o campo empilhado não ocupa a linha",
    ]);
  });
});
