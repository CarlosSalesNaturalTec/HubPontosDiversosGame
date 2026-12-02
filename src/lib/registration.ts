/**
 * Validação do cadastro (US 1.4, RF-06) — compartilhada entre o formulário
 * (mensagens por campo) e a API (fonte da verdade).
 */
import { z } from "zod";

export const UFS = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA",
  "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
] as const;

export const onlyDigits = (s: string) => s.replace(/\D/g, "");

const required = (label: string, max: number) =>
  z.string().trim().min(1, `Informe ${label}`).max(max, `Use até ${max} caracteres`);

export const registrationSchema = z.object({
  name: required("seu nome", 120),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Informe seu e-mail")
    .max(254)
    .email("E-mail inválido. Ex.: nome@empresa.com.br"),
  whatsapp: z
    .string()
    .transform(onlyDigits)
    .refine((d) => d.length === 10 || d.length === 11, "Informe o WhatsApp com DDD (10 ou 11 dígitos)"),
  organization: required("sua organização", 120),
  city: required("sua cidade", 80),
  uf: z.enum(UFS, { message: "Selecione a UF" }),
  consent: z.literal(true, { message: "É preciso autorizar o uso dos dados para ver o resultado" }),
  marketingOptIn: z.boolean().default(false),
});

export type RegistrationInput = z.input<typeof registrationSchema>;
export type Registration = z.output<typeof registrationSchema>;
export type FieldErrors = Partial<Record<keyof Registration, string>>;

export function validateRegistration(
  input: unknown,
): { ok: true; data: Registration } | { ok: false; errors: FieldErrors } {
  const r = registrationSchema.safeParse(input);
  if (r.success) return { ok: true, data: r.data };
  const errors: FieldErrors = {};
  for (const issue of r.error.issues) {
    const k = issue.path[0] as keyof Registration;
    errors[k] ??= issue.message;
  }
  return { ok: false, errors };
}

export function formatWhatsapp(digits: string): string {
  const d = onlyDigits(digits).slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}
