/**
 * CombosPanel: qué productos ofrecer juntos.
 *
 * "Para mover lo parado" junta algo que no sale con algo que sí, con una rebaja
 * que nunca baja del costo. "Ya se compran juntos" son pares que los clientes
 * eligen solos: se ofrecen sin rebaja.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { Copy, Gift, HelpCircle, Plus, ShoppingCart } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { Loader } from "@/components/ui/Loader";
import { Segmented } from "@/components/ui/Segmented";
import { useToast } from "@/context/ToastContext";
import { getCombos } from "@/services/rotacionService";
import type { Combo, ComboParaVender, ComboProducto, SugerenciasCombos } from "@/types/rotacion";
import { formatMoney } from "@/utils/format";
import { detalleProducto, textoRitmo } from "@/utils/rotacion";

const DESCUENTOS = [10, 20, 30].map((n) => ({ value: n, label: `${n} %` }));

function motivo({ motivo: m, boletas, gancho, acompanante }: Combo): string {
  if (m === "juntos") {
    return `Ya se vendieron juntos en ${boletas} ${boletas === 1 ? "boleta" : "boletas"}.`;
  }
  if (m === "categorias") {
    return gancho.categoria === acompanante.categoria
      ? `Tus clientes suelen llevar más de un producto de ${gancho.categoria} (${boletas} boletas).`
      : `${gancho.categoria} y ${acompanante.categoria} suelen comprarse juntos (${boletas} boletas).`;
  }
  return "Aún no se han vendido juntos: es una idea para probar.";
}

function anuncio({ gancho, acompanante, precio_normal, precio_combo, ahorro }: Combo): string {
  const linea = (p: ComboProducto) => {
    const detalle = detalleProducto({ ...p, codigo: null });
    return `• ${p.nombre}${detalle ? ` (${detalle})` : ""}`;
  };
  const rebaja = Number(ahorro) > 0;
  return [
    "🎣 COMBO",
    linea(gancho),
    linea(acompanante),
    "",
    rebaja
      ? `Llévate los dos por ${formatMoney(precio_combo)} (antes ${formatMoney(precio_normal)})`
      : `Los dos por ${formatMoney(precio_combo)}`,
  ].join("\n");
}

export function CombosPanel() {
  const toast = useToast();
  const navigate = useNavigate();
  const [descuento, setDescuento] = useState(20);
  const [data, setData] = useState<SugerenciasCombos | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const ultima = useRef(0);

  const cargar = useCallback(async () => {
    const carga = ++ultima.current;
    setCargando(true);
    setError(null);
    try {
      const r = await getCombos(descuento);
      if (carga === ultima.current) setData(r);
    } catch (e) {
      if (carga === ultima.current) {
        setError(e instanceof Error ? e.message : "No se pudieron cargar los combos");
      }
    } finally {
      if (carga === ultima.current) setCargando(false);
    }
  }, [descuento]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const copiar = async (c: Combo) => {
    try {
      await navigator.clipboard.writeText(anuncio(c));
      toast.success("Anuncio copiado: pégalo en WhatsApp o en tus redes");
    } catch {
      toast.error("No se pudo copiar el anuncio");
    }
  };

  const vender = (c: Combo) => {
    const combo: ComboParaVender = {
      productos: [c.gancho.producto_id, c.acompanante.producto_id],
      ahorro: Number(c.ahorro),
    };
    navigate("/ventas", { state: { combo } });
  };

  const tarjetas = (combos: Combo[], mover: boolean) => (
    <ul className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      {combos.map((c) => (
        <ComboCard
          key={`${c.gancho.producto_id}-${c.acompanante.producto_id}`}
          combo={c}
          mover={mover}
          onCopiar={() => void copiar(c)}
          onVender={() => vender(c)}
        />
      ))}
    </ul>
  );

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <span className="text-sm font-medium text-ink-soft">
          ¿Cuánto quieres rebajar el producto que no sale?
        </span>
        <Segmented label="Rebaja del producto que no sale" value={descuento} options={DESCUENTOS} onChange={setDescuento} />
      </div>

      {error ? <ErrorBanner mensaje={error} onRetry={() => void cargar()} /> : null}

      {!data ? (
        cargando ? (
          <div className="flex justify-center py-16 text-accent">
            <Loader />
          </div>
        ) : null
      ) : (
        <div className={`flex flex-col gap-8 transition-opacity ${cargando ? "opacity-60" : ""}`}>
          <section>
            <h2 className="font-semibold text-ink">Para mover lo que no sale</h2>
            <p className="mb-3 mt-0.5 text-sm text-ink-soft">
              Un producto que sale bien ayuda a vender otro que está parado.
            </p>
            {data.mover.length ? (
              tarjetas(data.mover, true)
            ) : (
              <EmptyState
                icon={Gift}
                title="No hay combos para sugerir"
                description="Hace falta algo parado y algo que salga bien con stock de sobra."
              />
            )}
            {data.omitidos > 0 ? (
              <p className="mt-3 text-sm text-ink-soft">
                {data.omitidos === 1
                  ? "1 producto parado no aparece porque le falta el precio de compra o no deja margen."
                  : `${data.omitidos} productos parados no aparecen porque les falta el precio de compra o no dejan margen.`}
              </p>
            ) : null}
          </section>

          {data.juntos.length ? (
            <section>
              <h2 className="font-semibold text-ink">Ya se compran juntos</h2>
              <p className="mb-3 mt-0.5 text-sm text-ink-soft">
                Tus clientes ya los llevan en la misma boleta. Ofrécelos juntos: no hace falta rebajarlos.
              </p>
              {tarjetas(data.juntos, false)}
            </section>
          ) : null}

          <details className="rounded-2xl border border-line bg-white p-4 text-sm shadow-card">
            <summary className="flex cursor-pointer items-center gap-2 font-semibold text-ink">
              <HelpCircle size={16} className="text-accent" aria-hidden="true" />
              ¿Cómo se eligen?
            </summary>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-ink-soft">
              <li>No sale: sin ventas en los últimos 90 días, o tan lento que el stock dura más de 90 días.</li>
              <li>Sale bien: se vende seguido y le sobra stock aun contando lo que tarda tu proveedor.</li>
              <li>Se prefieren los pares que ya se vendieron juntos en el último año y los de precio parecido.</li>
              <li>La rebaja sale solo del producto parado y nunca baja de su precio de compra.</li>
              <li>Se muestra un color por modelo. Primero va donde tienes más dinero parado.</li>
            </ul>
          </details>
        </div>
      )}
    </>
  );
}

interface ComboCardProps {
  combo: Combo;
  mover: boolean;
  onCopiar: () => void;
  onVender: () => void;
}

function ComboCard({ combo: c, mover, onCopiar, onVender }: ComboCardProps) {
  const rebaja = Number(c.ahorro) > 0;
  return (
    <li className="flex min-w-0 flex-col rounded-2xl border border-line bg-white p-5 shadow-card">
      <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-3">
        <Ficha producto={c.gancho} etiqueta={mover ? "Sale bien" : null} clase="bg-emerald-50 text-emerald-700" />
        <Plus size={18} className="mx-auto text-ink-soft" aria-label="más" />
        <Ficha producto={c.acompanante} etiqueta={mover ? "No sale" : null} clase="bg-amber-50 text-amber-700" />
      </div>

      <p className="mt-3 text-sm text-ink-soft">{motivo(c)}</p>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-t border-line pt-4">
        <div>
          <p className="text-xs text-ink-soft">{rebaja ? "Precio del combo" : "Precio de los dos"}</p>
          <p className="text-2xl font-semibold tracking-tight text-ink">
            {formatMoney(c.precio_combo)}
            {rebaja ? (
              <s className="ml-2 text-sm font-normal text-ink-soft">{formatMoney(c.precio_normal)}</s>
            ) : null}
          </p>
        </div>
        <p className="text-sm text-ink-soft">
          Ganas <strong className="text-ink">{formatMoney(c.ganancia)}</strong>
          <br />
          {mover
            ? `${formatMoney(c.ganancia_extra)} más que vendiendo solo el primero`
            : `Alcanza para ${c.cantidad_posible}`}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={onVender}>
          <ShoppingCart size={16} />
          Vender combo
        </Button>
        <Button size="sm" variant="secondary" onClick={onCopiar}>
          <Copy size={16} />
          Copiar anuncio
        </Button>
        {mover ? (
          <span className="text-sm text-ink-soft">
            Puedes armar <strong className="text-ink">{c.cantidad_posible}</strong>
          </span>
        ) : null}
      </div>
    </li>
  );
}

function Ficha({ producto: p, etiqueta, clase }: { producto: ComboProducto; etiqueta: string | null; clase: string }) {
  return (
    <div className="min-w-0 self-stretch rounded-xl bg-paper px-3 py-2.5">
      {etiqueta ? (
        <span className={`mb-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${clase}`}>{etiqueta}</span>
      ) : null}
      <p className="font-medium leading-snug text-ink">{p.nombre}</p>
      <p className="mt-0.5 text-xs text-ink-soft">{detalleProducto(p)}</p>
      <p className="mt-1 text-xs text-ink-soft">
        {formatMoney(p.precio)} · {textoRitmo(p.venta_diaria)} · Hay {p.stock}
      </p>
    </div>
  );
}
