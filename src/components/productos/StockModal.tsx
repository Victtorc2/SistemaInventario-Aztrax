/**
 * StockModal: actualizar el stock de un producto.
 *
 * Dos acciones en lenguaje cotidiano: "Llegó mercadería" (suma) y "Corregir
 * stock" (fija lo contado a mano). Antes de guardar muestra cómo quedará, y
 * debajo aparece el historial de movimientos.
 */

import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, ClipboardCheck, PackagePlus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { InputField } from "@/components/ui/InputField";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/context/ToastContext";
import { cambiarStock, getMovimientos } from "@/services/rotacionService";
import type { CambioStock, MovimientoStock } from "@/types/rotacion";

export interface ProductoStock {
  id: number;
  nombre: string;
  detalle: string;
  stock: number;
  /** Cantidad propuesta (p. ej. la del pedido). */
  sugerido?: number;
}

const ACCIONES = [
  { value: "entrada", icon: PackagePlus, titulo: "Llegó mercadería", texto: "Suma al stock actual" },
  { value: "conteo", icon: ClipboardCheck, titulo: "Corregir stock", texto: "Conté y hay otra cantidad" },
] as const;

const TIPOS: Record<MovimientoStock["tipo"], string> = {
  inicial: "Stock inicial",
  entrada: "Llegó mercadería",
  ajuste: "Corrección",
  venta: "Venta",
  edicion: "Venta modificada",
  anulacion: "Venta anulada",
};

interface StockModalProps {
  producto: ProductoStock | null;
  onClose: () => void;
  /** Se llama tras guardar, para recargar la lista. */
  onSaved: () => void;
}

export function StockModal({ producto, onClose, onSaved }: StockModalProps) {
  const [guardando, setGuardando] = useState(false);
  return (
    <Modal
      open={Boolean(producto)}
      title="Actualizar stock"
      onClose={onClose}
      closeOnOverlay={!guardando}
      widthClassName="max-w-lg"
    >
      {producto ? (
        // key: formulario limpio para cada producto.
        <Contenido
          key={producto.id}
          producto={producto}
          guardando={guardando}
          setGuardando={setGuardando}
          onClose={onClose}
          onSaved={onSaved}
        />
      ) : null}
    </Modal>
  );
}

function Contenido({
  producto,
  guardando,
  setGuardando,
  onClose,
  onSaved,
}: {
  producto: ProductoStock;
  guardando: boolean;
  setGuardando: (v: boolean) => void;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [accion, setAccion] = useState<CambioStock["accion"]>("entrada");
  const [cantidad, setCantidad] = useState(producto.sugerido ? String(producto.sugerido) : "");
  const [nota, setNota] = useState("");
  const [movimientos, setMovimientos] = useState<MovimientoStock[] | null>(null);
  const [errorHistorial, setErrorHistorial] = useState(false);

  useEffect(() => {
    let activo = true;
    getMovimientos(producto.id)
      .then((m) => activo && setMovimientos(m))
      .catch(() => activo && setErrorHistorial(true));
    return () => {
      activo = false;
    };
  }, [producto.id]);

  const n = Number(cantidad);
  const valida =
    cantidad.trim() !== "" && Number.isInteger(n) && n >= (accion === "entrada" ? 1 : 0);
  const quedara = accion === "entrada" ? producto.stock + n : n;

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    if (!valida) return;
    setGuardando(true);
    try {
      const actualizado = await cambiarStock(producto.id, {
        accion,
        cantidad: n,
        nota: nota.trim() || undefined,
      });
      toast.success(`Listo: ahora hay ${actualizado.stock} en stock`);
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo actualizar el stock");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <>
      <p className="font-medium text-ink">{producto.nombre}</p>
      <p className="text-sm text-ink-soft">{producto.detalle}</p>

      <form onSubmit={guardar} className="mt-4 flex flex-col gap-4">
        <div role="group" aria-label="¿Qué pasó?" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {ACCIONES.map(({ value, icon: Icon, titulo, texto }) => (
            <button
              key={value}
              type="button"
              aria-pressed={accion === value}
              onClick={() => {
                if (accion !== value) setCantidad("");
                setAccion(value);
              }}
              className={[
                "flex items-center gap-3 rounded-xl border p-3 text-left transition-colors",
                "focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40",
                accion === value
                  ? "border-accent bg-accent-soft"
                  : "border-line hover:border-accent/40",
              ].join(" ")}
            >
              <Icon size={20} className={accion === value ? "text-accent-deep" : "text-ink-soft"} />
              <span>
                <span className="block text-sm font-medium text-ink">{titulo}</span>
                <span className="block text-xs text-ink-soft">{texto}</span>
              </span>
            </button>
          ))}
        </div>

        <InputField
          label={accion === "entrada" ? "¿Cuántas unidades llegaron?" : "¿Cuántas unidades hay?"}
          name="cantidad-stock"
          type="number"
          inputMode="numeric"
          min={accion === "entrada" ? 1 : 0}
          step={1}
          value={cantidad}
          onChange={(e) => setCantidad(e.target.value)}
        />
        <InputField
          label="Nota (opcional)"
          name="nota-stock"
          maxLength={255}
          placeholder={accion === "entrada" ? "Ej. Factura 123" : "Ej. 2 dañados"}
          value={nota}
          onChange={(e) => setNota(e.target.value)}
        />

        <p
          aria-live="polite"
          className="flex items-center justify-center gap-3 rounded-xl bg-paper px-4 py-3 text-sm text-ink-soft"
        >
          Hay <strong className="text-lg tabular-nums text-ink">{producto.stock}</strong>
          <ArrowRight size={16} aria-hidden="true" />
          Quedará
          <strong className="text-lg tabular-nums text-ink">{valida ? quedara : "–"}</strong>
        </p>

        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={guardando}>
            Cancelar
          </Button>
          <Button type="submit" loading={guardando} disabled={!valida}>
            Guardar
          </Button>
        </div>
      </form>

      <h3 className="mb-2 mt-6 border-t border-line pt-4 text-sm font-semibold text-ink">
        Últimos movimientos
      </h3>
      {errorHistorial ? (
        <p className="text-sm text-ink-soft">No se pudo cargar el historial.</p>
      ) : movimientos === null ? (
        <p className="text-sm text-ink-soft">Cargando…</p>
      ) : movimientos.length === 0 ? (
        <p className="text-sm text-ink-soft">Todavía no hay movimientos.</p>
      ) : (
        <ul className="divide-y divide-line/70">
          {movimientos.map((m) => (
            <li key={m.id} className="flex items-center gap-3 py-2.5 text-sm">
              <span className="min-w-0 flex-1">
                <span className="block text-ink">{TIPOS[m.tipo]}</span>
                <span className="block truncate text-xs text-ink-soft">
                  {new Date(m.fecha).toLocaleString("es-PE", {
                    timeZone: "America/Lima",
                    day: "2-digit",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                  {m.nota ? ` · ${m.nota}` : ""}
                </span>
              </span>
              <span
                className={`font-semibold tabular-nums ${m.cantidad < 0 ? "text-ink-soft" : "text-success"}`}
              >
                {m.cantidad > 0 ? `+${m.cantidad}` : m.cantidad}
              </span>
              <span className="w-20 text-right text-xs tabular-nums text-ink-soft">
                quedan {m.stock_resultante}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
