import { randomInt } from "node:crypto";

/**
 * Código da roleta (RF-10): 6 caracteres, sem ambíguos (0/O, 1/I/L).
 * 31 símbolos ⇒ ~887 milhões de combinações. Unicidade por evento é garantida
 * pela restrição UNIQUE(event_id, code) no banco; em colisão, gerar de novo.
 */
export const SPIN_CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const SPIN_CODE_LENGTH = 6;

export function generateSpinCode(): string {
  let code = "";
  for (let i = 0; i < SPIN_CODE_LENGTH; i++) {
    code += SPIN_CODE_ALPHABET[randomInt(SPIN_CODE_ALPHABET.length)];
  }
  return code;
}

/** Normaliza o que o Operador digitou (minúsculas, espaços e hífens). */
export function normalizeSpinCode(input: string): string {
  return input.toUpperCase().replace(/[\s-]/g, "");
}

export function isValidSpinCodeFormat(code: string): boolean {
  return (
    code.length === SPIN_CODE_LENGTH && [...code].every((c) => SPIN_CODE_ALPHABET.includes(c))
  );
}
