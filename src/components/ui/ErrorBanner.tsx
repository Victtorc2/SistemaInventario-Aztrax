/** Aviso de error con botón para reintentar. */

import { RefreshCw } from "lucide-react";

export function ErrorBanner({ mensaje, onRetry }: { mensaje: string; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger"
    >
      <span>{mensaje}</span>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex shrink-0 items-center gap-1.5 font-medium hover:underline"
      >
        <RefreshCw size={14} />
        Reintentar
      </button>
    </div>
  );
}
