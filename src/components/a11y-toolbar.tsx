"use client";

import { useEffect, useState } from "react";

type Size = "md" | "lg" | "xl";
const SIZES: { v: Size; label: string; aria: string }[] = [
  { v: "md", label: "A", aria: "Texto tamanho normal" },
  { v: "lg", label: "A+", aria: "Texto grande" },
  { v: "xl", label: "A++", aria: "Texto muito grande" },
];

function load(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function save(key: string, v: string) {
  try {
    localStorage.setItem(key, v);
  } catch {
    /* modo privado */
  }
}

/** Ajuste de texto (até 200%) e alto contraste (RNF-06), lembrados no dispositivo. */
export function A11yToolbar({ tone = "light" }: { tone?: "light" | "dark" }) {
  const [size, setSize] = useState<Size>("md");
  const [high, setHigh] = useState(false);

  useEffect(() => {
    const s = load("tc:size") as Size | null;
    if (s && SIZES.some((x) => x.v === s)) setSize(s);
    setHigh(load("tc:contrast") === "high");
  }, []);

  useEffect(() => {
    const el = document.documentElement;
    if (size === "md") delete el.dataset.textSize;
    else el.dataset.textSize = size;
    if (high) el.dataset.contrast = "high";
    else delete el.dataset.contrast;
  }, [size, high]);

  const base =
    "min-h-11 min-w-11 rounded-full px-1.5 text-sm font-semibold transition-colors focus-visible:outline-offset-2";
  const idle = tone === "dark" ? "text-white/90 hover:bg-white/10" : "text-ink hover:bg-indigo/5";
  const on = tone === "dark" ? "bg-white text-indigo" : "bg-indigo text-white";

  return (
    <div role="group" aria-label="Acessibilidade" className="flex items-center gap-1">
      {SIZES.map((s) => (
        <button
          key={s.v}
          type="button"
          aria-pressed={size === s.v}
          onClick={() => {
            setSize(s.v);
            save("tc:size", s.v);
          }}
          className={`${base} ${size === s.v ? on : idle}`}
        >
          {s.label}
          <span className="sr-only"> — {s.aria}</span>
        </button>
      ))}
      <button
        type="button"
        aria-pressed={high}
        onClick={() => {
          setHigh(!high);
          save("tc:contrast", high ? "normal" : "high");
        }}
        className={`${base} ${high ? on : idle}`}
      >
        <svg aria-hidden viewBox="0 0 20 20" className="mx-auto size-5">
          <circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M10 2a8 8 0 0 1 0 16z" fill="currentColor" />
        </svg>
        <span className="sr-only">Alto contraste</span>
      </button>
    </div>
  );
}
