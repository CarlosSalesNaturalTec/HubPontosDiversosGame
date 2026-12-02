"use client";

/**
 * Painel do Operador de Estande (US 2.1): digitar ou ler o QR do visitante,
 * registrar o giro uma única vez e desfazer em até 5 minutos.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { SpinLookup } from "@/server/spin";
import { logoutAction } from "@/app/login/actions";
import { Wordmark } from "./brand";

interface Ev {
  id: string;
  name: string;
  slug: string;
  isTest: boolean;
}

const EVENT_KEY = "tc:operador:evento";
const fmt = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Bahia",
  });

/** Aceita o código puro ou a URL do QR (…/operador?c=XXX&e=slug). */
function parseScan(text: string): { code: string; slug?: string } {
  try {
    const u = new URL(text);
    return { code: u.searchParams.get("c") ?? "", slug: u.searchParams.get("e") ?? undefined };
  } catch {
    return { code: text };
  }
}

export function OperatorPanel(p: {
  userName: string;
  isAdmin: boolean;
  events: Ev[];
  initialCode: string;
  initialSlug: string;
}) {
  const [eventId, setEventId] = useState<string>(() => {
    const bySlug = p.events.find((e) => e.slug === p.initialSlug);
    return bySlug?.id ?? (p.events.length === 1 ? p.events[0].id : "");
  });
  const [code, setCode] = useState(p.initialCode.toUpperCase());
  const [lookup, setLookup] = useState<SpinLookup | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justRegistered, setJustRegistered] = useState(false);
  const [scanning, setScanning] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (eventId) return;
    try {
      const saved = localStorage.getItem(EVENT_KEY);
      if (saved && p.events.some((e) => e.id === saved)) setEventId(saved);
    } catch {
      /* ignora */
    }
  }, [eventId, p.events]);
  useEffect(() => {
    try {
      if (eventId) localStorage.setItem(EVENT_KEY, eventId);
    } catch {
      /* ignora */
    }
  }, [eventId]);

  const call = useCallback(
    async (action: "lookup" | "register" | "undo", c: string, evId = eventId) => {
      if (!evId || !c) return;
      setBusy(true);
      setError(null);
      try {
        const r = await fetch("/api/operador", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, eventId: evId, code: c }),
        });
        if (r.status === 401) {
          window.location.href = `/login?next=${encodeURIComponent("/operador")}`;
          return;
        }
        if (!r.ok) throw new Error(String(r.status));
        const data = (await r.json()) as { lookup: SpinLookup; registered?: boolean };
        setLookup(data.lookup);
        setJustRegistered(action === "register" && !!data.registered);
        requestAnimationFrame(() => resultRef.current?.focus());
      } catch {
        setError("Sem conexão. Tente novamente.");
      } finally {
        setBusy(false);
      }
    },
    [eventId],
  );

  // Abertura via QR lido pela câmera nativa: consulta automaticamente.
  const autoRan = useRef(false);
  useEffect(() => {
    if (autoRan.current || !p.initialCode || !eventId) return;
    autoRan.current = true;
    void call("lookup", p.initialCode, eventId);
  }, [p.initialCode, eventId, call]);

  function clear() {
    setCode("");
    setLookup(null);
    setJustRegistered(false);
    setError(null);
    inputRef.current?.focus();
  }

  const event = p.events.find((e) => e.id === eventId);

  return (
    <div className="mx-auto min-h-dvh max-w-lg px-4 pb-16">
      <header className="flex items-center justify-between gap-2 py-4">
        <Wordmark />
        <div className="flex items-center gap-3 text-sm">
          {p.isAdmin && (
            <a href="/admin" className="font-semibold text-brand underline-offset-4 hover:underline">
              Admin
            </a>
          )}
          <form action={logoutAction}>
            <button className="min-h-11 font-semibold text-ink-muted hover:text-indigo">Sair</button>
          </form>
        </div>
      </header>

      <h1 className="font-display text-3xl font-semibold text-indigo">Validar giro</h1>
      <p className="mt-1 text-ink-muted">Operador(a): {p.userName}</p>

      {p.events.length === 0 ? (
        <p role="alert" className="mt-6 rounded-2xl bg-raised p-5 font-medium text-indigo">
          Nenhum evento ativo no momento.
        </p>
      ) : (
        <>
          <label className="mt-6 grid gap-1.5">
            <span className="font-semibold text-indigo">Evento</span>
            <select
              value={eventId}
              onChange={(e) => {
                setEventId(e.target.value);
                setLookup(null);
              }}
              className="field-input"
            >
              <option value="">Selecione o evento…</option>
              {p.events.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                  {e.isTest ? " (teste)" : ""}
                </option>
              ))}
            </select>
          </label>

          <form
            className="mt-5 grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              void call("lookup", code);
            }}
          >
            <label htmlFor="code" className="font-semibold text-indigo">
              Código do visitante
            </label>
            <input
              ref={inputRef}
              id="code"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6));
                setLookup(null);
              }}
              autoCapitalize="characters"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              inputMode="text"
              maxLength={6}
              placeholder="ABC234"
              className="field-input min-h-16 text-center font-mono text-3xl tracking-[0.3em] uppercase"
            />
            <div className="grid grid-cols-2 gap-3">
              <button type="button" className="btn-secondary" disabled={!eventId} onClick={() => setScanning(true)}>
                Ler QR
              </button>
              <button className="btn-primary" disabled={!eventId || code.length !== 6 || busy}>
                {busy ? "…" : "Consultar"}
              </button>
            </div>
          </form>

          {error && (
            <p role="alert" className="mt-4 font-medium text-danger">
              {error}
            </p>
          )}

          <div ref={resultRef} tabIndex={-1} aria-live="polite" className="mt-6 outline-none">
            {lookup && <LookupCard lookup={lookup} justRegistered={justRegistered} busy={busy} eventName={event?.name} onRegister={() => call("register", code)} onUndo={() => call("undo", code)} onNext={clear} />}
          </div>
        </>
      )}

      {scanning && (
        <Scanner
          onClose={() => setScanning(false)}
          onResult={(text) => {
            setScanning(false);
            const { code: c, slug } = parseScan(text);
            const normalized = c.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
            const ev = slug ? p.events.find((e) => e.slug === slug) : undefined;
            if (ev && ev.id !== eventId) setEventId(ev.id);
            setCode(normalized);
            void call("lookup", normalized, ev?.id ?? eventId);
          }}
        />
      )}
    </div>
  );
}

function LookupCard(p: {
  lookup: SpinLookup;
  justRegistered: boolean;
  busy: boolean;
  eventName?: string;
  onRegister: () => void;
  onUndo: () => void;
  onNext: () => void;
}) {
  const { lookup } = p;
  if (lookup.status === "not_found")
    return (
      <div role="alert" className="rounded-3xl border-2 border-indigo/20 bg-raised p-6">
        <p className="text-xl font-semibold text-indigo">Código não encontrado neste evento</p>
        <p className="mt-1 text-ink-muted">Confira o código e o evento selecionado{p.eventName ? ` (${p.eventName})` : ""}.</p>
        <button onClick={p.onNext} className="btn-secondary mt-4 w-full">
          Novo código
        </button>
      </div>
    );

  const who = (
    <div>
      <p className="text-2xl font-semibold">{lookup.name}</p>
      <p className="mt-0.5 opacity-90">{lookup.profileName}</p>
      <p className="mt-2 font-mono text-lg tracking-[0.25em]">{lookup.code}</p>
    </div>
  );

  if (lookup.status === "available")
    return (
      <div className="rounded-3xl bg-raised p-6 text-indigo shadow-sm">
        {who}
        <button onClick={p.onRegister} disabled={p.busy} className="btn-primary mt-5 w-full">
          Registrar giro
        </button>
      </div>
    );

  if (p.justRegistered)
    return (
      <div role="status" className="rounded-3xl bg-ok p-6 text-white shadow-lg">
        <p className="text-3xl font-bold">✓ Giro liberado</p>
        <div className="mt-3">{who}</div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          {lookup.canUndo && (
            <button onClick={p.onUndo} disabled={p.busy} className="min-h-13 rounded-full border-2 border-white/70 font-semibold">
              Desfazer
            </button>
          )}
          <button onClick={p.onNext} className={`min-h-13 rounded-full bg-white font-semibold text-ok ${lookup.canUndo ? "" : "col-span-2"}`}>
            Próximo visitante
          </button>
        </div>
      </div>
    );

  return (
    <div role="alert" className="rounded-3xl bg-danger p-6 text-white shadow-lg">
      <p className="text-2xl font-bold">
        Giro já realizado em {fmt(lookup.spunAt)} por {lookup.operatorName}
      </p>
      <div className="mt-3">{who}</div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        {lookup.canUndo && (
          <button onClick={p.onUndo} disabled={p.busy} className="min-h-13 rounded-full border-2 border-white/70 font-semibold">
            Desfazer
          </button>
        )}
        <button onClick={p.onNext} className={`min-h-13 rounded-full bg-white font-semibold text-danger ${lookup.canUndo ? "" : "col-span-2"}`}>
          Próximo visitante
        </button>
      </div>
    </div>
  );
}

function Scanner({ onResult, onClose }: { onResult: (text: string) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [err, setErr] = useState<string | null>(null);
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;
  useEffect(() => {
    let stopped = false;
    let done = false;
    let scanner: { stop: () => void; destroy: () => void } | null = null;
    (async () => {
      try {
        const { default: QrScanner } = await import("qr-scanner"); // só carrega quando usado
        if (stopped || !videoRef.current) return;
        const s = new QrScanner(
          videoRef.current,
          (r) => {
            if (done) return;
            done = true;
            onResultRef.current(r.data);
          },
          {
          preferredCamera: "environment",
          highlightScanRegion: true,
            returnDetailedScanResult: true,
          },
        );
        scanner = s;
        await s.start();
      } catch {
        setErr("Não foi possível abrir a câmera. Digite o código.");
      }
    })();
    return () => {
      stopped = true;
      scanner?.stop();
      scanner?.destroy();
    };
  }, []);

  return (
    <div role="dialog" aria-modal="true" aria-label="Ler QR code" className="fixed inset-0 z-50 flex flex-col bg-black">
      <video ref={videoRef} className="h-full w-full flex-1 object-cover" muted playsInline />
      {err && <p role="alert" className="bg-white p-4 text-center font-medium text-danger">{err}</p>}
      <button onClick={onClose} className="m-4 min-h-13 rounded-full bg-white font-semibold text-indigo">
        Cancelar
      </button>
    </div>
  );
}
