import { redirect } from "next/navigation";
import { ChangePasswordForm } from "@/components/auth-forms";
import { AuthShell } from "@/components/auth-shell";
import { getCurrentUser } from "@/server/auth";

export const dynamic = "force-dynamic";

export default async function Page() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return (
    <AuthShell title={user.mustChangePassword ? "Crie sua senha" : "Trocar senha"}>
      <p className="mb-5 text-ink-muted">
        Olá, {user.name.split(" ")[0]}. {user.mustChangePassword && "Defina uma senha pessoal para continuar."}
      </p>
      <ChangePasswordForm />
    </AuthShell>
  );
}
