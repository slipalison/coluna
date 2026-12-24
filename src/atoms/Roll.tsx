import { useLayoutEffect, useRef, useState } from "react";
import { milissegundos, movimentoReduzido, podeAnimar, tokenDeMovimento } from "../molecules/movimento";

/** `int`: 1.950. `dec`: 1,6. `signed`: +120, −15 (o sinal de menos, e não o hífen) e 0 sem sinal. */
export type RollFormat = "int" | "dec" | "signed";

export interface RollProps {
  /** O número, pronto: a peça não calcula nada, só o escreve. */
  value: number;
  format?: RollFormat;
  /** Quantas casas depois da vírgula. O padrão é 1 no `dec` e 0 nos outros. */
  decimals?: number | undefined;
  /**
   * A unidade presa ao número ("g", "kcal"): os dois saem como uma palavra só,
   * e nunca um numa linha e o outro na seguinte. Ela não rola.
   */
  unit?: string | undefined;
  className?: string | undefined;
}

/** O número em pt-BR, no formato pedido. O que não é número vira um travessão, e nunca "NaN" na tela. */
export function rollText(value: number, format: RollFormat = "int", decimals = format === "dec" ? 1 : 0): string {
  if (!Number.isFinite(value)) return "—";
  const modulo = Math.abs(value).toLocaleString("pt-BR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  // O zero, inclusive o que arredonda para zero, não tem sinal.
  if (!/[1-9]/.test(modulo)) return modulo;
  if (value < 0) return `−${modulo}`;
  return format === "signed" ? `+${modulo}` : modulo;
}

const ehDigito = (letra: string) => letra >= "0" && letra <= "9";

/** Os dígitos de trás para a frente: a unidade é sempre a posição 0, e continua a mesma coluna quando o número cresce. */
const digitosDoFim = (texto: string) => [...texto].filter(ehDigito).reverse();

const altura = (digito: string) => `translateY(${Number(digito) * -10}%)`;

interface Coluna {
  chave: string;
  letra: string;
  /** De que dígito a coluna parte; sem ele, é um sinal ou um separador, que não rola. */
  de?: string;
}

function colunas(de: string, para: string): Coluna[] {
  const antes = digitosDoFim(de);
  let posicao = digitosDoFim(para).length;
  return [...para].map((letra) => {
    if (!ehDigito(letra)) return { chave: `s${posicao}`, letra };
    posicao -= 1;
    return { chave: `d${posicao}`, letra, de: antes[posicao] ?? "0" };
  });
}

/**
 * O número que rola: quando o valor muda, cada dígito é uma coluna que desliza
 * do velho ao novo em 700 ms (`--co-duration-roll`), e diz "mudou, e quanto"
 * (a identidade). É para o número que muda e importa: as kcal, os gramas, o
 * fator (ADR-028).
 *
 * - **O número é texto de verdade**, o final, desde o primeiro instante: é o
 *   único texto da peça. As colunas são um desenho por cima (`aria-hidden`,
 *   com os algarismos na folha, e não no DOM), que só existe enquanto rola. O
 *   leitor de tela lê o valor final uma vez, e nenhum quadro.
 * - **Não rola ao abrir a tela**: um número que não mudou não tem o que dizer.
 * - **A largura é a do valor novo desde o começo**: quem a dá é o texto, e o
 *   desenho rola por cima. Ela não muda no meio da troca.
 * - **Herda a letra** de onde está (o `numeral` do `Text`, o `Stat`, uma
 *   linha), sempre com algarismos tabulares, para a largura não pular.
 * - **Com `prefers-reduced-motion`**, não rola: o valor novo esmaece em 120 ms.
 * - Se o valor muda no meio, cada coluna segue de onde está.
 */
export function Roll({ value, format = "int", decimals, unit, className }: Readonly<RollProps>) {
  const texto = rollText(value, format, decimals);
  // O espaço inquebrável: dentro do `nowrap` da peça, número e unidade são um só.
  const cauda = unit ? `\u00a0${unit}` : "";
  const numero = useRef<HTMLSpanElement>(null);
  const desenho = useRef<HTMLSpanElement>(null);
  const anterior = useRef(texto);
  /** Onde cada coluna estava quando o valor mudou no meio do caminho. */
  const paradas = useRef(new WeakMap<Element, string>());
  const [rolagem, definirRolagem] = useState<{ de: string; para: string } | null>(null);

  useLayoutEffect(() => {
    const de = anterior.current;
    if (de === texto) return;
    anterior.current = texto;
    const elemento = numero.current;
    if (!podeAnimar(elemento) || movimentoReduzido()) {
      definirRolagem(null);
      if (podeAnimar(elemento)) {
        elemento.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: milissegundos(elemento, "--co-duration-reduced"),
          easing: tokenDeMovimento(elemento, "--co-ease-settle"),
        });
      }
      return;
    }
    definirRolagem({ de, para: texto });
  }, [texto]);

  useLayoutEffect(() => {
    if (!rolagem) return;
    const andando: { faixa: HTMLElement; animacao: Animation }[] = [];
    for (const faixa of desenho.current?.querySelectorAll<HTMLElement>(".co-roll__strip") ?? []) {
      const partida = paradas.current.get(faixa) ?? altura(faixa.dataset["from"] ?? "0");
      const chegada = altura(faixa.dataset["to"] ?? "0");
      if (partida === chegada || !podeAnimar(faixa)) continue;
      const animacao = faixa.animate([{ transform: partida }, { transform: chegada }], {
        duration: milissegundos(faixa, "--co-duration-roll"),
        easing: tokenDeMovimento(faixa, "--co-ease-settle"),
      });
      andando.push({ faixa, animacao });
    }
    const primeira = andando[0]?.animacao;
    // Só o sinal mudou (+5 para −5): não há o que rolar.
    if (!primeira) definirRolagem(null);
    else primeira.onfinish = () => definirRolagem(null);
    return () => {
      for (const { faixa, animacao } of andando) {
        const onde = getComputedStyle(faixa).transform;
        if (onde && onde !== "none") paradas.current.set(faixa, onde);
        animacao.onfinish = null;
        animacao.cancel();
      }
    };
  }, [rolagem]);

  return (
    <span className={className ? `co-roll ${className}` : "co-roll"} data-rolling={rolagem ? "true" : undefined}>
      <span ref={numero} className="co-roll__text">
        {texto + cauda}
      </span>
      {rolagem ? (
        <span ref={desenho} className="co-roll__art" aria-hidden="true">
          {colunas(rolagem.de, rolagem.para).map(({ chave, letra, de }) => (
            <span key={chave} className="co-roll__cell" data-char={letra} data-digit={de === undefined ? undefined : "true"}>
              {de === undefined ? null : (
                <span className="co-roll__strip" data-from={de} data-to={letra} style={{ transform: altura(letra) }} />
              )}
            </span>
          ))}
          {cauda ? <span className="co-roll__cell" data-char={cauda} /> : null}
        </span>
      ) : null}
    </span>
  );
}
