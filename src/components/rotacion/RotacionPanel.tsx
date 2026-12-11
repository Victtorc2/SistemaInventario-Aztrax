/**
 * RotacionPanel: qué se vende más rápido.
 *
 * Responde de un vistazo a tres preguntas (qué vuela, qué se va a acabar y qué
 * no se mueve) con tarjetas que filtran la lista. Cada fila dice el ritmo en
 * palabras ("1 cada 4 días") y para cuánto alcanza el stock.
 */

import { Fragment, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronDown,
  Flame,
  HelpCircle,
  Minus,
  PackageSearch,
  PenLine,
  Search,
  Snowflake,
  Timer,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { FilterCard } from "@/components/ui/FilterCard";
import { Pagination } from "@/components/ui/Pagination";
import { Segmented } from "@/components/ui/Segmented";
import { useCatalogos } from "@/hooks/useCatalogos";
import { useDebounce } from "@/hooks/useDebounce";
import { getRotacion } from "@/services/rotacionService";
import type {
  AgruparRotacion,
  FiltroRotacion,
  OrdenRotacion,
  ReporteRotacion,
  Rotacion,
  RotacionItem,
} from "@/types/rotacion";
import { formatMoney } from "@/utils/format";
import { detalleProducto, hoyPeru, textoDuracion, textoRitmo } from "@/utils/rotacion";

const PAGE_SIZE = 20;

const PERIODOS = [
  { value: 7, label: "7 días" },
  { value: 30, label: "30 días" },
  { value: 90, label: "3 meses" },
  { value: 0, label: "Elegir fechas" },
];

const ETIQUETAS: Record<Rotacion, { texto: string; clase: string }> = {
  rapida: { texto: "Rápido", clase: "bg-emerald-50 text-emerald-700" },
  normal: { texto: "Normal", clase: "bg-blue-50 text-blue-700" },
  lenta: { texto: "Lento", clase: "bg-amber-50 text-amber-700" },
  sin_ventas: { texto: "Sin ventas", clase: "bg-line/70 text-ink-soft" },
  nuevo: { texto: "Recién agregado", clase: "bg-accent-soft text-accent-deep" },
};

const CONTROL =
  "rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink focus:border-accent focus:shadow-focus focus:outline-none";

export function RotacionPanel() {
  const { categorias } = useCatalogos();
  const hoy = hoyPeru();

  const [dias, setDias] = useState(30);
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState(hoy);
  const [agrupar, setAgrupar] = useState<AgruparRotacion>("producto");
  const [filtro, setFiltro] = useState<FiltroRotacion | undefined>();
  const [orden, setOrden] = useState<OrdenRotacion>("velocidad");
  const [categoria, setCategoria] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const q = useDebounce(busqueda.trim(), 350);
  const [page, setPage] = useState(1);

  const [data, setData] = useState<ReporteRotacion | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  const [abierto, setAbierto] = useState<string | null>(null);

  const libre = dias === 0;
  const faltanFechas = libre && (!desde || !hasta);
  const rangoInvalido = libre && !faltanFechas && desde > hasta;

  useEffect(() => {
    if (faltanFechas || rangoInvalido) {
      setCargando(false);
      return;
    }
    let activo = true;
    setCargando(true);
    setError(null);
    getRotacion({
      dias: libre ? undefined : dias,
      desde: libre ? desde : undefined,
      hasta: libre ? hasta : undefined,
      agrupar,
      filtro,
      orden,
      q: q || undefined,
      categoria: categoria ? Number(categoria) : undefined,
      page,
      page_size: PAGE_SIZE,
    })
      .then((r) => activo && setData(r))
      .catch((e: Error) => activo && setError(e.message))
      .finally(() => activo && setCargando(false));
    return () => {
      activo = false;
    };
  }, [
    libre, dias, desde, hasta, faltanFechas, rangoInvalido,
    agrupar, filtro, orden, q, categoria, page, intento,
  ]);

  /** Cambia un filtro y vuelve a la primera página. */
  const cambiar =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setPage(1);
    };
  const alternar = (f: FiltroRotacion) => cambiar(setFiltro)(filtro === f ? undefined : f);
  const resumen = data?.resumen;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented label="Periodo" value={dias} options={PERIODOS} onChange={cambiar(setDias)} />
        {libre ? (
          <div className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
            <label className="flex items-center gap-2">
              Desde
              <input
                type="date" value={desde} max={hasta || hoy} className={CONTROL}
                onChange={(e) => cambiar(setDesde)(e.target.value)}
              />
            </label>
            <label className="flex items-center gap-2">
              hasta
              <input
                type="date" value={hasta} min={desde} max={hoy} className={CONTROL}
                onChange={(e) => cambiar(setHasta)(e.target.value)}
              />
            </label>
          </div>
        ) : null}
        <Segmented
          label="Ver por"
          value={agrupar}
          options={[
            { value: "producto", label: "Por producto" },
            { value: "modelo", label: "Juntar colores" },
          ]}
          onChange={cambiar(setAgrupar)}
        />
      </div>

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <FilterCard
          icon={Flame} tono="verde" titulo="Se venden rápido"
          valor={resumen?.rapida ?? null} ayuda="Los que más rápido salen"
          activo={filtro === "rapida"} onClick={() => alternar("rapida")}
        />
        <FilterCard
          icon={Timer} tono="rojo" titulo="Se van a acabar"
          valor={resumen?.por_agotarse ?? null} ayuda="Antes de que llegue un pedido"
          activo={filtro === "por_agotarse"} onClick={() => alternar("por_agotarse")}
        />
        <FilterCard
          icon={Snowflake} tono="gris" titulo="No se venden"
          valor={resumen?.sin_ventas ?? null}
          ayuda={
            resumen
              ? `${formatMoney(resumen.dinero_sin_movimiento)} invertidos sin moverse`
              : "Con stock y sin ventas"
          }
          activo={filtro === "sin_ventas"} onClick={() => alternar("sin_ventas")}
        />
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search
            size={16} aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
          />
          <input
            type="search" aria-label="Buscar producto" maxLength={150}
            placeholder="Buscar por nombre, marca, modelo, color o código"
            value={busqueda} className={`${CONTROL} w-full pl-9`}
            onChange={(e) => cambiar(setBusqueda)(e.target.value)}
          />
        </div>
        <select
          aria-label="Categoría" value={categoria} className={CONTROL}
          onChange={(e) => cambiar(setCategoria)(e.target.value)}
        >
          <option value="">Todas las categorías</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>{c.nombre}</option>
          ))}
        </select>
        {filtro !== "sin_ventas" ? (
          <select
            aria-label="Ordenar por" value={orden} className={CONTROL}
            onChange={(e) => cambiar(setOrden)(e.target.value as OrdenRotacion)}
          >
            <option value="velocidad">Más rápidos primero</option>
            <option value="unidades">Más unidades vendidas</option>
            <option value="monto">Más dinero vendido</option>
            <option value="dias_stock">Los que se acaban antes</option>
          </select>
        ) : null}
      </div>

      {error ? <ErrorBanner mensaje={error} onRetry={() => setIntento((n) => n + 1)} /> : null}

      {faltanFechas ? (
        <EmptyState icon={PackageSearch} title="Elige la fecha de inicio para ver el reporte" />
      ) : rangoInvalido ? (
        <EmptyState icon={PackageSearch} title="La fecha de inicio debe ser anterior a la final" />
      ) : !data ? (
        cargando ? <Esqueleto /> : null
      ) : data.items.length === 0 ? (
        <EmptyState
          icon={PackageSearch}
          title="No hay productos que mostrar"
          description="Prueba con otro periodo o quita los filtros."
        />
      ) : (
        <div aria-busy={cargando} className={cargando ? "opacity-60 transition-opacity" : ""}>
          <ul className="divide-y divide-line/70 overflow-hidden rounded-2xl border border-line bg-white shadow-card">
            {data.items.map((item, i) => {
              const expandible = item.variantes.length > 0;
              const expandido = abierto === item.clave;
              return (
                <Fragment key={item.clave}>
                  <Fila
                    item={item}
                    puesto={filtro === "sin_ventas" ? undefined : (data.page - 1) * PAGE_SIZE + i + 1}
                    colores={expandible ? item.variantes.length : undefined}
                    expandido={expandido}
                    onToggle={() => setAbierto(expandido ? null : item.clave)}
                  />
                  {expandido
                    ? item.variantes.map((v) => <Fila key={v.clave} item={v} variante />)
                    : null}
                </Fragment>
              );
            })}
          </ul>
          <Pagination page={data.page} total={data.total} pageSize={PAGE_SIZE} onChange={setPage} />
        </div>
      )}

      {data && data.lineas_libres.length > 0 && !filtro ? (
        <LineasLibres lineas={data.lineas_libres} />
      ) : null}

      <details className="mt-6 rounded-2xl border border-line bg-white p-4 text-sm text-ink-soft shadow-card">
        <summary className="flex cursor-pointer items-center gap-2 font-medium text-ink">
          <HelpCircle size={16} className="text-accent" aria-hidden="true" />
          ¿Cómo se calcula?
        </summary>
        <ul className="mt-3 list-disc space-y-1.5 pl-5">
          <li>
            <strong>Ritmo de venta:</strong> unidades vendidas entre los días en que hubo stock. Los
            días agotados no cuentan, y un producto nuevo se mide desde que lo agregaste.
          </li>
          <li>
            <strong>Rápido</strong> es el 20 % que más rápido se vende y <strong>lento</strong>, el
            30 % más lento.
          </li>
          <li>
            <strong>Sube o baja:</strong> compara con el periodo anterior de la misma duración.
          </li>
          <li>
            <strong>Se van a acabar:</strong> el stock no alcanza para los días que tarda tu
            proveedor. Puedes cambiar ese plazo en Proveedores.
          </li>
          <li>No se incluyen ventas anuladas ni productos inactivos.</li>
        </ul>
      </details>
    </>
  );
}

function Fila({
  item,
  puesto,
  colores,
  variante = false,
  expandido = false,
  onToggle,
}: {
  item: RotacionItem;
  puesto?: number;
  colores?: number;
  variante?: boolean;
  expandido?: boolean;
  onToggle?: () => void;
}) {
  const etiqueta = ETIQUETAS[item.rotacion];
  return (
    <li
      className={`grid grid-cols-2 items-center gap-x-4 gap-y-3 px-4 py-4 sm:px-5 md:grid-cols-[minmax(0,1fr)_170px_140px_190px] ${variante ? "bg-paper/70 md:pl-14" : ""}`}
    >
      <div className="col-span-2 flex min-w-0 items-start gap-3 md:col-span-1">
        {puesto ? (
          <span
            className={`flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full px-1.5 text-xs font-semibold tabular-nums ${
              puesto <= 3 && item.unidades > 0 ? "bg-accent text-white" : "bg-line/70 text-ink-soft"
            }`}
          >
            {puesto}
          </span>
        ) : null}
        <div className="min-w-0">
          <p className="font-medium leading-snug text-ink">
            {variante ? item.color || item.nombre : item.nombre}
            {/* Dentro de un modelo, la etiqueta se refiere al modelo completo. */}
            {!variante ? (
              <span className={`ml-2 inline-block rounded-full px-2 py-0.5 align-middle text-xs font-medium ${etiqueta.clase}`}>
                {etiqueta.texto}
              </span>
            ) : null}
          </p>
          <p className="mt-0.5 text-xs text-ink-soft">
            {variante ? `${item.codigo} · ${item.nombre}` : detalleProducto(item)}
          </p>
          {colores ? (
            <button
              type="button" onClick={onToggle} aria-expanded={expandido}
              className="mt-1 inline-flex items-center gap-1 rounded text-xs font-medium text-accent-deep hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
            >
              {expandido ? "Ocultar" : "Ver"} {colores} variantes
              <ChevronDown size={14} className={`transition-transform ${expandido ? "rotate-180" : ""}`} />
            </button>
          ) : null}
        </div>
      </div>

      <div>
        <p className="text-sm font-semibold text-ink">{textoRitmo(item.venta_diaria)}</p>
        {item.unidades > 0 ? (
          <p className="text-xs text-ink-soft">
            {item.unidades} {item.unidades === 1 ? "unidad" : "unidades"} en {item.veces_vendido}{" "}
            {item.veces_vendido === 1 ? "boleta" : "boletas"}
          </p>
        ) : null}
        {item.pocos_datos ? (
          <p className="text-xs text-amber-700">Pocas ventas: dato referencial</p>
        ) : null}
      </div>

      <TendenciaTexto item={item} />

      <div className="col-span-2 md:col-span-1">
        <Duracion item={item} />
      </div>
    </li>
  );
}

function TendenciaTexto({ item }: { item: RotacionItem }) {
  if (item.unidades === 0 && item.tendencia !== "baja") return <span aria-hidden="true" />;
  const pct = item.variacion_pct !== null ? ` ${Math.abs(item.variacion_pct)} %` : "";
  const [Icono, texto, clase] = {
    sube: [TrendingUp, `Sube${pct}`, "text-emerald-700"] as const,
    baja: [TrendingDown, `Baja${pct}`, "text-rose-700"] as const,
    estable: [Minus, "Estable", "text-ink-soft"] as const,
    nueva: [Minus, "Sin comparación", "text-ink-soft"] as const,
  }[item.tendencia];
  return (
    <p className={`inline-flex items-center gap-1.5 text-sm ${clase}`}>
      <Icono size={16} className="shrink-0" aria-hidden="true" />
      {texto}
    </p>
  );
}

/** Stock actual y barra de cuánto dura (llena = 60 días o más). */
function Duracion({ item }: { item: RotacionItem }) {
  const porAcabarse = item.variantes.filter((v) => v.por_agotarse).length;
  const alerta = item.stock <= 0 || (item.por_agotarse && porAcabarse === 0);
  const pronto = !alerta && item.dias_stock !== null && item.dias_stock <= 14;
  const ancho =
    item.stock <= 0 ? 0 : item.dias_stock === null ? 100 : Math.min(100, (item.dias_stock / 60) * 100);
  const color =
    item.dias_stock === null ? "bg-slate-300" : alerta ? "bg-rose-500" : pronto ? "bg-amber-500" : "bg-emerald-500";
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className={alerta ? "font-semibold text-rose-700" : pronto ? "font-medium text-amber-700" : "text-ink-soft"}>
          {textoDuracion(item.dias_stock, item.stock)}
        </span>
        <span className="shrink-0 tabular-nums text-ink-soft">Hay {item.stock}</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${ancho}%` }} />
      </div>
      {porAcabarse > 0 ? (
        <p className="mt-1 text-xs font-semibold text-rose-700">
          {porAcabarse} de {item.variantes.length} variantes se {porAcabarse === 1 ? "acaba" : "acaban"}
        </p>
      ) : null}
    </div>
  );
}

function LineasLibres({ lineas }: { lineas: ReporteRotacion["lineas_libres"] }) {
  return (
    <section className="mt-6 rounded-2xl border border-line bg-white p-5 shadow-card">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
        <PenLine size={16} className="text-accent" aria-hidden="true" />
        Vendes esto escribiéndolo a mano
      </h2>
      <p className="mt-1 text-sm text-ink-soft">
        Si los registras en{" "}
        <Link to="/productos" className="font-medium text-accent-deep hover:underline">Productos</Link>,
        controlarás su stock y aparecerán en este ranking.
      </p>
      <ul className="mt-3 divide-y divide-line/70 text-sm">
        {lineas.map((l) => (
          <li key={l.descripcion} className="flex flex-wrap justify-between gap-x-4 py-2">
            <span className="text-ink">{l.descripcion}</span>
            <span className="tabular-nums text-ink-soft">
              {l.unidades} uds en {l.veces} boletas · {formatMoney(l.monto)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Esqueleto() {
  return (
    <div role="status" className="divide-y divide-line/60 rounded-2xl border border-line bg-white shadow-card">
      <span className="sr-only">Cargando…</span>
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-5">
          <div className="h-7 w-7 animate-pulse rounded-full bg-line" />
          <div className="h-4 w-48 animate-pulse rounded bg-line" />
          <div className="ml-auto h-4 w-24 animate-pulse rounded bg-line" />
        </div>
      ))}
    </div>
  );
}
