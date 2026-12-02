/**
 * Raiz sem evento: o visitante sempre entra por /e/[slug] (QR code do evento).
 * Esta página mostra a mensagem de indisponibilidade (US 1.1, Cenário 2)
 * e serve de vitrine dos tokens de design durante a Onda 0.
 */
// Classes literais para o Tailwind detectá-las.
const accents = [
  "bg-azul",
  "bg-laranja",
  "bg-vermelho",
  "bg-magenta",
  "bg-amarelo",
  "bg-verde",
] as const;

export default function Home() {
  return (
    <main className="relative mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-8 px-6 py-16">
      <div aria-hidden className="flex gap-2">
        {accents.map((c) => (
          <span key={c} className={`h-2 w-8 rounded-full ${c}`} />
        ))}
      </div>
      <h1 className="font-display text-4xl leading-tight font-semibold text-indigo sm:text-5xl">
        Travessia de Conexões
      </h1>
      <p className="text-lg text-ink-muted">
        Esta experiência não está disponível no momento. Procure a equipe do HUB Pontos Diversos no
        estande ou acesse nossos canais oficiais.
      </p>
    </main>
  );
}
