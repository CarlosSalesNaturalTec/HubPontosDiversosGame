import { describe, expect, it } from "vitest";

// Verifica os pares texto/fundo usados na UI (RNF-06 / RNF-07, WCAG AA ≥ 4.5:1).
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function ratio(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

const pairs: [string, string, string][] = [
  ["índigo sobre cinza", "#281060", "#EAEAEA"],
  ["índigo sobre branco", "#281060", "#FFFFFF"],
  ["ink-muted sobre cinza", "#4A3D73", "#EAEAEA"],
  ["roxo sobre branco", "#602898", "#FFFFFF"],
  ["roxo sobre cinza", "#602898", "#EAEAEA"],
  ["branco sobre roxo", "#FFFFFF", "#602898"],
  ["branco sobre índigo", "#FFFFFF", "#281060"],
  ["lilás sobre índigo", "#B4A7D6", "#281060"],
  ["amarelo sobre índigo", "#F8C010", "#281060"],
  ["ok sobre branco", "#2F6B10", "#FFFFFF"],
  ["danger sobre branco", "#B0103F", "#FFFFFF"],
];

describe("contraste da paleta", () => {
  it.each(pairs)("%s ≥ 4.5:1", (_label, fg, bg) => {
    expect(ratio(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it("acentos claros reprovam como texto sobre fundo claro (regra RNF-07)", () => {
    for (const c of ["#F8C010", "#60A828", "#F08000"]) {
      expect(ratio(c, "#FFFFFF")).toBeLessThan(4.5);
    }
  });
});
