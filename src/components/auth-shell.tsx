import { Wordmark } from "./brand";

export function AuthShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
      <Wordmark />
      <div className="mt-6 rounded-[var(--radius)] bg-raised p-6 shadow-sm sm:p-8">
        <h1 className="mb-6 font-display text-3xl font-semibold text-indigo">{title}</h1>
        {children}
      </div>
    </main>
  );
}
