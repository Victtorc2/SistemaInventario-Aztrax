/**
 * VentasProductoPage: qué se vende más.
 *
 * Pestañas: el ritmo de venta reciente, los combos sugeridos a partir de él y el
 * total histórico de cada producto.
 */

import { useState } from "react";
import { PageContainer } from "@/components/layout/PageContainer";
import { CombosPanel } from "@/components/rotacion/CombosPanel";
import { HistorialVentasPanel } from "@/components/rotacion/HistorialVentasPanel";
import { RotacionPanel } from "@/components/rotacion/RotacionPanel";

const PESTANAS = [
  { id: "ritmo", label: "Lo que más sale", Panel: RotacionPanel },
  { id: "combos", label: "Combos sugeridos", Panel: CombosPanel },
  { id: "historial", label: "Total histórico", Panel: HistorialVentasPanel },
] as const;

export function VentasProductoPage() {
  const [activa, setActiva] = useState<(typeof PESTANAS)[number]["id"]>("ritmo");
  const { Panel } = PESTANAS.find((p) => p.id === activa)!;

  return (
    <PageContainer title="Más vendidos" subtitle="Mira qué sale rápido, qué se acaba y qué no se mueve">
      <div role="tablist" aria-label="Vista" className="mb-5 flex gap-1 border-b border-line">
        {PESTANAS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`tab-${id}`}
            aria-selected={activa === id}
            aria-controls="panel-ventas"
            onClick={() => setActiva(id)}
            className={[
              "-mb-px border-b-2 px-4 py-2.5 text-sm font-medium transition-colors",
              "focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
              activa === id
                ? "border-accent text-accent-deep"
                : "border-transparent text-ink-soft hover:text-ink",
            ].join(" ")}
          >
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="panel-ventas" aria-labelledby={`tab-${activa}`}>
        <Panel />
      </div>
    </PageContainer>
  );
}
