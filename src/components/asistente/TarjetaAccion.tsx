/**
 * TarjetaAccion: lo que el asistente propone hacer, con aspecto de ticket.
 * Nada se registra hasta que el usuario pulsa el botón de confirmar.
 */

import { useState } from "react";
import { AlertTriangle, ArrowRight, Ban, CheckCircle2, XCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import type { Accion } from "@/types/asistente";
import { getErrorMessage } from "@/utils/errorHandler";

interface Props {
  accion: Accion;
  onResolver: (accion: Accion, decision: "confirmar" | "cancelar") => Promise<void>;
  onNavegar: () => void;
}

const PIE = {
  ejecutada: { icono: CheckCircle2, clase: "bg-success-soft text-emerald-800" },
  cancelada: { icono: Ban, clase: "bg-paper text-ink-soft" },
  fallida: { icono: XCircle, clase: "bg-rose-50 text-rose-800" },
} as const;

export function TarjetaAccion({ accion, onResolver, onNavegar }: Props) {
  const { tarjeta: t, estado, resultado } = accion;
  const [enviando, setEnviando] = useState<"confirmar" | "cancelar" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const resolver = async (decision: "confirmar" | "cancelar") => {
    setEnviando(decision);
    setError(null);
    try {
      await onResolver(accion, decision);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setEnviando(null);
    }
  };

  const pie = estado === "pendiente" ? null : PIE[estado];

  return (
    <section
      aria-label={t.titulo}
      className={[
        "animate-scale-in overflow-hidden rounded-2xl border bg-white shadow-card",
        estado === "pendiente" ? (t.peligro ? "border-rose-200" : "border-accent/30") : "border-line",
      ].join(" ")}
    >
      <div className={estado === "cancelada" ? "opacity-55" : ""}>
        <h3 className="px-4 pt-3.5 text-sm font-semibold">{t.titulo}</h3>

        {t.lineas.length > 0 ? (
          <ul className="mt-2.5 space-y-2 px-4">
            {t.lineas.map((l, i) => (
              <li key={i} className="flex items-start justify-between gap-4 text-sm">
                <div className="min-w-0">
                  <p className="break-words leading-snug">{l.texto}</p>
                  <p className="text-xs tabular-nums text-ink-soft">{l.detalle}</p>
                </div>
                <span className="shrink-0 font-medium tabular-nums">{l.monto}</span>
              </li>
            ))}
          </ul>
        ) : null}

        {t.datos.length > 0 ? (
          <dl
            className={[
              "mx-4 mt-2.5 space-y-1.5 text-sm",
              t.lineas.length > 0 ? "border-t border-dashed border-line pt-2.5" : "",
            ].join(" ")}
          >
            {t.datos.map((d) => (
              <div key={d.etiqueta} className="flex justify-between gap-4">
                <dt className="shrink-0 text-ink-soft">{d.etiqueta}</dt>
                <dd className="min-w-0 break-words text-right tabular-nums">{d.valor}</dd>
              </div>
            ))}
          </dl>
        ) : null}

        {t.total ? (
          <div className="mx-4 mt-3 flex items-baseline justify-between border-t border-dashed border-line pt-2.5">
            <span className="text-sm text-ink-soft">Total</span>
            <span className="text-xl font-semibold tabular-nums tracking-tight">{t.total}</span>
          </div>
        ) : null}

        {t.aviso && estado === "pendiente" ? (
          <p className="mx-4 mt-3 flex gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
            {t.aviso}
          </p>
        ) : null}
      </div>

      {pie ? (
        <div className={`mt-3.5 flex items-start gap-2 px-4 py-3 text-sm ${pie.clase}`}>
          <pie.icono size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <p>{resultado?.texto ?? (estado === "ejecutada" ? "Registrado" : "Sin registrar")}</p>
            {resultado?.enlace ? (
              <Link
                to={resultado.enlace.ruta}
                onClick={onNavegar}
                className="mt-1 inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline"
              >
                {resultado.enlace.texto}
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="p-4 pt-3.5">
          {error ? (
            <p role="alert" className="mb-2 text-xs text-danger">
              {error}
            </p>
          ) : null}
          <div className="flex gap-2">
            <Button
              className="flex-1"
              variant={t.peligro ? "danger" : "primary"}
              loading={enviando === "confirmar"}
              disabled={enviando !== null}
              onClick={() => void resolver("confirmar")}
            >
              {t.boton}
            </Button>
            <Button
              variant="secondary"
              disabled={enviando !== null}
              onClick={() => void resolver("cancelar")}
            >
              Cancelar
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
