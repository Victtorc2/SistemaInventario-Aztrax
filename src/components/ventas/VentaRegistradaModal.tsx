/**
 * VentaRegistradaModal: cierre de la venta. Muestra el vuelto y permite
 * imprimir o ver la boleta sin ir al Historial.
 */

import { useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { BoletaPreview } from "@/components/historial/BoletaPreview";
import { PrintButton } from "@/components/historial/PrintButton";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import type { Venta } from "@/types/venta";
import { formatMoney } from "@/utils/format";

interface VentaRegistradaModalProps {
  venta: Venta;
  /** Vuelto por entregar; null si no se indicó con cuánto pagaron. */
  vuelto: number | null;
  onNuevaVenta: () => void;
}

export function VentaRegistradaModal({ venta, vuelto, onNuevaVenta }: VentaRegistradaModalProps) {
  const boleta = useRef<HTMLDivElement>(null);
  const [verBoleta, setVerBoleta] = useState(false);
  const saldo = Number(venta.saldo_pendiente);

  return (
    <Modal open title="Venta registrada" onClose={onNuevaVenta} closeOnOverlay={false}>
      <div className="flex items-center gap-3">
        <CheckCircle2 size={36} className="shrink-0 text-success" aria-hidden="true" />
        <div>
          <p className="text-2xl font-semibold tabular-nums tracking-tight">
            {formatMoney(venta.total)}
          </p>
          <p className="text-sm text-ink-soft">
            Boleta {venta.numero_boleta}
            {saldo > 0 ? ` · Queda debiendo ${formatMoney(saldo)}` : ""}
          </p>
        </div>
      </div>

      {vuelto !== null ? (
        <div className="mt-4 flex items-baseline justify-between rounded-xl bg-success-soft px-4 py-3 text-emerald-900">
          <span className="text-sm font-medium">Vuelto</span>
          <span className="text-2xl font-semibold tabular-nums">{formatMoney(vuelto)}</span>
        </div>
      ) : null}

      {/* Siempre montada: la impresión la toma de aquí aunque esté oculta. */}
      <div
        className={
          verBoleta
            ? "mt-4 max-h-[45vh] overflow-y-auto rounded-xl border border-line bg-paper/50 py-2"
            : "hidden"
        }
      >
        <BoletaPreview ref={boleta} venta={venta} />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2">
        <PrintButton contentRef={boleta} documentTitle={`boleta_${venta.numero_boleta}`} />
        <Button
          variant="secondary"
          aria-expanded={verBoleta}
          onClick={() => setVerBoleta((v) => !v)}
        >
          {verBoleta ? "Ocultar boleta" : "Ver boleta"}
        </Button>
        <Button className="col-span-2" onClick={onNuevaVenta}>
          Nueva venta
        </Button>
      </div>
    </Modal>
  );
}
