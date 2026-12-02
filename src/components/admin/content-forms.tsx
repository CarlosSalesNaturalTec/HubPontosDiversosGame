"use client";

import { useActionState, useId, useState } from "react";
import {
  deleteItem,
  type FormState,
  saveLinks,
  saveNeed,
  saveProfile,
  saveSolution,
  saveText,
  saveUnit,
} from "@/app/admin/conteudo/actions";

type Action = (s: FormState, f: FormData) => Promise<FormState>;

function Status({ state }: { state: FormState }) {
  if (state.error)
    return (
      <p role="alert" className="text-sm font-medium text-danger">
        {state.error}
      </p>
    );
  if (state.ok)
    return (
      <p role="status" className="text-sm font-semibold text-ok">
        ✓ {state.ok}
      </p>
    );
  return null;
}

/** Campo de texto com contador (US 3.4 C2): excesso bloqueia o envio. */
export function Counted(p: {
  name: string;
  label: string;
  max: number;
  defaultValue?: string | null;
  multiline?: boolean;
  required?: boolean;
  onOver?: (name: string, over: boolean) => void;
}) {
  const [value, setValue] = useState(p.defaultValue ?? "");
  const over = value.length > p.max;
  const id = useId();
  const common = {
    id,
    name: p.name,
    value,
    required: p.required,
    "aria-invalid": over,
    "aria-describedby": `${id}-count`,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setValue(e.target.value);
      p.onOver?.(p.name, e.target.value.length > p.max);
    },
    className: "field-input",
  };
  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold text-indigo">
          {p.label}
        </label>
        <span id={`${id}-count`} className={`text-xs tabular-nums ${over ? "font-bold text-danger" : "text-ink-muted"}`}>
          {value.length}/{p.max}
          {over && ` — excede em ${value.length - p.max}`}
        </span>
      </div>
      {p.multiline ? <textarea rows={3} {...common} className="field-input py-3" /> : <input {...common} />}
    </div>
  );
}

function useOver() {
  const [over, setOver] = useState<Record<string, boolean>>({});
  return {
    blocked: Object.values(over).some(Boolean),
    onOver: (n: string, o: boolean) => setOver((p) => ({ ...p, [n]: o })),
  };
}

function Shell(p: {
  action: Action;
  children: (onOver: (n: string, o: boolean) => void) => React.ReactNode;
  submit?: string;
  className?: string;
  extra?: React.ReactNode;
}) {
  const [state, action, pending] = useActionState(p.action, {});
  const { blocked, onOver } = useOver();
  return (
    <form action={action} className={p.className ?? "grid gap-4"}>
      {p.children(onOver)}
      <div className="flex flex-wrap items-center gap-4">
        <button className="btn-primary min-h-11 px-6 text-base" disabled={pending || blocked}>
          {pending ? "Salvando…" : (p.submit ?? "Salvar")}
        </button>
        {p.extra}
        <Status state={state} />
      </div>
    </form>
  );
}

function ActiveToggle({ defaultChecked }: { defaultChecked: boolean }) {
  return (
    <label className="check-row">
      <input type="checkbox" name="active" defaultChecked={defaultChecked} className="check-input" />
      <span className="font-medium">Ativo</span>
    </label>
  );
}

function OrderField({ defaultValue }: { defaultValue: number }) {
  return (
    <label className="grid gap-1.5">
      <span className="text-sm font-semibold text-indigo">Ordem de exibição</span>
      <input type="number" name="displayOrder" min={0} max={9999} defaultValue={defaultValue} className="field-input w-32" />
    </label>
  );
}

export function DeleteButton({ kind, id, label = "Excluir" }: { kind: string; id: string; label?: string }) {
  const [state, action, pending] = useActionState(deleteItem, {});
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!confirm("Excluir definitivamente? Itens já usados em jornadas não podem ser excluídos.")) e.preventDefault();
      }}
      className="flex flex-wrap items-center gap-3"
    >
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <button className="btn-ghost text-sm text-danger" disabled={pending}>
        {label}
      </button>
      <Status state={state} />
    </form>
  );
}

export interface ProfileValues {
  id?: string;
  name: string;
  description: string | null;
  title: string | null;
  titleDescription: string | null;
  displayOrder: number;
  active: boolean;
}

export function ProfileForm({ v }: { v?: ProfileValues }) {
  return (
    <Shell action={saveProfile}>
      {(onOver) => (
        <>
          {v?.id && <input type="hidden" name="id" value={v.id} />}
          <div className="grid gap-4 md:grid-cols-2">
            <Counted name="name" label="Nome" max={80} defaultValue={v?.name} required onOver={onOver} />
            <Counted name="title" label="Título do perfil (resultado)" max={40} defaultValue={v?.title} onOver={onOver} />
            <Counted name="description" label="Descrição curta" max={140} defaultValue={v?.description} multiline onOver={onOver} />
            <Counted name="titleDescription" label="Descrição do título" max={280} defaultValue={v?.titleDescription} multiline onOver={onOver} />
          </div>
          <div className="flex flex-wrap items-end gap-6">
            <OrderField defaultValue={v?.displayOrder ?? 99} />
            {v?.id && <ActiveToggle defaultChecked={v.active} />}
          </div>
        </>
      )}
    </Shell>
  );
}

export function NeedForm({ profileId, v }: { profileId: string; v?: { id: string; name: string; displayOrder: number; active: boolean } }) {
  return (
    <Shell action={saveNeed} className="grid gap-3">
      {(onOver) => (
        <>
          <input type="hidden" name="profileId" value={profileId} />
          {v?.id && <input type="hidden" name="id" value={v.id} />}
          <Counted name="name" label="Necessidade" max={140} defaultValue={v?.name} required onOver={onOver} />
          <div className="flex flex-wrap items-end gap-6">
            <OrderField defaultValue={v?.displayOrder ?? 99} />
            {v?.id && <ActiveToggle defaultChecked={v.active} />}
          </div>
        </>
      )}
    </Shell>
  );
}

export function SolutionForm({
  v,
  units,
}: {
  v?: { id: string; name: string; description: string | null; displayOrder: number; active: boolean; unitIds: string[] };
  units: { id: string; name: string; active: boolean }[];
}) {
  return (
    <Shell action={saveSolution} className="grid gap-3">
      {(onOver) => (
        <>
          {v?.id && <input type="hidden" name="id" value={v.id} />}
          <div className="grid gap-4 md:grid-cols-2">
            <Counted name="name" label="Nome" max={80} defaultValue={v?.name} required onOver={onOver} />
            <Counted name="description" label="Descrição curta (opcional)" max={140} defaultValue={v?.description} onOver={onOver} />
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-indigo">Unidades de negócio (ao menos uma)</legend>
            <div className="flex flex-wrap gap-2">
              {units.map((u) => (
                <label key={u.id} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-indigo/15 px-4 has-[:checked]:border-brand has-[:checked]:bg-brand/5">
                  <input type="checkbox" name="unit" value={u.id} defaultChecked={v?.unitIds.includes(u.id)} className="accent-[var(--brand)]" />
                  <span className="text-sm font-medium text-indigo">
                    {u.name}
                    {!u.active && " (inativa)"}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex flex-wrap items-end gap-6">
            <OrderField defaultValue={v?.displayOrder ?? 999} />
            {v?.id && <ActiveToggle defaultChecked={v.active} />}
          </div>
        </>
      )}
    </Shell>
  );
}

export function UnitForm({ v }: { v?: { id: string; name: string; description: string | null; displayOrder: number; active: boolean } }) {
  return (
    <Shell action={saveUnit} className="grid gap-3">
      {(onOver) => (
        <>
          {v?.id && <input type="hidden" name="id" value={v.id} />}
          <div className="grid gap-4 md:grid-cols-2">
            <Counted name="name" label="Nome" max={80} defaultValue={v?.name} required onOver={onOver} />
            <Counted name="description" label="Eixo de atuação" max={140} defaultValue={v?.description} onOver={onOver} />
          </div>
          <div className="flex flex-wrap items-end gap-6">
            <OrderField defaultValue={v?.displayOrder ?? 99} />
            {v?.id && <ActiveToggle defaultChecked={v.active} />}
          </div>
        </>
      )}
    </Shell>
  );
}

export function TextForm({ k, label, value, max }: { k: string; label: string; value: string; max: number }) {
  return (
    <Shell action={saveText} className="grid gap-3">
      {(onOver) => (
        <>
          <input type="hidden" name="key" value={k} />
          <Counted name="value" label={label} max={max} defaultValue={value} multiline={max > 80} required onOver={onOver} />
        </>
      )}
    </Shell>
  );
}

/** Editor de ligações necessidade → soluções (US 3.2 C1). */
export function LinksEditor(p: {
  needId: string;
  links: { solutionId: string; type: "principal" | "complementar" }[];
  solutions: { id: string; name: string; active: boolean }[];
}) {
  const [rows, setRows] = useState(p.links);
  const [adding, setAdding] = useState("");
  const name = (id: string) => p.solutions.find((s) => s.id === id);
  const available = p.solutions.filter((s) => !rows.some((r) => r.solutionId === s.id));
  return (
    <Shell action={saveLinks} submit="Salvar ligações" className="grid gap-4">
      {() => (
        <>
          <input type="hidden" name="needId" value={p.needId} />
          {rows.length === 0 && <p className="text-ink-muted">Nenhuma solução ligada.</p>}
          <ul className="grid gap-2">
            {rows.map((r, i) => {
              const s = name(r.solutionId);
              return (
                <li key={r.solutionId} className="flex flex-wrap items-center gap-3 rounded-2xl bg-surface px-4 py-2">
                  <input type="hidden" name="link" value={`${r.solutionId}:${r.type}`} />
                  <span className="min-w-0 flex-1 font-medium text-indigo">
                    {s?.name ?? r.solutionId}
                    {s && !s.active && <span className="ml-2 text-sm text-ink-muted">(inativa)</span>}
                  </span>
                  <label className="sr-only" htmlFor={`t-${r.solutionId}`}>
                    Tipo da ligação com {s?.name}
                  </label>
                  <select
                    id={`t-${r.solutionId}`}
                    value={r.type}
                    onChange={(e) =>
                      setRows(rows.map((x, j) => (j === i ? { ...x, type: e.target.value as typeof x.type } : x)))
                    }
                    className="field-input min-h-11 w-56 text-base"
                  >
                    <option value="principal">Principal (2 pts)</option>
                    <option value="complementar">Complementar (1 pt)</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setRows(rows.filter((_, j) => j !== i))}
                    className="btn-ghost text-sm text-danger"
                    aria-label={`Remover ${s?.name}`}
                  >
                    Remover
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap items-end gap-3">
            <label className="grid flex-1 gap-1.5">
              <span className="text-sm font-semibold text-indigo">Adicionar solução</span>
              <select value={adding} onChange={(e) => setAdding(e.target.value)} className="field-input">
                <option value="">Selecione…</option>
                {available.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                    {!s.active ? " (inativa)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              disabled={!adding}
              onClick={() => {
                setRows([...rows, { solutionId: adding, type: "principal" }]);
                setAdding("");
              }}
              className="btn-secondary min-h-12 text-base"
            >
              Adicionar
            </button>
          </div>
        </>
      )}
    </Shell>
  );
}
