import Image from "next/image";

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

/** Logomarca oficial (public/logo-pontos-diversos.png, 224×182). Em fundo escuro vai sobre um selo branco. */
export function Wordmark({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const logo = (
    <Image
      src="/logo-pontos-diversos.png"
      alt="HUB Pontos Diversos"
      width={224}
      height={182}
      priority
      className="h-14 w-auto sm:h-16"
    />
  );
  return tone === "light" ? (
    <span className="inline-flex rounded-xl bg-white px-2 py-1 shadow-sm">{logo}</span>
  ) : (
    <span className="inline-flex">{logo}</span>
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
