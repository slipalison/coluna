export interface BrandProps {
  /** O nome, em texto. É ele que o leitor de tela lê; o hexágono é desenho. */
  name?: string;
  className?: string | undefined;
}

/**
 * A marca: o hexágono da roda do sol e o nome, na Bricolage 800 (ADR-027).
 *
 * Mora no cabeçalho do `Rail`, no desktop; o celular não tem marca, porque a
 * cápsula de baixo já diz onde a pessoa está e o alto da tela é do título.
 *
 * O hexágono tem 26 × 30 px, o recorte por `clip-path` e o fundo
 * `--co-sun-wheel`: as cores das horas do dia em volta, na luminosidade do
 * tema. Ele sai `aria-hidden` — é sinal da casa, não informação —, e o nome é
 * texto, que escala com a letra da pessoa e o tradutor do navegador acha.
 */
export function Brand({ name = "Basalto", className }: Readonly<BrandProps>) {
  const classe = className ? `co-brand ${className}` : "co-brand";
  return (
    <span className={classe}>
      <span className="co-brand__mark" aria-hidden="true" />
      <span className="co-brand__name">{name}</span>
    </span>
  );
}
