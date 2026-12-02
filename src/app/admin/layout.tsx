import Link from "next/link";
import { Wordmark } from "@/components/brand";
import { requireUser } from "@/server/auth";
import { logoutAction } from "../login/actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin — Travessia de Conexões" };

const NAV = [
  { href: "/admin", label: "Eventos" },
  { href: "/admin/conteudo", label: "Conteúdo" },
  { href: "/admin/relatorios", label: "Relatórios" },
  { href: "/admin/contatos", label: "Contatos" },
  { href: "/admin/usuarios", label: "Usuários" },
  { href: "/operador", label: "Validar giros" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser(["admin"]);
  return (
    <div className="min-h-dvh">
      <header className="border-b border-indigo/10 bg-raised">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <Wordmark />
          <nav aria-label="Administração" className="flex flex-1 flex-wrap gap-0.5">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className="inline-flex min-h-11 items-center rounded-full px-3 font-semibold text-indigo hover:bg-indigo/5"
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3 text-sm text-ink-muted">
            <span>{user.name}</span>
            <Link href="/conta/senha" className="font-semibold hover:text-indigo">
              Senha
            </Link>
            <form action={logoutAction}>
              <button className="min-h-11 font-semibold hover:text-indigo">Sair</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
