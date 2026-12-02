import { EventView } from "./view";

export const dynamic = "force-dynamic";

/** Link do visitante (QR code no celular). */
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <EventView slug={slug} mode="qr" />;
}
