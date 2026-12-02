/** Assinatura visual: pontos nas cores do logo (decorativo). */
const DOTS = ["bg-azul", "bg-laranja", "bg-vermelho", "bg-magenta", "bg-amarelo", "bg-verde"];

export function BrandDots({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden className={`inline-flex gap-1.5 ${className}`}>
      {DOTS.map((c) => (
        <span key={c} className={`size-2 rounded-full ${c}`} />
      ))}
    </span>
  );
}

/** Marca textual até recebermos o logo em vetor. */
export function Wordmark({ tone = "dark" }: { tone?: "dark" | "light" }) {
  return (
    <span
      className={`inline-flex items-center gap-2 text-sm font-semibold tracking-wide whitespace-nowrap ${
        tone === "light" ? "text-white" : "text-indigo"
      }`}
    >
      <span className="hidden sm:inline-flex">
        <BrandDots />
      </span>
      <span>HUB Pontos Diversos</span>
    </span>
  );
}

/** Constelação de conexões — fundo da boas-vindas e da roleta (decorativo). */
export function Constellation({ className = "" }: { className?: string }) {
  const pts: [number, number, string][] = [
    [40, 60, "#0890D0"],
    [140, 30, "#F08000"],
    [230, 90, "#E01050"],
    [310, 40, "#F8C010"],
    [90, 150, "#60A828"],
    [200, 180, "#F04810"],
    [300, 150, "#B4A7D6"],
  ];
  const edges = [
    [0, 1], [1, 2], [2, 3], [0, 4], [4, 5], [5, 2], [5, 6], [6, 3],
  ];
  return (
    <svg aria-hidden viewBox="0 0 360 210" className={className} fill="none">
      {edges.map(([a, b]) => (
        <line
          key={`${a}-${b}`}
          x1={pts[a][0]}
          y1={pts[a][1]}
          x2={pts[b][0]}
          y2={pts[b][1]}
          stroke="#B4A7D6"
          strokeOpacity="0.35"
          strokeWidth="1.2"
          className="tc-draw"
        />
      ))}
      {pts.map(([x, y, c], i) => (
        <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 7 : 5} fill={c} className="tc-pulse" style={{ animationDelay: `${i * 0.35}s` }} />
      ))}
    </svg>
  );
}
