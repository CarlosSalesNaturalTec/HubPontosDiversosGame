import { describe, expect, it } from "vitest";
import { formatWhatsapp, validateRegistration } from "./registration";

const valid = {
  name: "Ana Souza",
  email: " Ana@Empresa.com.br ",
  whatsapp: "(71) 99211-8045",
  organization: "Empresa X",
  city: "Salvador",
  uf: "BA",
  consent: true,
};

describe("cadastro (US 1.4)", () => {
  it("aceita cadastro válido e normaliza e-mail e WhatsApp", () => {
    const r = validateRegistration(valid);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data.email).toBe("ana@empresa.com.br");
      expect(r.data.whatsapp).toBe("71992118045");
      expect(r.data.marketingOptIn).toBe(false); // C4: não aceita comunicações
    }
  });

  it("aceita WhatsApp com 10 dígitos e recusa 9 ou 12", () => {
    expect(validateRegistration({ ...valid, whatsapp: "7132118045" }).ok).toBe(true);
    expect(validateRegistration({ ...valid, whatsapp: "713211804" }).ok).toBe(false);
    expect(validateRegistration({ ...valid, whatsapp: "719921180455" }).ok).toBe(false);
  });

  it("retorna mensagem específica por campo (C2)", () => {
    const r = validateRegistration({ ...valid, email: "ana@", name: " ", uf: "XX" });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(Object.keys(r.errors).sort()).toEqual(["email", "name", "uf"]);
      expect(r.errors.email).toMatch(/E-mail inválido/);
    }
  });

  it("exige consentimento (C3)", () => {
    const r = validateRegistration({ ...valid, consent: false });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.consent).toBeDefined();
  });

  it("formata WhatsApp durante a digitação", () => {
    expect(formatWhatsapp("71992118045")).toBe("(71) 99211-8045");
    expect(formatWhatsapp("7132118045")).toBe("(71) 3211-8045");
  });
});
