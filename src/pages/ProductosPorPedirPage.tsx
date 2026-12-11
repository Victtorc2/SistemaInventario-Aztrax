/**
 * ProductosPorPedirPage: qué comprar, cuánto y a quién.
 *
 * Las cantidades salen del ritmo real de venta y de lo que tarda cada
 * proveedor. Se agrupan por proveedor para enviar cada pedido completo.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CalendarClock, CheckCircle2, Clock, HelpCircle, Siren } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { ExportButton, type ExportFormat } from "@/components/reposicion/ExportButton";
import { PedidoProveedor } from "@/components/reposicion/PedidoProveedor";
import { SearchReposicion } from "@/components/reposicion/SearchReposicion";
import { StockModal, type ProductoStock } from "@/components/productos/StockModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { FilterCard } from "@/components/ui/FilterCard";
import { Loader } from "@/components/ui/Loader";
import { Segmented } from "@/components/ui/Segmented";
import { useToast } from "@/context/ToastContext";
import { getSugerencias } from "@/services/rotacionService";
import type { SugerenciaCompra, Urgencia } from "@/types/rotacion";
import { detalleProducto, textoDuracion, textoRitmo } from "@/utils/rotacion";

const COBERTURAS = [
  { value: 15, label: "15 días" },
  { value: 30, label: "1 mes" },
  { value: 60, label: "2 meses" },
];

const ETIQUETAS: Record<Urgencia, string> = {
  hoy: "Pedir hoy",
  semana: "Esta semana",
  esperar: "Puede esperar",
};

export function ProductosPorPedirPage() {
  const toast = useToast();
  const [cobertura, setCobertura] = useState(30);
  const [items, setItems] = useState<SugerenciaCompra[] | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [urgencia, setUrgencia] = useState<Urgencia | null>(null);
  const [busqueda, setBusqueda] = useState("");
  // Cantidades cambiadas a mano; el resto usa la sugerida.
  const [editadas, setEditadas] = useState<Record<number, number>>({});
  const [llegada, setLlegada] = useState<ProductoStock | null>(null);
  const ultimaCarga = useRef(0);

  const cargar = useCallback(async () => {
    const carga = ++ultimaCarga.current;
    setCargando(true);
    setError(null);
    try {
      const data = await getSugerencias(cobertura);
      if (carga === ultimaCarga.current) setItems(data);
    } catch (e) {
      if (carga === ultimaCarga.current) {
        setError(e instanceof Error ? e.message : "No se pudo cargar la lista");
      }
    } finally {
      if (carga === ultimaCarga.current) setCargando(false);
    }
  }, [cobertura]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const visibles = useMemo(() => {
    const palabras = busqueda.toLowerCase().split(/\s+/).filter(Boolean);
    return (items ?? []).filter((s) => {
      const texto = `${s.nombre} ${detalleProducto(s)} ${s.proveedor}`.toLowerCase();
      return (!urgencia || s.urgencia === urgencia) && palabras.every((p) => texto.includes(p));
    });
  }, [items, busqueda, urgencia]);

  // La lista ya viene por urgencia: el proveedor más urgente queda primero.
  const porProveedor = useMemo(() => {
    const grupos = new Map<number, SugerenciaCompra[]>();
    for (const s of visibles) {
      const grupo = grupos.get(s.proveedor_id);
      if (grupo) grupo.push(s);
      else grupos.set(s.proveedor_id, [s]);
    }
    return [...grupos.entries()];
  }, [visibles]);

  const cantidad = (s: SugerenciaCompra) => editadas[s.producto_id] ?? s.cantidad_sugerida;
  const contar = (u: Urgencia) => items?.filter((s) => s.urgencia === u).length ?? null;
  const alternar = (u: Urgencia) => setUrgencia((actual) => (actual === u ? null : u));

  const copiar = async (texto: string) => {
    try {
      await navigator.clipboard.writeText(texto);
      toast.success("Pedido copiado. Pégalo donde quieras enviarlo.");
    } catch {
      toast.error("El navegador no permitió copiar el pedido");
    }
  };

  const filasExportar = visibles.map((s) => ({
    Proveedor: s.proveedor,
    Código: s.codigo,
    Producto: s.nombre,
    Marca: s.marca,
    Modelo: s.modelo ?? "—",
    Color: s.color ?? "—",
    Stock: s.stock,
    "Ritmo de venta": textoRitmo(s.venta_diaria),
    Duración: textoDuracion(s.dias_stock, s.stock),
    Urgencia: ETIQUETAS[s.urgencia],
    "Cantidad a pedir": cantidad(s),
  }));

  return (
    <PageContainer
      title="Productos por pedir"
      subtitle="Qué comprar y cuánto, según lo que de verdad vendes"
      actions={
        <>
          <SearchReposicion value={busqueda} onChange={setBusqueda} />
          <ExportButton
            rows={filasExportar}
            filename="productos_por_pedir"
            title="Productos por pedir"
            onUnavailable={(f: ExportFormat) =>
              toast.error(
                `No se pudo generar el ${f.toUpperCase()}. Permite las ventanas emergentes e inténtalo de nuevo.`,
              )
            }
            disabled={visibles.length === 0}
          />
        </>
      }
    >
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <FilterCard
          icon={Siren} tono="rojo" titulo="Pedir hoy" valor={contar("hoy")}
          ayuda="Se acaban antes de que llegue el pedido"
          activo={urgencia === "hoy"} onClick={() => alternar("hoy")}
        />
        <FilterCard
          icon={CalendarClock} tono="ambar" titulo="Esta semana" valor={contar("semana")}
          ayuda="Todavía alcanzan unos días"
          activo={urgencia === "semana"} onClick={() => alternar("semana")}
        />
        <FilterCard
          icon={Clock} tono="gris" titulo="Puede esperar" valor={contar("esperar")}
          ayuda="Poco stock, pero se venden lento"
          activo={urgencia === "esperar"} onClick={() => alternar("esperar")}
        />
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <span className="text-sm font-medium text-ink-soft">¿Para cuánto tiempo quieres comprar?</span>
        <Segmented
          label="Tiempo que debe durar la compra"
          value={cobertura}
          options={COBERTURAS}
          onChange={(v) => {
            setCobertura(v);
            setEditadas({}); // las cantidades se recalculan
          }}
        />
        {cargando && items ? <Loader size={16} label="Actualizando…" /> : null}
      </div>

      {error ? <ErrorBanner mensaje={error} onRetry={() => void cargar()} /> : null}

      {!items ? (
        cargando ? (
          <div className="flex min-h-[200px] items-center justify-center text-ink-soft">
            <Loader size={22} label="Calculando…" />
          </div>
        ) : null
      ) : items.length === 0 ? (
        <EmptyState
          icon={CheckCircle2} tone="success" title="¡Todo en orden!"
          description="Ningún producto está por acabarse."
        />
      ) : visibles.length === 0 ? (
        <EmptyState
          icon={CheckCircle2} title="Nada por aquí"
          description="Ningún producto coincide con la búsqueda o el filtro."
        />
      ) : (
        porProveedor.map(([id, grupo]) => (
          <PedidoProveedor
            key={id}
            items={grupo}
            cantidad={cantidad}
            onCantidad={(producto, n) => setEditadas((e) => ({ ...e, [producto]: n }))}
            onCopiar={(texto) => void copiar(texto)}
            onLlegada={(s) =>
              setLlegada({
                id: s.producto_id,
                nombre: s.nombre,
                detalle: detalleProducto(s),
                stock: s.stock,
                sugerido: cantidad(s) || undefined,
              })
            }
          />
        ))
      )}

      <details className="mt-6 rounded-2xl border border-line bg-white p-4 text-sm text-ink-soft shadow-card">
        <summary className="flex cursor-pointer items-center gap-2 font-medium text-ink">
          <HelpCircle size={16} className="text-accent" aria-hidden="true" />
          ¿De dónde sale la cantidad?
        </summary>
        <p className="mt-3">
          Lo que vendes al día, por los días que tarda el proveedor más el tiempo que quieres cubrir,
          menos lo que ya tienes. Por ejemplo: si vendes 2 al día, el proveedor tarda 7 días, quieres
          cubrir 30 y te quedan 10, conviene pedir 2 × 37 − 10 = 64.
        </p>
        <p className="mt-2">
          Se usan las ventas de los últimos 30 días. Si estuvo agotado casi todo ese tiempo, se miran
          los últimos 6 meses. Los días de entrega se cambian en Proveedores.
        </p>
      </details>

      <StockModal
        producto={llegada}
        onClose={() => setLlegada(null)}
        onSaved={() => {
          if (llegada) {
            setEditadas(({ [llegada.id]: _omitida, ...resto }) => resto);
          }
          void cargar();
        }}
      />
    </PageContainer>
  );
}
