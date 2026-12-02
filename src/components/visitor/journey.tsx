"use client";

/**
 * Jornada do visitante (US 1.1–1.7).
 * Todo o conteúdo chega com a página; perfil → necessidades → cadastro roda
 * localmente. Rede só em: Começar, cadastro e marcos do funil (beacon).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PublicSnapshot } from "@/lib/content";
import {
  type FieldErrors,
  formatWhatsapp,
  type Registration,
  UFS,
  validateRegistration,
} from "@/lib/registration";
import type { VisitorResult } from "@/server/journey";
import { A11yToolbar } from "../a11y-toolbar";
import { BrandDots, Constellation, Wordmark } from "../brand";
import { Progress } from "./progress";

type Step = "welcome" | "profile" | "needs" | "register" | "result" | "spin";
type Mode = "qr" | "tablet";
type Result = VisitorResult & { qrSvg: string };

interface Form {
  name: string;
  email: string;
  whatsapp: string;
  organization: string;
  city: string;
  uf: string;
  consent: boolean;
  marketingOptIn: boolean;
  website: string; // honeypot
}
const EMPTY_FORM: Form = {
  name: "",
  email: "",
  whatsapp: "",
  organization: "",
  city: "",
  uf: "",
  consent: false,
  marketingOptIn: false,
  website: "",
};

interface State {
  step: Step;
  journeyId: string | null;
  profileId: string | null;
  needIds: string[];
  form: Form;
  result: Result | null;
  completed: boolean;
}
const INITIAL: State = {
  step: "welcome",
  journeyId: null,
  profileId: null,
  needIds: [],
  form: EMPTY_FORM,
  result: null,
  completed: false,
};

const STEP_NUMBER: Record<Step, number> = { welcome: 0, profile: 1, needs: 2, register: 3, result: 4, spin: 5 };

function beacon(journeyId: string | null, step: "profile" | "needs" | "result" | "completed") {
  if (!journeyId) return;
  const url = `/api/j/${journeyId}/progress`;
  const body = JSON.stringify({ step });
  try {
    if (navigator.sendBeacon?.(url, new Blob([body], { type: "text/plain" }))) return;
  } catch {
    /* segue para fetch */
  }
  fetch(url, { method: "POST", body, keepalive: true }).catch(() => {});
}

export interface JourneyProps {
  slug: string;
  eventName: string;
  mode: Mode;
  idleSeconds: number;
  versionId: string;
  content: PublicSnapshot;
}

export function Journey(props: JourneyProps) {
  const { slug, mode } = props;
  const storageKey = `tc:journey:${slug}`;
  const [content, setContent] = useState(props.content);
  const [versionId, setVersionId] = useState(props.versionId);
  const [s, setS] = useState<State>(INITIAL);
  const [unavailable, setUnavailable] = useState(false);
  const t = (k: string) => content.texts[k] ?? "";

  // RNF-04: no celular, sobrevive a recarregamento/queda de conexão.
  useEffect(() => {
    if (mode !== "qr") return;
    try {
      const raw = sessionStorage.getItem(storageKey);
      if (raw) setS({ ...INITIAL, ...(JSON.parse(raw) as State) });
    } catch {
      /* ignora */
    }
  }, [mode, storageKey]);
  useEffect(() => {
    if (mode !== "qr") return;
    try {
      if (s.step === "welcome") sessionStorage.removeItem(storageKey);
      else sessionStorage.setItem(storageKey, JSON.stringify(s));
    } catch {
      /* ignora */
    }
  }, [s, mode, storageKey]);

  const reset = useCallback(() => {
    setS(INITIAL);
    window.scrollTo({ top: 0 });
  }, []);

  const go = (step: Step) => {
    setS((p) => ({ ...p, step }));
    window.scrollTo({ top: 0 });
  };

  // ─── Modo tablet: inatividade e reinício (US 1.7) ───
  const [idlePrompt, setIdlePrompt] = useState<number | null>(null);
  const lastActivity = useRef(Date.now());
  useEffect(() => {
    if (mode !== "tablet") return;
    const bump = () => {
      lastActivity.current = Date.now();
    };
    const evs = ["pointerdown", "keydown", "input", "scroll", "touchstart"] as const;
    evs.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    return () => evs.forEach((e) => window.removeEventListener(e, bump));
  }, [mode]);
  useEffect(() => {
    if (mode !== "tablet" || s.step === "welcome") return;
    if (s.completed) {
      const id = setTimeout(reset, (content.settings.tablet_reinicio_apos_conclusao_segundos ?? 20) * 1000);
      return () => clearTimeout(id);
    }
    lastActivity.current = Date.now();
    const id = setInterval(() => {
      const idle = (Date.now() - lastActivity.current) / 1000;
      if (idle >= props.idleSeconds) setIdlePrompt((p) => (p === null ? 10 : p));
    }, 1000);
    return () => clearInterval(id);
  }, [mode, s.step, s.completed, props.idleSeconds, reset, content.settings]);
  useEffect(() => {
    if (idlePrompt === null) return;
    if (idlePrompt <= 0) {
      setIdlePrompt(null);
      reset();
      return;
    }
    const id = setTimeout(() => setIdlePrompt((p) => (p === null ? null : p - 1)), 1000);
    return () => clearTimeout(id);
  }, [idlePrompt, reset]);

  // ─── Foco no título a cada etapa (leitor de tela / teclado) ───
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (s.step !== "welcome") headingRef.current?.focus();
  }, [s.step]);

  // ─── Começar ───
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState(false);
  async function start() {
    setStarting(true);
    setStartError(false);
    try {
      const r = await fetch("/api/j/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, mode, versionId }),
      });
      if (r.status === 409) return setUnavailable(true);
      if (!r.ok) throw new Error(String(r.status));
      const data = (await r.json()) as { journeyId: string; versionId: string; content?: PublicSnapshot };
      if (data.content) {
        setContent(data.content);
        setVersionId(data.versionId);
      }
      setS({ ...INITIAL, journeyId: data.journeyId, step: "profile" });
    } catch {
      setStartError(true);
    } finally {
      setStarting(false);
    }
  }

  const profile = content.profiles.find((p) => p.id === s.profileId) ?? null;
  const needs = useMemo(
    () => content.needs.filter((n) => n.profileId === s.profileId),
    [content.needs, s.profileId],
  );
  const maxNeeds = content.settings.max_necessidades ?? 3;

  if (unavailable) return <Unavailable text={t("evento_indisponivel")} />;

  return (
    <div className="min-h-dvh">
      {idlePrompt !== null && (
        <IdleDialog
          text={t("tablet_inatividade") || "Ainda está aí?"}
          seconds={idlePrompt}
          onStay={() => {
            lastActivity.current = Date.now();
            setIdlePrompt(null);
          }}
        />
      )}

      {s.step === "welcome" && (
        <Welcome
          title={t("boas_vindas_titulo")}
          text={t("boas_vindas_texto")}
          button={t("boas_vindas_botao") || "Começar"}
          eventName={props.eventName}
          loading={starting}
          error={startError ? t("cadastro_sem_conexao") || "Sem conexão. Tente novamente." : null}
          onStart={start}
        />
      )}

      {s.step !== "welcome" && (
        <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-4 pb-32 sm:px-6">
          <header className="flex flex-wrap items-center justify-between gap-2 py-4">
            <Wordmark />
            <A11yToolbar />
          </header>
          <Progress step={STEP_NUMBER[s.step]} />

          <main key={s.step} className="tc-enter mt-8 flex-1">
            {s.step === "profile" && (
              <StepProfile
                headingRef={headingRef}
                title={t("perfil_titulo")}
                text={t("perfil_texto")}
                profiles={content.profiles}
                selected={s.profileId}
                onSelect={(id) =>
                  setS((p) => ({ ...p, profileId: id, needIds: p.profileId === id ? p.needIds : [] }))
                }
              />
            )}
            {s.step === "needs" && profile && (
              <StepNeeds
                headingRef={headingRef}
                title={profile.isPartner ? t("parceria_titulo") : t("necessidades_titulo")}
                text={t("necessidades_texto")}
                limitText={t("necessidades_limite") || `Escolha até ${maxNeeds} opções`}
                needs={needs}
                max={maxNeeds}
                selected={s.needIds}
                onChange={(needIds) => setS((p) => ({ ...p, needIds }))}
              />
            )}
            {s.step === "register" && (
              <StepRegister
                headingRef={headingRef}
                t={t}
                form={s.form}
                onChange={(form) => setS((p) => ({ ...p, form }))}
                onSubmit={async (data) => {
                  const r = await fetch(`/api/j/${s.journeyId}/register`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      ...data,
                      website: s.form.website,
                      slug,
                      profileId: s.profileId,
                      needIds: s.needIds,
                    }),
                  });
                  if (r.status === 422) {
                    const body = (await r.json()) as { fields: FieldErrors };
                    return { fields: body.fields };
                  }
                  if (r.status === 409) {
                    const body = (await r.json()) as { error: string };
                    if (body.error === "event_unavailable") setUnavailable(true);
                    return { fatal: true };
                  }
                  if (r.status === 404) {
                    reset();
                    return { fatal: true };
                  }
                  if (!r.ok) throw new Error(String(r.status));
                  const result = (await r.json()) as Result;
                  setS((p) => ({ ...p, result, step: "result" }));
                  window.scrollTo({ top: 0 });
                  beacon(s.journeyId, "result");
                  return {};
                }}
              />
            )}
            {s.step === "result" && s.result && <StepResult headingRef={headingRef} t={t} result={s.result} />}
            {s.step === "spin" && s.result && (
              <StepSpin
                headingRef={headingRef}
                t={t}
                result={s.result}
                completed={s.completed}
                tablet={mode === "tablet"}
                restartSeconds={content.settings.tablet_reinicio_apos_conclusao_segundos ?? 20}
                onComplete={() => {
                  beacon(s.journeyId, "completed");
                  setS((p) => ({ ...p, completed: true }));
                }}
                onRestart={reset}
              />
            )}
          </main>

          {/* Barra de ações fixa (alcance do polegar) */}
          {s.step !== "spin" && s.step !== "register" && (
            <nav
              aria-label="Navegação da jornada"
              className="fixed inset-x-0 bottom-0 border-t border-indigo/10 bg-surface/90 backdrop-blur"
            >
              <div className="mx-auto flex max-w-2xl flex-wrap gap-3 px-4 py-3 sm:px-6">
                {(s.step === "profile" || s.step === "needs") && (
                  <button
                    type="button"
                    onClick={() => go(s.step === "profile" ? "welcome" : "profile")}
                    className="btn-secondary"
                  >
                    Voltar
                  </button>
                )}
                {s.step === "profile" && (
                  <button
                    type="button"
                    disabled={!s.profileId}
                    onClick={() => {
                      beacon(s.journeyId, "profile");
                      go("needs");
                    }}
                    className="btn-primary flex-1"
                  >
                    Continuar
                  </button>
                )}
                {s.step === "needs" && (
                  <button
                    type="button"
                    disabled={s.needIds.length === 0}
                    onClick={() => {
                      beacon(s.journeyId, "needs");
                      go("register");
                    }}
                    className="btn-primary flex-1"
                  >
                    Continuar
                  </button>
                )}
                {s.step === "result" && (
                  <button type="button" onClick={() => go("spin")} className="btn-primary flex-1">
                    {t("resultado_botao") || "Continuar"}
                  </button>
                )}
              </div>
            </nav>
          )}
          {s.step === "register" && (
            <div className="mt-4">
              <button type="button" onClick={() => go("needs")} className="btn-ghost">
                ← Voltar
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Telas ──────────────────────────────────────────────────────────────────

type HeadingRef = React.RefObject<HTMLHeadingElement | null>;

function StepHeading({ headingRef, title, text }: { headingRef: HeadingRef; title: string; text?: string }) {
  return (
    <div className="mb-6">
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="font-display text-3xl leading-tight font-semibold text-indigo outline-none sm:text-4xl"
      >
        {title}
      </h1>
      {text && <p className="mt-2 text-lg text-ink-muted">{text}</p>}
    </div>
  );
}

function Welcome(p: {
  title: string;
  text: string;
  button: string;
  eventName: string;
  loading: boolean;
  error: string | null;
  onStart: () => void;
}) {
  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-indigo text-white">
      <Constellation className="pointer-events-none absolute -top-6 left-1/2 -z-10 w-[640px] max-w-none -translate-x-1/2 opacity-90 sm:w-[880px]" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-2/3 bg-gradient-to-t from-[#1c0b45] to-transparent"
      />
      <header className="mx-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-6">
        <Wordmark tone="light" />
        <A11yToolbar tone="dark" />
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-end px-4 pt-24 pb-8 sm:px-6 sm:pt-40 sm:pb-16">
        <p className="tc-enter text-sm font-medium tracking-[0.18em] text-lilas uppercase">{p.eventName}</p>
        <h1 className="tc-enter mt-3 font-display text-[2.75rem] leading-[1.05] font-semibold text-balance sm:text-6xl">
          {p.title}
        </h1>
        <p className="tc-enter mt-4 max-w-lg text-lg text-white/85 sm:text-xl">{p.text}</p>
        <div className="tc-enter mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={p.onStart}
            disabled={p.loading}
            className="min-h-14 rounded-full bg-white px-10 text-lg font-semibold text-indigo shadow-lg shadow-black/20 transition hover:bg-lilas/90 disabled:opacity-70"
          >
            {p.loading ? "Preparando…" : p.button}
          </button>
          <span className="inline-flex items-center justify-center gap-2 text-white/80 sm:justify-start">
            <svg aria-hidden viewBox="0 0 20 20" className="size-4">
              <circle cx="10" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="1.8" />
              <path d="M10 7v4l2.5 2M8 2h4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            leva cerca de 2 minutos
          </span>
        </div>
        {p.error && (
          <p role="alert" className="mt-4 rounded-xl bg-white/10 px-4 py-3 text-white">
            {p.error}
          </p>
        )}
      </main>
    </div>
  );
}

function StepProfile(p: {
  headingRef: HeadingRef;
  title: string;
  text: string;
  profiles: PublicSnapshot["profiles"];
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <fieldset>
      <legend className="contents">
        <StepHeading headingRef={p.headingRef} title={p.title} text={p.text} />
      </legend>
      <div className="tc-stagger grid gap-3">
        {p.profiles.map((pr) => (
          <label key={pr.id} className="choice-card">
            <input
              type="radio"
              name="perfil"
              value={pr.id}
              checked={p.selected === pr.id}
              onChange={() => p.onSelect(pr.id)}
              className="sr-only"
            />
            <span className="choice-mark rounded-full" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block text-lg leading-snug font-semibold text-indigo">{pr.name}</span>
              {pr.description && <span className="mt-1 block text-ink-muted">{pr.description}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function StepNeeds(p: {
  headingRef: HeadingRef;
  title: string;
  text: string;
  limitText: string;
  needs: PublicSnapshot["needs"];
  max: number;
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const [warn, setWarn] = useState(false);
  return (
    <fieldset>
      <legend className="contents">
        <StepHeading headingRef={p.headingRef} title={p.title} text={p.text} />
      </legend>
      <div className="mb-4 flex items-center justify-between gap-4">
        <span className="text-sm font-medium text-ink-muted">
          {p.selected.length} de {p.max} escolhidas
        </span>
        <span role="status" aria-live="assertive" className="text-sm font-semibold text-danger">
          {warn ? p.limitText : ""}
        </span>
      </div>
      <div className="tc-stagger grid gap-3">
        {p.needs.map((n) => {
          const checked = p.selected.includes(n.id);
          return (
            <label key={n.id} className="choice-card">
              <input
                type="checkbox"
                checked={checked}
                onChange={() => {
                  if (checked) {
                    setWarn(false);
                    p.onChange(p.selected.filter((x) => x !== n.id));
                  } else if (p.selected.length >= p.max) {
                    setWarn(false);
                    requestAnimationFrame(() => setWarn(true)); // re-anuncia
                  } else {
                    setWarn(false);
                    p.onChange([...p.selected, n.id]);
                  }
                }}
                className="sr-only"
              />
              <span className="choice-mark rounded-md" aria-hidden />
              <span className="min-w-0 flex-1 text-lg leading-snug font-medium text-indigo">{n.name}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

const FIELDS: {
  key: "name" | "email" | "whatsapp" | "organization";
  label: string;
  type?: string;
  autoComplete: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
}[] = [
  { key: "name", label: "Nome", autoComplete: "name" },
  { key: "email", label: "E-mail", type: "email", autoComplete: "email", inputMode: "email" },
  { key: "whatsapp", label: "WhatsApp (com DDD)", type: "tel", autoComplete: "tel-national", inputMode: "tel" },
  { key: "organization", label: "Organização", autoComplete: "organization" },
];

function StepRegister(p: {
  headingRef: HeadingRef;
  t: (k: string) => string;
  form: Form;
  onChange: (f: Form) => void;
  onSubmit: (data: Registration) => Promise<{ fields?: FieldErrors; fatal?: boolean }>;
}) {
  const { t, form } = p;
  const [errors, setErrors] = useState<FieldErrors>({});
  const [sending, setSending] = useState(false);
  const [offline, setOffline] = useState(false);
  const [policyOpen, setPolicyOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    p.onChange({ ...form, [k]: v });
    if (errors[k as keyof FieldErrors]) setErrors({ ...errors, [k]: undefined });
  };

  async function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const v = validateRegistration(form);
    if (!v.ok) {
      setErrors(v.errors);
      const first = Object.keys(v.errors)[0];
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus());
      return;
    }
    setSending(true);
    setOffline(false);
    try {
      const r = await p.onSubmit(v.data);
      if (r.fields) setErrors(r.fields);
    } catch {
      setOffline(true); // US 1.4 C6: dados preservados no estado
    } finally {
      setSending(false);
    }
  }

  const errorCount = Object.values(errors).filter(Boolean).length;

  return (
    <form ref={formRef} onSubmit={submit} noValidate>
      <StepHeading headingRef={p.headingRef} title={t("cadastro_titulo")} text={t("cadastro_texto")} />
      {errorCount > 0 && (
        <p role="alert" className="mb-4 rounded-xl border border-danger/30 bg-white px-4 py-3 font-medium text-danger">
          Confira {errorCount === 1 ? "o campo destacado" : `os ${errorCount} campos destacados`}.
        </p>
      )}
      <div className="grid gap-4 rounded-[var(--radius)] bg-raised p-5 shadow-sm sm:p-6">
        {FIELDS.map((f) => (
          <Field
            key={f.key}
            name={f.key}
            label={f.label}
            error={errors[f.key]}
            input={
              <input
                id={`f-${f.key}`}
                name={f.key}
                type={f.type ?? "text"}
                inputMode={f.inputMode}
                autoComplete={f.autoComplete}
                value={f.key === "whatsapp" ? formatWhatsapp(form.whatsapp) : form[f.key]}
                onChange={(e) => set(f.key, e.target.value)}
                aria-invalid={!!errors[f.key]}
                aria-describedby={errors[f.key] ? `e-${f.key}` : undefined}
                className="field-input"
              />
            }
          />
        ))}
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,6rem)] gap-3">
          <Field
            name="city"
            label="Cidade"
            error={errors.city}
            input={
              <input
                id="f-city"
                name="city"
                autoComplete="address-level2"
                value={form.city}
                onChange={(e) => set("city", e.target.value)}
                aria-invalid={!!errors.city}
                aria-describedby={errors.city ? "e-city" : undefined}
                className="field-input"
              />
            }
          />
          <Field
            name="uf"
            label="UF"
            error={errors.uf}
            input={
              <select
                id="f-uf"
                name="uf"
                autoComplete="address-level1"
                value={form.uf}
                onChange={(e) => set("uf", e.target.value)}
                aria-invalid={!!errors.uf}
                aria-describedby={errors.uf ? "e-uf" : undefined}
                className="field-input"
              >
                <option value="">—</option>
                {UFS.map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </select>
            }
          />
        </div>
        {/* Honeypot (fora da tela e da árvore de acessibilidade) */}
        <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden">
          <label>
            Site
            <input
              tabIndex={-1}
              autoComplete="off"
              value={form.website}
              onChange={(e) => set("website", e.target.value)}
            />
          </label>
        </div>
      </div>

      <div className="mt-5 grid gap-3">
        <label className="check-row">
          <input
            type="checkbox"
            name="consent"
            checked={form.consent}
            onChange={(e) => set("consent", e.target.checked)}
            aria-describedby="consent-policy"
            className="check-input"
          />
          <span>
            {t("cadastro_consentimento")} <span className="sr-only">(obrigatório)</span>
          </span>
        </label>
        <button
          id="consent-policy"
          type="button"
          onClick={() => setPolicyOpen(true)}
          className="ml-10 w-fit text-left font-semibold text-brand underline underline-offset-4"
        >
          Como usamos seus dados
        </button>
        <label className="check-row">
          <input
            type="checkbox"
            name="marketingOptIn"
            checked={form.marketingOptIn}
            onChange={(e) => set("marketingOptIn", e.target.checked)}
            className="check-input"
          />
          <span>
            {t("cadastro_comunicacoes")} <span className="text-ink-muted">(opcional)</span>
          </span>
        </label>
      </div>

      {offline && (
        <div role="alert" className="mt-5 flex flex-wrap items-center gap-3 rounded-xl bg-indigo px-4 py-3 text-white">
          <span className="min-w-0 flex-1">{t("cadastro_sem_conexao") || "Sem conexão. Tente novamente."}</span>
          <button type="button" onClick={() => submit()} className="rounded-full bg-white px-5 py-2 font-semibold text-indigo">
            Tentar de novo
          </button>
        </div>
      )}

      <button type="submit" disabled={!form.consent || sending} className="btn-primary mt-6 w-full">
        {sending ? "Enviando…" : t("cadastro_botao") || "Ver meu resultado"}
      </button>

      {policyOpen && (
        <Dialog title="Como usamos seus dados" onClose={() => setPolicyOpen(false)}>
          <p className="whitespace-pre-line">{t("politica_dados")}</p>
        </Dialog>
      )}
    </form>
  );
}

function Field(p: { name: string; label: string; error?: string; input: React.ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={`f-${p.name}`} className="font-semibold text-indigo">
        {p.label}
      </label>
      {p.input}
      {p.error && (
        <p id={`e-${p.name}`} className="text-sm font-medium text-danger">
          {p.error}
        </p>
      )}
    </div>
  );
}

function StepResult({ headingRef, t, result }: { headingRef: HeadingRef; t: (k: string) => string; result: Result }) {
  return (
    <div>
      <section
        aria-labelledby="result-title"
        className="tc-pop relative isolate overflow-hidden rounded-[calc(var(--radius)*1.4)] bg-indigo px-6 py-10 text-white sm:px-10"
      >
        <span aria-hidden className="tc-burst absolute top-10 right-10 -z-10 size-40 rounded-full border-2 border-amarelo/60" />
        <span
          aria-hidden
          className="tc-burst absolute top-10 right-10 -z-10 size-40 rounded-full border-2 border-magenta/50"
          style={{ animationDelay: "0.25s" }}
        />
        <BrandDots />
        <p className="mt-6 text-sm font-medium tracking-[0.18em] text-lilas uppercase">
          {result.firstName ? `${result.firstName}, você é` : "Você é"}
        </p>
        <h1
          id="result-title"
          ref={headingRef}
          tabIndex={-1}
          className="mt-2 font-display text-4xl leading-tight font-semibold text-balance outline-none sm:text-5xl"
        >
          {result.title ?? result.profileName}
        </h1>
        {result.titleDescription && <p className="mt-4 max-w-lg text-lg text-white/85">{result.titleDescription}</p>}
      </section>

      {result.isPartner ? (
        <section className="mt-8">
          <h2 className="text-xl font-semibold text-indigo">Tipos de parceria que você escolheu</h2>
          <ul className="tc-stagger mt-4 grid gap-3">
            {result.partnershipTypes.map((p) => (
              <li key={p} className="rounded-2xl bg-raised px-5 py-4 text-lg font-medium text-indigo shadow-sm">
                {p}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-lg font-semibold text-brand">{t("resultado_parceiro")}</p>
        </section>
      ) : (
        <>
          {result.recommended.length > 0 && (
            <section className="mt-8" aria-labelledby="rec-h">
              <h2 id="rec-h" className="text-xl font-semibold text-indigo">
                {t("resultado_recomendado")}
              </h2>
              <ul className="tc-stagger mt-4 grid gap-3">
                {result.recommended.map((s, i) => (
                  <li key={s.id} className="flex gap-4 rounded-2xl bg-raised px-5 py-4 shadow-sm">
                    <span
                      aria-hidden
                      className="mt-1 grid size-8 shrink-0 place-items-center rounded-full bg-brand text-sm font-bold text-white"
                    >
                      {i + 1}
                    </span>
                    <span>
                      <span className="block text-lg leading-snug font-semibold text-indigo">{s.name}</span>
                      {s.description && <span className="mt-1 block text-ink-muted">{s.description}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {result.units?.length > 0 && (
            <section className="mt-8" aria-labelledby="units-h">
              <h2 id="units-h" className="text-xl font-semibold text-indigo">
                {t("resultado_unidades") || "Unidades do HUB indicadas para você"}
              </h2>
              <ul className="tc-stagger mt-4 grid gap-3 sm:grid-cols-2">
                {result.units.map((u) => (
                  <li key={u.id} className="rounded-2xl border-2 border-brand/30 bg-raised px-5 py-4 shadow-sm">
                    <span className="block text-lg leading-snug font-semibold text-indigo">{u.name}</span>
                    {u.description && <span className="mt-1 block text-ink-muted">{u.description}</span>}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {result.alsoInterested.length > 0 && (
            <section className="mt-8" aria-labelledby="also-h">
              <h2 id="also-h" className="text-lg font-semibold text-ink-muted">
                {t("resultado_complementar")}
              </h2>
              <ul className="mt-3 grid gap-2">
                {result.alsoInterested.map((s) => (
                  <li key={s.id} className="rounded-2xl border border-indigo/15 px-5 py-3 font-medium text-indigo">
                    {s.name}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function StepSpin(p: {
  headingRef: HeadingRef;
  t: (k: string) => string;
  result: Result;
  completed: boolean;
  tablet: boolean;
  restartSeconds: number;
  onComplete: () => void;
  onRestart: () => void;
}) {
  const { t, result } = p;
  return (
    <section className="tc-pop relative isolate -mx-4 overflow-hidden bg-indigo px-6 py-10 text-white sm:mx-0 sm:rounded-[calc(var(--radius)*1.4)] sm:px-10">
      <Constellation className="pointer-events-none absolute -top-10 -right-24 -z-10 w-[420px] opacity-50" />
      <h1
        ref={p.headingRef}
        tabIndex={-1}
        className="font-display text-[min(1.875rem,9.5vw)] leading-tight font-semibold text-balance outline-none sm:text-4xl"
      >
        {t("roleta_titulo")}
      </h1>
      <p className="mt-4 text-lg text-white/85">{t("roleta_texto")}</p>

      {result.alreadySpun && (
        <p role="status" className="mt-6 rounded-xl bg-white px-4 py-3 font-semibold text-indigo">
          {t("roleta_ja_girou")}
        </p>
      )}

      <div className="mt-8 grid min-w-0 items-center gap-6 rounded-3xl bg-white p-5 text-indigo sm:grid-cols-[1fr_auto] sm:p-6">
        <div>
          {result.firstName && <p className="text-lg font-semibold">{result.firstName}</p>}
          <p className="mt-1 text-sm font-medium tracking-[0.18em] text-ink-muted uppercase">Seu código</p>
          <p
            className="mt-1 font-mono text-[min(3.5rem,12vw)] leading-tight font-bold tracking-[0.2em] whitespace-nowrap"
            aria-label={`Código: ${result.code.split("").join(" ")}`}
          >
            {result.code}
          </p>
        </div>
        <div
          className="mx-auto w-full max-w-40 [&>svg]:h-auto [&>svg]:w-full"
          role="img"
          aria-label="QR code para a equipe validar seu giro"
          dangerouslySetInnerHTML={{ __html: result.qrSvg }}
        />
      </div>

      {!p.completed ? (
        <button
          type="button"
          onClick={p.onComplete}
          className="mt-8 min-h-14 w-full rounded-3xl bg-amarelo px-4 py-3 text-[min(1.125rem,6.5vw)] font-bold text-indigo shadow-lg shadow-black/20"
        >
          {t("roleta_botao")}
        </button>
      ) : (
        <div role="status" className="mt-8 rounded-2xl bg-white/10 px-5 py-4 text-center">
          <p className="text-lg font-semibold">Experiência concluída. Mostre este código à nossa equipe!</p>
          {p.tablet && (
            <>
              <p className="mt-1 text-white/80">A tela volta ao início em {p.restartSeconds} segundos.</p>
              <button type="button" onClick={p.onRestart} className="mt-3 font-semibold underline underline-offset-4">
                Voltar ao início agora
              </button>
            </>
          )}
        </div>
      )}
    </section>
  );
}

function Unavailable({ text }: { text: string }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-6 px-6">
      <BrandDots />
      <h1 className="font-display text-3xl font-semibold text-indigo">Travessia de Conexões</h1>
      <p className="text-lg text-ink-muted">
        {text || "Esta experiência não está disponível no momento."}
      </p>
    </main>
  );
}

function IdleDialog({ text, seconds, onStay }: { text: string; seconds: number; onStay: () => void }) {
  return (
    <Dialog title={text} onClose={onStay} actionLabel="Sim, continuar">
      <p>
        Sem resposta, a tela volta ao início em <strong>{seconds}</strong>{" "}
        {seconds === 1 ? "segundo" : "segundos"} e os dados não enviados serão apagados.
      </p>
    </Dialog>
  );
}

function Dialog(p: { title: string; children: React.ReactNode; onClose: () => void; actionLabel?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="dlg-title"
      onClose={p.onClose}
      className="m-auto w-[min(92vw,32rem)] rounded-3xl bg-raised p-0 text-ink shadow-2xl backdrop:bg-indigo/60 backdrop:backdrop-blur-sm"
    >
      <div className="max-h-[80dvh] overflow-y-auto p-6">
        <h2 id="dlg-title" className="font-display text-2xl font-semibold text-indigo">
          {p.title}
        </h2>
        <div className="mt-3 text-lg text-ink">{p.children}</div>
        <form method="dialog" className="mt-6">
          <button className="btn-primary w-full" autoFocus>
            {p.actionLabel ?? "Fechar"}
          </button>
        </form>
      </div>
    </dialog>
  );
}
