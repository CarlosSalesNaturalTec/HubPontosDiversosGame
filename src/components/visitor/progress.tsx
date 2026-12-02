const STEP_COLORS = ["bg-azul", "bg-magenta", "bg-laranja", "bg-verde", "bg-amarelo"];

/** Barra de progresso como um caminho que liga 5 pontos (US 1.1 C3). */
export function Progress({ step, total = 5 }: { step: number; total?: number }) {
  return (
    <div className="flex items-center gap-3">
      <div
        role="progressbar"
        aria-label="Progresso da jornada"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={step}
        aria-valuetext={`Etapa ${step} de ${total}`}
        className="flex flex-1 items-center"
      >
        {Array.from({ length: total }, (_, i) => {
          const done = i < step;
          return (
            <div key={i} className="flex flex-1 items-center last:flex-none">
              <span
                className={`size-3 shrink-0 rounded-full transition-all duration-500 ${
                  done ? `${STEP_COLORS[i]} scale-110` : "bg-lilas/50"
                } ${i === step - 1 ? "ring-4 ring-lilas/40" : ""}`}
              />
              {i < total - 1 && (
                <span className="mx-1 h-0.5 flex-1 overflow-hidden rounded bg-lilas/40">
                  <span
                    className="block h-full bg-brand transition-[width] duration-700 ease-[var(--ease)]"
                    style={{ width: i < step - 1 ? "100%" : "0%" }}
                  />
                </span>
              )}
            </div>
          );
        })}
      </div>
      <span className="shrink-0 text-sm font-medium text-ink-muted">
        Etapa {step} de {total}
      </span>
    </div>
  );
}
