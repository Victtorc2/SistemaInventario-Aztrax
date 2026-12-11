/** HistorialCard: una venta del historial en pantallas pequeñas. */

import { Ban, Eye, FileText, Pencil } from "lucide-react";
import { ActionIcon } from "@/components/ui/ActionIcon";
import { Button } from "@/components/ui/Button";
import { esVentaEditable } from "@/services/ventaService";
import type { HistorialItem } from "@/types/historial";
import { formatDate, formatMoney } from "@/utils/format";

interface HistorialCardProps {
  item: HistorialItem;
  onVerDetalle: (item: HistorialItem) => void;
  /** La boleta incluye los botones de imprimir y descargar. */
  onVerBoleta: (item: HistorialItem) => void;
  onAnular: (item: HistorialItem) => void;
  onEditar: (item: HistorialItem) => void;
}

export function HistorialCard({
  item,
  onVerDetalle,
  onVerBoleta,
  onAnular,
  onEditar,
}: HistorialCardProps) {
  const descuento = Number(item.descuento);
  return (
    <li
      className={`rounded-2xl border p-4 shadow-card ${item.anulada ? "border-rose-200 bg-rose-50/40" : "border-line bg-white"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium tabular-nums">{item.numero_boleta}</p>
          <p className="mt-0.5 text-xs text-ink-soft">
            {formatDate(item.fecha)} · {item.cantidad_productos}{" "}
            {item.cantidad_productos === 1 ? "producto" : "productos"}
          </p>
        </div>
        <div className="text-right">
          <p
            className={`text-lg font-semibold tabular-nums ${item.anulada ? "text-ink-soft line-through" : ""}`}
          >
            {formatMoney(item.total)}
          </p>
          {item.anulada ? (
            <p className="text-xs font-medium text-danger">Anulada</p>
          ) : descuento > 0 ? (
            <p className="text-xs tabular-nums text-ink-soft">
              Descuento {formatMoney(descuento)}
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2 border-t border-line pt-3">
        <Button
          variant="secondary"
          className="flex-1"
          aria-label={`Ver detalle de ${item.numero_boleta}`}
          onClick={() => onVerDetalle(item)}
        >
          <Eye size={16} /> Detalle
        </Button>
        <Button
          variant="secondary"
          className="flex-1"
          aria-label={`Ver boleta ${item.numero_boleta}`}
          onClick={() => onVerBoleta(item)}
        >
          <FileText size={16} /> Boleta
        </Button>
        {esVentaEditable(item.fecha, item.anulada) ? (
          <ActionIcon
            intent="edit"
            label={`Modificar ${item.numero_boleta}`}
            className="!p-3"
            onClick={() => onEditar(item)}
          >
            <Pencil size={17} />
          </ActionIcon>
        ) : null}
        {!item.anulada ? (
          <ActionIcon
            intent="delete"
            label={`Anular ${item.numero_boleta}`}
            className="!p-3"
            onClick={() => onAnular(item)}
          >
            <Ban size={17} />
          </ActionIcon>
        ) : null}
      </div>
    </li>
  );
}
