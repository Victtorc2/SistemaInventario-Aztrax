/**
 * PedidoProveedor: lista de compra de UN proveedor.
 *
 * Cada producto explica por qué está aquí y trae una cantidad sugerida que se
 * puede cambiar. Al pie, el total y los botones para enviar el pedido.
 */

import { Copy, MessageCircle, Minus, PackagePlus, Plus, Truck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { SugerenciaCompra, Urgencia } from "@/types/rotacion";
import { formatMoney } from "@/utils/format";
import { detalleProducto, numeroWhatsApp, textoDuracion, textoRitmo } from "@/utils/rotacion";

const URGENCIAS: Record<Urgencia, { texto: string; clase: string }> = {
  hoy: { texto: "Pedir hoy", clase: "bg-rose-50 text-rose-700" },
  semana: { texto: "Esta semana", clase: "bg-amber-50 text-amber-700" },
  esperar: { texto: "Puede esperar", clase: "bg-line/70 text-ink-soft" },
};

function motivo(s: SugerenciaCompra): string {
  if (s.venta_diaria <= 0) {
    return "No se ha vendido últimamente: piénsalo antes de pedir.";
  }
  const ritmo = textoRitmo(s.venta_diaria);
  if (s.stock <= 0) return `Agotado. Cuando hay, se vende ${ritmo}.`;
  return `Se vende ${ritmo}. ${textoDuracion(s.dias_stock, s.stock)}.`;
}

interface PedidoProveedorProps {
  items: SugerenciaCompra[];
  cantidad: (s: SugerenciaCompra) => number;
  onCantidad: (id: number, cantidad: number) => void;
  onLlegada: (s: SugerenciaCompra) => void;
  onCopiar: (texto: string) => void;
}

export function PedidoProveedor({
  items,
  cantidad,
  onCantidad,
  onLlegada,
  onCopiar,
}: PedidoProveedorProps) {
  const { proveedor, proveedor_telefono, dias_entrega } = items[0];
  const pedido = items.filter((s) => cantidad(s) > 0);
  const unidades = pedido.reduce((t, s) => t + cantidad(s), 0);
  const costo = pedido.reduce((t, s) => t + cantidad(s) * Number(s.costo_unitario), 0);
  const whatsapp = numeroWhatsApp(proveedor_telefono);

  const mensaje = [
    "Hola, quisiera hacer este pedido:",
    "",
    ...pedido.map((s) => {
      const detalle = detalleProducto({ ...s, codigo: null });
      return `• ${cantidad(s)} x ${s.nombre}${detalle ? ` (${detalle})` : ""}`;
    }),
    "",
    "¿Me confirma disponibilidad y precio? Gracias.",
  ].join("\n");

  return (
    <section className="mb-5 overflow-hidden rounded-2xl border border-line bg-white shadow-card">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line bg-paper/60 px-4 py-3 sm:px-5">
        <Truck size={18} className="text-accent" aria-hidden="true" />
        <h2 className="font-semibold text-ink">{proveedor}</h2>
        <span className="text-sm text-ink-soft">
          {dias_entrega === 0
            ? "Entrega el mismo día"
            : `Tarda ${dias_entrega} ${dias_entrega === 1 ? "día" : "días"} en llegar`}
        </span>
      </header>

      <ul className="divide-y divide-line/70">
        {items.map((s) => {
          const n = cantidad(s);
          const u = URGENCIAS[s.urgencia];
          return (
            <li
              key={s.producto_id}
              className="grid grid-cols-1 items-center gap-3 px-4 py-4 sm:px-5 md:grid-cols-[minmax(0,1fr)_90px_190px_auto]"
            >
              <div className="min-w-0">
                <p className="font-medium leading-snug text-ink">
                  {s.nombre}
                  <span className={`ml-2 inline-block rounded-full px-2 py-0.5 align-middle text-xs font-medium ${u.clase}`}>
                    {u.texto}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-ink-soft">{detalleProducto(s)}</p>
                <p className="mt-1 text-sm text-ink-soft">
                  {motivo(s)}
                  {s.pocos_datos ? " Pocas ventas: dato referencial." : ""}
                </p>
              </div>

              <p className="text-sm text-ink-soft">
                Hay{" "}
                <strong className={`tabular-nums ${s.stock <= 0 ? "text-rose-700" : "text-ink"}`}>
                  {s.stock}
                </strong>
              </p>

              <div>
                <div className="inline-flex items-center rounded-lg border border-line">
                  <Paso label={`Quitar una unidad de ${s.nombre}`} disabled={n <= 0}
                    onClick={() => onCantidad(s.producto_id, n - 1)}>
                    <Minus size={16} />
                  </Paso>
                  <input
                    type="number" inputMode="numeric" min={0} step={1}
                    aria-label={`Cantidad a pedir de ${s.nombre}`}
                    value={n === 0 ? "" : n} placeholder="0"
                    onChange={(e) =>
                      onCantidad(s.producto_id, Math.max(0, Math.floor(Number(e.target.value) || 0)))
                    }
                    className="w-16 border-x border-line py-2 text-center text-sm font-semibold tabular-nums text-ink [appearance:textfield] focus:shadow-focus focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  />
                  <Paso label={`Agregar una unidad de ${s.nombre}`}
                    onClick={() => onCantidad(s.producto_id, n + 1)}>
                    <Plus size={16} />
                  </Paso>
                </div>
                <p className="mt-1 text-xs tabular-nums text-ink-soft">
                  {n > 0 ? formatMoney(n * Number(s.costo_unitario)) : "No se pedirá"}
                </p>
              </div>

              <Button variant="secondary" size="sm" onClick={() => onLlegada(s)}>
                <PackagePlus size={16} />
                Ya llegó
              </Button>
            </li>
          );
        })}
      </ul>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-paper/60 px-4 py-3 sm:px-5">
        <p className="text-sm text-ink-soft">
          {unidades > 0 ? (
            <>
              Pedido: <strong className="text-ink">{unidades} {unidades === 1 ? "unidad" : "unidades"}</strong> · costo aprox.{" "}
              <strong className="tabular-nums text-ink">{formatMoney(costo)}</strong>
            </>
          ) : (
            "Pon una cantidad para armar el pedido"
          )}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" disabled={!unidades} onClick={() => onCopiar(mensaje)}>
            <Copy size={16} />
            Copiar pedido
          </Button>
          {whatsapp ? (
            <Button
              variant="success" size="sm" disabled={!unidades}
              onClick={() =>
                window.open(
                  `https://wa.me/${whatsapp}?text=${encodeURIComponent(mensaje)}`,
                  "_blank", "noopener",
                )
              }
            >
              <MessageCircle size={16} />
              Abrir en WhatsApp
            </Button>
          ) : null}
        </div>
      </footer>
    </section>
  );
}

function Paso({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button" aria-label={label} disabled={disabled} onClick={onClick}
      className="flex h-9 w-10 items-center justify-center text-ink-soft transition-colors hover:bg-line/60 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:opacity-40"
    >
      {children}
    </button>
  );
}
