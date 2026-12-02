import Link from "next/link";

const TABS = [
  { href: "/admin/conteudo", label: "Perfis e necessidades" },
  { href: "/admin/conteudo/solucoes", label: "Soluções" },
  { href: "/admin/conteudo/unidades", label: "Unidades" },
  { href: "/admin/textos", label: "Textos das telas" },
];

export default function ContentLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid gap-6">
      <header>
        <h1 className="font-display text-3xl font-semibold text-indigo">Conteúdo do game</h1>
        <p className="mt-1 text-ink-muted">
          Cada alteração salva é validada e publicada na hora; vale para jornadas iniciadas depois do salvamento.
        </p>
        <nav aria-label="Seções de conteúdo" className="mt-4 flex flex-wrap gap-2">
          {TABS.map((t) => (
            <Link key={t.href} href={t.href} className="inline-flex min-h-11 items-center rounded-full border border-indigo/15 bg-raised px-4 font-semibold text-indigo hover:border-brand">
              {t.label}
            </Link>
          ))}
        </nav>
      </header>
      {children}
    </div>
  );
}
