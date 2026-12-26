import { useLayoutEffect, type RefObject } from "react";

/**
 * A altura do que fica preso no topo, escrita no pai pelo CSSOM.
 *
 * O CSS precisa dela em dois lugares que não alcança sozinho: o recuo de
 * rolagem dos irmãos seguintes (o foco que chega pelo Tab não pode parar
 * debaixo da peça, WCAG 2.4.11) e a desistência, quando a letra ampliada faz a
 * peça passar de um terço da janela. No pai, e não no documento: duas telas
 * montadas juntas não disputam o mesmo número.
 */
export function useAlturaPresa(ref: RefObject<HTMLElement | null>, nome: string, ligada = true) {
  useLayoutEffect(() => {
    const peca = ref.current;
    const pai = peca?.parentElement;
    if (!ligada || !peca || !pai) return;
    let ultima = "";
    const medir = () => {
      const altura = `${Math.ceil(peca.getBoundingClientRect().height)}px`;
      if (altura === ultima) return;
      ultima = altura;
      pai.style.setProperty(nome, altura);
    };
    medir();
    const vigia = new ResizeObserver(medir);
    vigia.observe(peca);
    return () => {
      vigia.disconnect();
      pai.style.removeProperty(nome);
    };
  }, [ref, nome, ligada]);
}
