import { EventView } from "../view";

export const dynamic = "force-dynamic";

/** Link do modo tablet do estande (reinício automático — US 1.7). */
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <EventView slug={slug} mode="tablet" />;
}
