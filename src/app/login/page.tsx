import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth-forms";
import { AuthShell } from "@/components/auth-shell";
import { getCurrentUser } from "@/server/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Entrar — Travessia de Conexões" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const user = await getCurrentUser();
  if (user && !user.mustChangePassword) redirect(user.role === "operador" ? "/operador" : "/admin");
  return (
    <AuthShell title="Entrar">
      <LoginForm next={next} />
    </AuthShell>
  );
}
