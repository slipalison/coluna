import { render, screen } from "@testing-library/react";
import axe from "axe-core";
import { describe, expect, it } from "vitest";
import { Activity } from "./atoms/Activity";
import { Button } from "./atoms/Button";
import { StatusLine } from "./molecules/StatusLine";
import { bloco, dentroDe, REGRAS } from "./test/folha";
import "./styles.css";

describe("Activity: a espera que passa de 1 s", () => {
  it("sem nome é só desenho; com nome, o leitor de tela o diz", () => {
    const { container } = render(<Activity />);
    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
    render(<Activity label="Gravando a receita" size="lg" />);
    expect(screen.getByRole("img", { name: "Gravando a receita" })).toHaveAttribute("data-size", "lg");
  });

  it("gira sem parar, e só o transform se mexe", () => {
    expect(Object.fromEntries(bloco(".co-activity"))["animation"]).toBe(
      "co-girar var(--co-duration-roll) linear infinite",
    );
  });

  it("nas cores do sistema, a máscara abre o quarto que a borda transparente perdeu", () => {
    const forcadas = dentroDe("@media (forced-colors: active)").filter((r) => r.seletores.includes(".co-root .co-activity"));
    expect(forcadas.flatMap((r) => r.declaracoes)).toEqual([
      ["-webkit-mask-image", "conic-gradient(from 45deg, transparent 90deg, #000 0)"],
      ["mask-image", "conic-gradient(from 45deg, transparent 90deg, #000 0)"],
    ]);
  });

  it("com menos movimento não gira, e não para: esmaece e volta", () => {
    const regra = dentroDe("@media (prefers-reduced-motion: reduce)").find((r) =>
      r.seletores.includes(".co-root .co-activity"),
    );
    expect(Object.fromEntries(regra?.declaracoes ?? [])["animation"]).toMatch(/^co-skeleton-pulso .* infinite alternate/);
  });
});

describe("StatusLine: a frase que troca no mesmo lugar", () => {
  const FRASES = ["Guardado neste aparelho", "Não deu para guardar. Verifique o espaço livre."] as const;

  it("a região viva existe antes da primeira frase, e é a mesma depois", () => {
    const { rerender } = render(<StatusLine reserve={FRASES} />);
    const regiao = screen.getByRole("status");
    expect(regiao).toHaveTextContent("");
    rerender(
      <StatusLine reserve={FRASES} tone="done">
        {FRASES[0]}
      </StatusLine>,
    );
    expect(screen.getByRole("status")).toBe(regiao);
    expect(regiao).toHaveTextContent(FRASES[0]);
  });

  it("as frases possíveis reservam a altura na mesma célula, sem serem lidas", () => {
    const { container } = render(<StatusLine reserve={FRASES} />);
    const reservas = [...container.querySelectorAll(".co-status-line__reserve")];
    expect(reservas.map((r) => r.textContent)).toEqual([...FRASES]);
    expect(reservas.every((r) => r.getAttribute("aria-hidden") === "true")).toBe(true);
    const daCelula = REGRAS.find((r) => r.seletores.join() === ".co-status-line__now,.co-status-line__reserve");
    expect(Object.fromEntries(daCelula?.declaracoes ?? [])["grid-area"]).toBe("1 / 1");
    expect(Object.fromEntries(bloco(".co-status-line__reserve"))["visibility"]).toBe("hidden");
  });

  it.each([
    ["busy", ".co-activity"],
    ["done", ".co-icon"],
    ["error", ".co-icon"],
  ] as const)("%s tem o sinal dele, e não só a cor", (tone, sinal) => {
    render(<StatusLine tone={tone}>Agora</StatusLine>);
    expect(screen.getByRole("status").querySelector(sinal)).not.toBeNull();
  });

  it("a linha para antes dos 80 caracteres", () => {
    expect(Object.fromEntries(bloco(".co-status-line__place"))["max-width"]).toBe("52ch");
  });

  it("a ação fica fora da região viva, e a peça passa no axe", async () => {
    const { container } = render(
      <StatusLine tone="error" reserve={FRASES} action={<Button variant="secondary">Tentar de novo</Button>}>
        {FRASES[1]}
      </StatusLine>,
    );
    expect(screen.getByRole("status")).not.toContainElement(screen.getByRole("button", { name: "Tentar de novo" }));
    const { violations } = await axe.run(container, { rules: { region: { enabled: false } } });
    expect(violations.map((v) => v.id)).toEqual([]);
  });
});
