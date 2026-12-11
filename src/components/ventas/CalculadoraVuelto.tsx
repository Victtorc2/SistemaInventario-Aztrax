/** CalculadoraVuelto: con cuánto paga el cliente y cuánto hay que devolverle. */

import { calcularVuelto } from "@/utils/discount";
import { formatMoney } from "@/utils/format";

const BILLETES = [10, 20, 50, 100, 200];

interface CalculadoraVueltoProps {
  total: number;
  recibido: string;
  onChange: (recibido: string) => void;
  disabled?: boolean;
}

export function CalculadoraVuelto({ total, recibido, onChange, disabled }: CalculadoraVueltoProps) {
  const vuelto = calcularVuelto(recibido, total);
  const billetes = BILLETES.filter((b) => b > total).slice(0, 3);

  return (
    <div className="mt-4">
      <label htmlFor="monto-recibido" className="block text-sm font-medium text-ink">
        ¿Con cuánto te pagan? <span className="font-normal text-ink-soft">(opcional)</span>
      </label>
      <div className="mt-1 flex flex-wrap gap-2">
        <input
          id="monto-recibido"
          type="text"
          inputMode="decimal"
          autoComplete="off"
          placeholder="S/ 0.00"
          value={recibido}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ""))}
          className="w-28 min-w-0 flex-1 rounded-lg border border-line px-3 py-2 text-base tabular-nums focus:border-accent focus:shadow-focus focus:outline-none sm:text-sm"
        />
        {billetes.map((b) => (
          <button
            key={b}
            type="button"
            disabled={disabled}
            aria-pressed={recibido === String(b)}
            onClick={() => onChange(String(b))}
            className="rounded-lg border border-line bg-white px-3 py-2 text-sm font-medium tabular-nums text-ink-soft transition-colors hover:border-accent/40 hover:text-accent-deep focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent-deep"
          >
            S/ {b}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {vuelto !== null ? (
          <p
            className={`mt-2 flex items-baseline justify-between rounded-xl px-4 py-2.5 ${
              vuelto >= 0 ? "bg-success-soft text-emerald-900" : "bg-amber-50 text-amber-900"
            }`}
          >
            <span className="text-sm font-medium">{vuelto >= 0 ? "Vuelto" : "Faltan"}</span>
            <span className="text-xl font-semibold tabular-nums">
              {formatMoney(Math.abs(vuelto))}
            </span>
          </p>
        ) : null}
      </div>
    </div>
  );
}
