/**
 * O movimento que anda por `element.animate()` (ADR-024, ADR-026): a única
 * animação que precisa de número de tempo de execução (quanto um item andou,
 * de que ângulo um arco veio) e que a CSP `style-src 'self'` não barra.
 *
 * Os tempos e as curvas são os tokens da folha, lidos no elemento, para não
 * haver um segundo lugar com 260 ms escrito. Sem o token (fora do
 * `ThemeProvider`, num teste sem folha), vale o número da identidade.
 */

const RESERVA: Readonly<Record<string, string>> = {
  "--co-duration-quick": "160ms",
  "--co-duration-base": "260ms",
  "--co-duration-slow": "420ms",
  "--co-duration-roll": "700ms",
  "--co-duration-reduced": "120ms",
  "--co-ease-move": "cubic-bezier(0.65, 0, 0.35, 1)",
  "--co-ease-settle": "cubic-bezier(0.2, 0.8, 0.2, 1)",
  "--co-ease-exit": "cubic-bezier(0.4, 0, 1, 1)",
};

/** O valor de um token de movimento no elemento, ou o da identidade. */
export function tokenDeMovimento(elemento: Element, nome: keyof typeof RESERVA | string): string {
  const lido = typeof getComputedStyle === "function" ? getComputedStyle(elemento).getPropertyValue(nome).trim() : "";
  return lido || RESERVA[nome] || "";
}

/** Um tempo do token em milissegundos (`"260ms"`, `"0.26s"`). */
export function milissegundos(elemento: Element, nome: string): number {
  const valor = tokenDeMovimento(elemento, nome);
  const numero = Number.parseFloat(valor);
  if (!Number.isFinite(numero)) return Number.parseFloat(RESERVA[nome] ?? "0");
  if (valor.endsWith("ms")) return numero;
  return valor.endsWith("s") ? numero * 1000 : numero;
}

/** Quem usa pediu menos movimento? */
export function movimentoReduzido(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** O elemento sabe animar? (o happy-dom não sabe; o navegador sabe.) */
export function podeAnimar(elemento: Element | null | undefined): elemento is Element & { animate: Element["animate"] } {
  return !!elemento && typeof (elemento as { animate?: unknown }).animate === "function";
}

/**
 * Desfaz uma animação no meio. A promessa `finished` rejeita, e quem não a
 * espera não quer um erro solto (o navegador o cala; o happy-dom não).
 */
export function cancelar(animacao: Animation | undefined): void {
  animacao?.finished?.catch(() => undefined);
  animacao?.cancel();
}
