"use client";

import { useActionState } from "react";
import { changePasswordAction, loginAction } from "@/app/login/actions";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(loginAction, {});
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <label className="grid gap-1.5">
        <span className="font-semibold text-indigo">E-mail</span>
        <input name="email" type="email" autoComplete="username" required className="field-input" />
      </label>
      <label className="grid gap-1.5">
        <span className="font-semibold text-indigo">Senha</span>
        <input name="password" type="password" autoComplete="current-password" required className="field-input" />
      </label>
      {state.error && (
        <p role="alert" className="font-medium text-danger">
          {state.error}
        </p>
      )}
      <button className="btn-primary mt-2" disabled={pending}>
        {pending ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, {});
  return (
    <form action={action} className="grid gap-4">
      <label className="grid gap-1.5">
        <span className="font-semibold text-indigo">Nova senha (mínimo 8 caracteres)</span>
        <input name="password" type="password" autoComplete="new-password" minLength={8} required className="field-input" />
      </label>
      <label className="grid gap-1.5">
        <span className="font-semibold text-indigo">Repita a nova senha</span>
        <input name="confirm" type="password" autoComplete="new-password" minLength={8} required className="field-input" />
      </label>
      {state.error && (
        <p role="alert" className="font-medium text-danger">
          {state.error}
        </p>
      )}
      <button className="btn-primary mt-2" disabled={pending}>
        {pending ? "Salvando…" : "Salvar senha"}
      </button>
    </form>
  );
}
