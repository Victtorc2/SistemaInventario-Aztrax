/** ProductoCard: un producto del inventario en pantallas pequeñas. */

import { PackagePlus, Pencil, Power, Trash2 } from "lucide-react";
import { StockBadge } from "@/components/productos/StockBadge";
import { ActionIcon } from "@/components/ui/ActionIcon";
import { Button } from "@/components/ui/Button";
import type { Producto } from "@/types/producto";
import { formatMoney } from "@/utils/format";

interface ProductoCardProps {
  producto: Producto;
  onEdit: (p: Producto) => void;
  onStock: (p: Producto) => void;
  onDelete: (p: Producto) => void;
  onReactivar: (p: Producto) => void;
}

export function ProductoCard({
  producto: p,
  onEdit,
  onStock,
  onDelete,
  onReactivar,
}: ProductoCardProps) {
  return (
    <li
      className={`flex flex-col rounded-2xl border border-line p-4 shadow-card ${p.is_active ? "bg-white" : "bg-paper"}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="break-words font-medium leading-snug">{p.nombre}</p>
          <p className="mt-0.5 break-words text-xs text-ink-soft">
            {[p.codigo, p.marca, p.modelo, p.color].filter(Boolean).join(" · ")}
          </p>
          <p className="mt-0.5 break-words text-xs text-ink-soft">
            {[p.categoria, p.proveedor].filter(Boolean).join(" · ")}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-lg font-semibold tabular-nums">{formatMoney(p.precio_venta)}</p>
          <p className="text-xs tabular-nums text-ink-soft">Costo {formatMoney(p.precio_compra)}</p>
        </div>
      </div>

      <div className="mb-3 mt-3 flex items-center gap-2 text-sm">
        <span>
          Stock <strong className="font-semibold tabular-nums">{p.stock}</strong>
        </span>
        {p.is_active ? (
          <StockBadge estado={p.estado} />
        ) : (
          <span className="rounded-full bg-line px-2.5 py-0.5 text-xs font-medium text-ink-soft">
            Inactivo
          </span>
        )}
      </div>

      <div className="mt-auto flex items-center gap-2 border-t border-line pt-3">
        {p.is_active ? (
          <Button
            variant="secondary"
            className="flex-1"
            aria-label={`Actualizar stock de ${p.nombre}`}
            onClick={() => onStock(p)}
          >
            <PackagePlus size={16} /> Stock
          </Button>
        ) : (
          <Button
            variant="secondary"
            className="flex-1"
            aria-label={`Reactivar ${p.nombre}`}
            onClick={() => onReactivar(p)}
          >
            <Power size={16} /> Reactivar
          </Button>
        )}
        <Button
          variant="secondary"
          className="flex-1"
          aria-label={`Editar ${p.nombre}`}
          onClick={() => onEdit(p)}
        >
          <Pencil size={16} /> Editar
        </Button>
        {p.is_active ? (
          <ActionIcon
            intent="delete"
            label={`Desactivar ${p.nombre}`}
            className="!p-3"
            onClick={() => onDelete(p)}
          >
            <Trash2 size={17} />
          </ActionIcon>
        ) : null}
      </div>
    </li>
  );
}
