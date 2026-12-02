import { OperatorPanel } from "@/components/operator-panel";
import { getCurrentUser } from "@/server/auth";
import { activeEvents } from "@/server/spin";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";
export const metadata = { title: "Validação da roleta — Travessia de Conexões" };

/** US 2.1. Aceita ?c=CODIGO&e=slug (QR lido pela câmera nativa do celular). */
export default async function Page({ searchParams }: { searchParams: Promise<{ c?: string; e?: string }> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  if (!user) {
    const qs = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]).toString();
    redirect(`/login?next=${encodeURIComponent(`/operador${qs ? `?${qs}` : ""}`)}`);
  }
  if (user.mustChangePassword) redirect("/conta/senha");
  const events = await activeEvents();
  return (
    <OperatorPanel
      userName={user.name}
      isAdmin={user.role === "admin"}
      events={events}
      initialCode={sp.c ?? ""}
      initialSlug={sp.e ?? ""}
    />
  );
}
