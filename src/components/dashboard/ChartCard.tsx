/**
 * Piezas comunes de los gráficos del panel: tarjeta con una conclusión en
 * palabras y vista de tabla, ejes, colores y globo de detalle.
 */

import { useState, type ReactNode } from "react";
import { BarChart3, Table2 } from "lucide-react";

export const COLOR = {
  principal: "#6366f1",
  ganancia: "#059669",
  referencia: "#94a3b8",
  rejilla: "#e6e9ef",
} as const;

export const EJE = {
  tick: { fontSize: 11, fill: "#475569" },
  axisLine: false,
  tickLine: false,
} as const;

export const num = (v: string | number | null | undefined): number => Number(v ?? 0) || 0;

/** Recharts parte los textos en los espacios; así quedan en una sola línea. */
export const enUnaLinea = (texto: string): string => texto.replace(/ /g, "\u00a0");

/** Importe corto para ejes: 950, 1.2K, 15K. */
export function montoCorto(v: number): string {
  return Math.abs(v) >= 1000 ? `${Number((v / 1000).toFixed(1))}K` : String(v);
}

interface ChartCardProps {
  titulo: string;
  /** Lo que el gráfico dice, en una frase. */
  conclusion: ReactNode;
  vacio?: boolean;
  leyenda?: { color: string; label: string }[];
  tabla: { columnas: string[]; filas: (string | number)[][] };
  children: ReactNode;
}

export function ChartCard({ titulo, conclusion, vacio, leyenda, tabla, children }: ChartCardProps) {
  const [verTabla, setVerTabla] = useState(false);
  const Icono = verTabla ? BarChart3 : Table2;

  return (
    <section className="min-w-0 rounded-2xl border border-line bg-white p-5 shadow-card">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold tracking-tight">{titulo}</h2>
          {vacio ? null : <p className="mt-0.5 text-sm text-ink-soft">{conclusion}</p>}
        </div>
        {vacio ? null : (
          <button
            type="button"
            onClick={() => setVerTabla((v) => !v)}
            aria-label={`${verTabla ? "Ver gráfico" : "Ver tabla"}: ${titulo}`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-ink-soft transition-colors hover:bg-line/60 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
          >
            <Icono size={14} aria-hidden="true" />
            {verTabla ? "Gráfico" : "Tabla"}
          </button>
        )}
      </div>

      {vacio ? (
        <p className="py-12 text-center text-sm text-ink-soft">Sin ventas en este periodo.</p>
      ) : verTabla ? (
        <div className="max-h-72 overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-white text-xs text-ink-soft">
              <tr>
                {tabla.columnas.map((c, i) => (
                  <th key={c} scope="col" className={`py-2 font-medium ${i ? "pl-3 text-right" : "text-left"}`}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tabla.filas.map((fila) => (
                <tr key={fila[0]} className="border-t border-line">
                  {fila.map((celda, i) => (
                    <td key={i} className={`py-2 ${i ? "pl-3 text-right tabular-nums" : ""}`}>
                      {celda}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <>
          {leyenda ? (
            <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
              {leyenda.map((l) => (
                <li key={l.label} className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ background: l.color }} aria-hidden="true" />
                  {l.label}
                </li>
              ))}
            </ul>
          ) : null}
          {children}
        </>
      )}
    </section>
  );
}

interface GloboProps {
  titulo: string;
  filas: { valor: string; label: string; color?: string }[];
}

/** Contenido del globo: primero el valor, luego a qué corresponde. */
export function Globo({ titulo, filas }: GloboProps) {
  return (
    <div className="rounded-xl border border-line bg-white px-3 py-2 text-xs shadow-card">
      <p className="mb-1 text-ink-soft">{titulo}</p>
      {filas.map((f) => (
        <p key={f.label} className="flex items-center gap-1.5">
          {f.color ? <span className="h-0.5 w-3 rounded" style={{ background: f.color }} aria-hidden="true" /> : null}
          <strong className="font-semibold text-ink">{f.valor}</strong>
          <span className="text-ink-soft">{f.label}</span>
        </p>
      ))}
    </div>
  );
}
