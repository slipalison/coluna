export interface ActivityProps {
  /**
   * O que está acontecendo, em texto, para quem não vê o giro: "Gravando a
   * receita". Só quando não há esse texto ao lado; com ele, deixe sem `label`,
   * e o giro sai `aria-hidden` (dito duas vezes, o leitor de tela repete).
   */
  label?: string;
  /** `md` (18px) fica na linha do texto; `lg` (28px), no meio de um bloco vazio. */
  size?: "md" | "lg";
  className?: string | undefined;
}

/**
 * O sinal de que o app ainda trabalha, para a espera que passa de 1 s (ADR-033).
 *
 * O `Skeleton` guarda o lugar do que vem e para de pulsar em 4,2 s; daí em
 * diante a tela parece travada. O giro não para enquanto a espera existir, e
 * anda na cor do texto em volta. Ele não diz quanto falta nem por quê: acima de
 * 10 s, a tela diz o que está fazendo e oferece cancelar.
 *
 * Com menos movimento, nada gira: o anel fica parado e só esmaece e volta.
 */
export function Activity({ label, size = "md", className }: Readonly<ActivityProps>) {
  const classe = className ? `co-activity ${className}` : "co-activity";
  const nome = label === undefined ? { "aria-hidden": true } : { role: "img", "aria-label": label };
  return <span className={classe} data-size={size === "md" ? undefined : size} {...nome} />;
}
