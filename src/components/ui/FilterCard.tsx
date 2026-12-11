/**
 * FilterCard: tarjeta con un número que, al tocarla, filtra la lista.
 * Al tocarla de nuevo se quita el filtro.
 */

import type { LucideIcon } from "lucide-react";

type Tono = "verde" | "rojo" | "ambar" | "gris";

const TONOS: Record<Tono, string> = {
  verde: "bg-emerald-50 text-emerald-600",
  rojo: "bg-rose-50 text-rose-600",
  ambar: "bg-amber-50 text-amber-600",
  gris: "bg-line/70 text-ink-soft",
};

interface FilterCardProps {
  icon: LucideIcon;
  tono: Tono;
  titulo: string;
  valor: number | null;
  ayuda: string;
  activo: boolean;
  onClick: () => void;
}

export function FilterCard({
  icon: Icon,
  tono,
  titulo,
  valor,
  ayuda,
  activo,
  onClick,
}: FilterCardProps) {
  return (
    <button
      type="button"
      aria-pressed={activo}
      onClick={onClick}
      className={[
        "flex flex-col items-start gap-2 rounded-2xl border bg-white p-4 last:col-span-2 last:flex-row last:gap-3 sm:flex-row sm:gap-3 sm:last:col-span-1 text-left shadow-card transition-all",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
        activo ? "border-accent ring-2 ring-accent/20" : "border-line hover:border-accent/40",
      ].join(" ")}
    >
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${TONOS[tono]}`}>
        <Icon size={20} />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium text-ink-soft">{titulo}</span>
        <span className="block text-2xl font-semibold tabular-nums tracking-tight text-ink">
          {valor ?? "–"}
        </span>
        <span className="block text-xs text-ink-soft">
          {activo ? "Toca para ver todos" : ayuda}
        </span>
      </span>
    </button>
  );
}
