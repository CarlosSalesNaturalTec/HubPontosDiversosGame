"use client";

import { useActionState, useState } from "react";
import {
  type ActionState,
  createEventAction,
  createUserAction,
  resetPasswordAction,
  updateEventAction,
} from "@/app/admin/actions";

function Feedback({ state }: { state: ActionState }) {
  if (state.error)
    return (
      <p role="alert" className="font-medium text-danger">
        {state.error}
      </p>
    );
  if (state.ok)
    return (
      <div role="status" className="rounded-xl bg-indigo/5 px-4 py-3 text-indigo">
        <p className="font-semibold">{state.ok}</p>
        {state.tempPassword && (
          <p className="mt-1">
            Senha provisória (exibida só agora — repasse ao usuário):{" "}
            <code className="rounded bg-white px-2 py-0.5 font-mono text-lg font-bold select-all">{state.tempPassword}</code>
          </p>
        )}
      </div>
    );
  return null;
}

export interface EventValues {
  id?: string;
  name: string;
  location: string | null;
  startsOn: string | null;
  endsOn: string | null;
  isTest: boolean;
  idleTimeoutSeconds: number;
}

export function EventForm({ initial, onDone }: { initial?: EventValues; onDone?: () => void }) {
  const [state, action, pending] = useActionState(
    async (prev: ActionState, form: FormData) => {
      const r = await (initial?.id ? updateEventAction : createEventAction)(prev, form);
      if (r.ok && onDone) onDone();
      return r;
    },
    {},
  );
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}
      <label className="grid gap-1.5 sm:col-span-2">
        <span className="font-semibold text-indigo">Nome do evento</span>
        <input name="name" required maxLength={120} defaultValue={initial?.name} className="field-input" />
      </label>
      <label className="grid gap-1.5 sm:col-span-2">
        <span className="font-semibold text-indigo">Local</span>
        <input name="location" maxLength={120} defaultValue={initial?.location ?? ""} className="field-input" />
      </label>
      <label className="grid gap-1.5">
        <span className="font-semibold text-indigo">Início</span>
        <input type="date" name="startsOn" required defaultValue={initial?.startsOn ?? ""} className="field-input" />
      </label>
      <label className="grid gap-1.5">
        <span className="font-semibold text-indigo">Fim</span>
        <input type="date" name="endsOn" required defaultValue={initial?.endsOn ?? ""} className="field-input" />
      </label>
      <label className="grid gap-1.5">
        <span className="font-semibold text-indigo">Inatividade no tablet (30–300 s)</span>
        <input
          type="number"
          name="idleTimeoutSeconds"
          min={30}
          max={300}
          defaultValue={initial?.idleTimeoutSeconds ?? 90}
          className="field-input"
        />
      </label>
      <label className="check-row self-end pb-3">
        <input type="checkbox" name="isTest" defaultChecked={initial?.isTest} className="check-input" />
        <span>Evento de teste (fora dos totais dos relatórios)</span>
      </label>
      <div className="grid gap-3 sm:col-span-2">
        <Feedback state={state} />
        <button className="btn-primary w-fit" disabled={pending}>
          {pending ? "Salvando…" : initial?.id ? "Salvar alterações" : "Criar evento"}
        </button>
      </div>
    </form>
  );
}

export function EditEventToggle({ values }: { values: EventValues }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="btn-ghost">
        {open ? "Fechar edição" : "Editar"}
      </button>
      {open && (
        <div className="mt-4 rounded-2xl border border-indigo/10 p-4">
          <EventForm initial={values} onDone={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}

export function UserForm() {
  const [state, action, pending] = useActionState(createUserAction, {});
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-[1fr_1fr_12rem_auto] sm:items-end">
      <label className="grid gap-1.5">
        <span className="font-semibold text-indigo">Nome</span>
        <input name="name" required className="field-input" />
      </label>
      <label className="grid gap-1.5">
        <span className="font-semibold text-indigo">E-mail</span>
        <input name="email" type="email" required className="field-input" />
      </label>
      <label className="grid gap-1.5">
        <span className="font-semibold text-indigo">Papel</span>
        <select name="role" className="field-input" defaultValue="operador">
          <option value="operador">Operador(a) de Estande</option>
          <option value="admin">Administrador(a)</option>
        </select>
      </label>
      <button className="btn-primary" disabled={pending}>
        {pending ? "Criando…" : "Criar"}
      </button>
      <div className="sm:col-span-4">
        <Feedback state={state} />
      </div>
    </form>
  );
}

export function ResetPasswordButton({ id }: { id: string }) {
  const [state, action, pending] = useActionState(resetPasswordAction, {});
  return (
    <form action={action} className="grid gap-2">
      <input type="hidden" name="id" value={id} />
      <button className="btn-ghost text-sm" disabled={pending}>
        Redefinir senha
      </button>
      <Feedback state={state} />
    </form>
  );
}
