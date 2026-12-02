import { describe, expect, it } from "vitest";
import {
  generateSpinCode,
  isValidSpinCodeFormat,
  normalizeSpinCode,
  SPIN_CODE_ALPHABET,
} from "./spin-code";

describe("spin code", () => {
  it("alfabeto não contém caracteres ambíguos", () => {
    for (const c of "0O1IL") expect(SPIN_CODE_ALPHABET).not.toContain(c);
  });

  it("gera códigos válidos de 6 caracteres", () => {
    for (let i = 0; i < 1000; i++) expect(isValidSpinCodeFormat(generateSpinCode())).toBe(true);
  });

  it("normaliza entrada do operador", () => {
    expect(normalizeSpinCode(" ab3-k9m ")).toBe("AB3K9M");
    expect(isValidSpinCodeFormat(normalizeSpinCode("ab3k9m"))).toBe(true);
    expect(isValidSpinCodeFormat("AB0K9M")).toBe(false);
  });
});
