/**
 * VentasPage: pantalla principal de ventas (POS).
 *
 * Layout dividido: izquierda (70%) búsqueda + resultados de productos;
 * derecha (30%) panel sticky con carrito, descuento, resumen y acciones.
 *
 * Flujo: buscar -> agregar al carrito -> ajustar cantidades -> aplicar
 * descuento -> confirmar -> POST /ventas. Toda la lógica del carrito vive en
 * useCart; los cálculos en utils/discount. La página solo coordina UI, toasts
 * y la llamada al backend.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { PlusCircle, X } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { SearchProductoVenta } from "@/components/ventas/SearchProductoVenta";
import { ProductoVentaTable } from "@/components/ventas/ProductoVentaTable";
import { TotalCard } from "@/components/ventas/TotalCard";
import { ConfirmVentaModal } from "@/components/ventas/ConfirmVentaModal";
import { CancelVentaModal } from "@/components/ventas/CancelVentaModal";
import { BarraCarrito } from "@/components/ventas/BarraCarrito";
import { VentaRegistradaModal } from "@/components/ventas/VentaRegistradaModal";
import { LineaLibreModal } from "@/components/ventas/LineaLibreModal";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/hooks/useCart";
import { useDebounce } from "@/hooks/useDebounce";
import { useToast } from "@/context/ToastContext";
import { calcularVuelto, validateDiscount } from "@/utils/discount";
import * as productoService from "@/services/productoService";
import * as ventaService from "@/services/ventaService";
import * as clienteService from "@/services/clienteService";
import type { Producto } from "@/types/producto";
import { cartItemKey, type CartItem } from "@/types/cart";
import type { Cliente } from "@/types/cliente";
import type { Venta } from "@/types/venta";
import type { ComboParaVender } from "@/types/rotacion";

const SELECT_CLS =
  "rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink-soft transition-all focus:border-accent focus:shadow-focus focus:outline-none disabled:cursor-not-allowed disabled:bg-paper/60 disabled:text-ink-faint";

export function VentasPage() {
  const toast = useToast();
  const { user } = useAuth();
  const cart = useCart(user?.id);
  const carritoRef = useRef<HTMLDivElement>(null);

  // --- Búsqueda de productos ---
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [resultados, setResultados] = useState<Producto[]>([]);
  const [loading, setLoading] = useState(true);

  // --- Filtros por marca y modelo (aplicados en cliente sobre los resultados) ---
  const [marcaFilter, setMarcaFilter] = useState("");
  const [modeloFilter, setModeloFilter] = useState("");

  // Marcas y modelos disponibles según los resultados actuales.
  const marcasDisponibles = useMemo(() => {
    const set = new Set<string>();
    resultados.forEach((p) => { if (p.marca) set.add(p.marca); });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "es"));
  }, [resultados]);

  const modelosDisponibles = useMemo(() => {
    const set = new Set<string>();
    resultados.forEach((p) => {
      if (p.modelo && (!marcaFilter || p.marca === marcaFilter)) set.add(p.modelo);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "es"));
  }, [resultados, marcaFilter]);

  const productosFiltrados = useMemo(
    () =>
      resultados.filter(
        (p) =>
          (!marcaFilter || p.marca === marcaFilter) &&
          (!modeloFilter || p.modelo === modeloFilter),
      ),
    [resultados, marcaFilter, modeloFilter],
  );

  // Si los filtros dejan de existir al cambiar los resultados, se limpian.
  useEffect(() => {
    if (marcaFilter && !marcasDisponibles.includes(marcaFilter)) {
      setMarcaFilter("");
      setModeloFilter("");
    }
  }, [marcasDisponibles, marcaFilter]);
  useEffect(() => {
    if (modeloFilter && !modelosDisponibles.includes(modeloFilter)) {
      setModeloFilter("");
    }
  }, [modelosDisponibles, modeloFilter]);

  // --- Clientes (para ventas al crédito) ---
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [clientesLoading, setClientesLoading] = useState(true);

  // --- Modales / envío ---
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [libreOpen, setLibreOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fechaBoleta, setFechaBoleta] = useState("");
  const [recibido, setRecibido] = useState("");
  const [registrada, setRegistrada] = useState<{ venta: Venta; vuelto: number | null } | null>(
    null,
  );

  // Carga de clientes (una vez).
  useEffect(() => {
    let active = true;
    clienteService
      .getClientes()
      .then((data) => active && setClientes(data))
      .catch(() => active && setClientes([]))
      .finally(() => active && setClientesLoading(false));
    return () => {
      active = false;
    };
  }, []);

  // Venta a medias recuperada: precios y stock pudieron cambiar mientras tanto.
  const { actualizarProductos } = cart;
  const recuperados = useRef(
    cart.items.flatMap((it) => (it.kind === "producto" ? [it] : [])),
  );
  useEffect(() => {
    const previos = recuperados.current;
    if (previos.length === 0) return;
    let active = true;
    Promise.all(previos.map((it) => productoService.getProducto(it.producto.id)))
      .then((actuales) => {
        if (!active) return;
        actualizarProductos(actuales);
        const cambio = actuales.some((p, i) => {
          const { producto, cantidad } = previos[i];
          return (
            !p.is_active ||
            p.stock < cantidad ||
            Number(p.precio_venta) !== Number(producto.precio_venta)
          );
        });
        if (cambio) toast.warning("Cambió un precio o el stock: revisa el carrito");
      })
      .catch(() => {}); // El servidor vuelve a validar todo al registrar.
    return () => {
      active = false;
    };
  }, [actualizarProductos, toast]);

  // Carga inicial y búsqueda. Vacío = lista general; con término = /buscar.
  const loadProductos = useCallback(async (term: string) => {
    setLoading(true);
    try {
      const data = term.trim()
        ? await productoService.searchProductos(term.trim())
        : await productoService.getProductos();
      setResultados(data);
    } catch {
      toast.error("No se pudieron cargar los productos");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadProductos(debouncedSearch);
  }, [debouncedSearch, loadProductos]);

  // Validación de descuento (memoizada) contra el subtotal actual.
  const discountError = useMemo(
    () => validateDiscount(cart.totals.subtotal, cart.descuento),
    [cart.totals.subtotal, cart.descuento],
  );

  // Validación de crédito: si es a crédito, debe haber un cliente elegido.
  const clienteError = useMemo(
    () =>
      cart.tipoPago === "credito" && cart.clienteId == null
        ? "Selecciona un cliente para la venta al crédito"
        : null,
    [cart.tipoPago, cart.clienteId],
  );

  // --- Combo elegido en "Combos sugeridos": llega por la navegación ---
  const navigate = useNavigate();
  const combo = (useLocation().state as { combo?: ComboParaVender } | null)?.combo;
  const comboCargado = useRef(false);
  const { addItem, setDescuento } = cart;
  useEffect(() => {
    if (!combo || comboCargado.current) return;
    comboCargado.current = true;
    // Se borra de la navegación para que recargar la página no lo repita.
    navigate(".", { replace: true, state: null });
    Promise.all(combo.productos.map(productoService.getProducto))
      .then((productos) => {
        // O entran todos o ninguno: la rebaja solo vale para el combo completo.
        if (!productos.every((p) => p.stock > 0)) {
          toast.warning("Un producto del combo ya no está disponible");
          return;
        }
        productos.forEach((p) => addItem(p));
        if (combo.ahorro > 0) setDescuento("monto", combo.ahorro);
        toast.success("Combo en el carrito: revisa y confirma la venta");
      })
      .catch(() => toast.error("No se pudo cargar el combo"));
  }, [combo, navigate, addItem, setDescuento, toast]);

  // El vuelto solo tiene sentido si se cobra en efectivo ahora mismo.
  const cobraEfectivo = cart.metodoPago === "efectivo" && cart.tipoPago === "contado";

  // --- Handlers de carrito ---
  const handleAdd = (producto: Producto) => {
    const result = cart.addItem(producto);
    if (result === "out_of_stock") {
      toast.warning("Producto agotado");
    } else if (result === "max_stock") {
      toast.warning("Alcanzaste el stock disponible");
    } else if (!window.matchMedia("(min-width: 1024px)").matches) {
      return; // La barra del carrito ya lo muestra y el aviso taparía el buscador.
    } else if (result === "incremented") {
      toast.success("Cantidad actualizada");
    } else {
      toast.success("Producto agregado");
    }
  };

  const handleRemove = (item: CartItem) => {
    cart.removeItem(cartItemKey(item));
    toast.info("Producto eliminado");
  };

  // Agrega una línea libre (producto no registrado) al carrito.
  const handleAddLibre = (data: Parameters<typeof cart.addLibre>[0]) => {
    cart.addLibre(data);
    toast.success("Línea libre agregada");
  };

  // --- Confirmar venta ---
  const handleConfirm = async (fecha: string) => {
    if (cart.isEmpty) {
      toast.warning("Carrito vacío");
      return;
    }
    if (discountError) {
      toast.error(discountError);
      return;
    }
    if (clienteError) {
      toast.error(clienteError);
      return;
    }
    setSubmitting(true);
    cart.setRegistrando(true);
    try {
      const payload = ventaService.buildVentaPayload(cart.items, cart.descuento, {
        metodoPago: cart.metodoPago,
        tipoPago: cart.tipoPago,
        clienteId: cart.clienteId,
        clienteNombre: cart.clienteNombre,
        clienteDocumento: cart.clienteDocumento,
      });
      payload.fecha = fecha;
      const venta = await ventaService.createVenta(payload);
      const vuelto = cobraEfectivo ? calcularVuelto(recibido, Number(venta.total)) : null;
      setRegistrada({ venta, vuelto: vuelto !== null && vuelto >= 0 ? vuelto : null });
      cart.clear();
      setFechaBoleta("");
      setConfirmOpen(false);
      // Refrescamos resultados para reflejar el stock descontado.
      await loadProductos(debouncedSearch);
      // Recargamos clientes: refleja la nueva deuda (crédito) y hace que un
      // cliente recién creado en una venta al contado aparezca en el selector.
      clienteService.getClientes().then(setClientes).catch(() => {});
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo registrar la venta");
    } finally {
      setSubmitting(false);
      cart.setRegistrando(false);
    }
  };

  const handleNuevaVenta = useCallback(() => {
    setRegistrada(null);
    setSearch("");
    window.scrollTo({ top: 0 });
    // En el celular no se enfoca: abriría el teclado sobre la lista.
    if (window.matchMedia("(pointer: fine)").matches) {
      window.setTimeout(() => document.getElementById("buscar-producto-venta")?.focus(), 0);
    }
  }, []);

  // --- Cancelar venta ---
  const handleCancel = () => {
    cart.clear();
    setFechaBoleta("");
    setCancelOpen(false);
    toast.info("Venta cancelada");
  };

  const openConfirm = () => {
    if (cart.isEmpty) {
      toast.warning("Carrito vacío");
      return;
    }
    if (discountError) {
      toast.error(discountError);
      return;
    }
    if (clienteError) {
      toast.error(clienteError);
      return;
    }
    setRecibido("");
    setConfirmOpen(true);
  };

  return (
    <PageContainer
      title="Nueva venta"
      subtitle="Busca y agrega productos al carrito"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        {/* --- Izquierda: productos --- */}
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex-1">
              <SearchProductoVenta value={search} onChange={setSearch} />
            </div>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setLibreOpen(true)}
              title="Vender algo que no está registrado en el inventario"
            >
              <PlusCircle size={16} />
              Línea libre
            </Button>
          </div>

          {/* Filtros por marca y modelo */}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-white p-3 shadow-card">
            <select
              className={SELECT_CLS}
              value={marcaFilter}
              onChange={(e) => { setMarcaFilter(e.target.value); setModeloFilter(""); }}
              aria-label="Filtrar por marca"
            >
              <option value="">Todas las marcas</option>
              {marcasDisponibles.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
            <select
              className={SELECT_CLS}
              value={modeloFilter}
              onChange={(e) => setModeloFilter(e.target.value)}
              aria-label="Filtrar por modelo"
              disabled={modelosDisponibles.length === 0}
            >
              <option value="">Todos los modelos</option>
              {modelosDisponibles.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
            {(marcaFilter || modeloFilter) ? (
              <button
                type="button"
                onClick={() => { setMarcaFilter(""); setModeloFilter(""); }}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm text-ink-faint transition-colors hover:bg-line/60 hover:text-ink"
              >
                <X size={14} />
                Limpiar
              </button>
            ) : null}
            <span className="ml-auto text-xs text-ink-faint">
              {productosFiltrados.length} producto{productosFiltrados.length !== 1 ? "s" : ""}
            </span>
          </div>

          <ProductoVentaTable
            productos={productosFiltrados}
            loading={loading}
            onAdd={handleAdd}
          />
        </div>

        {/* --- Derecha: resumen (sticky) --- */}
        <div ref={carritoRef} className="min-w-0 scroll-mt-20">
        <TotalCard
          items={cart.items}
          totals={cart.totals}
          descuento={cart.descuento}
          metodoPago={cart.metodoPago}
          tipoPago={cart.tipoPago}
          clienteId={cart.clienteId}
          clientes={clientes}
          clientesLoading={clientesLoading}
          clienteError={clienteError}
          clienteNombre={cart.clienteNombre}
          clienteDocumento={cart.clienteDocumento}
          discountError={discountError}
          submitting={submitting}
          onIncrement={cart.increment}
          onDecrement={cart.decrement}
          onRemove={handleRemove}
          onDescuentoTipo={(tipo) => cart.setDescuento(tipo, cart.descuento.valor)}
          onDescuentoValor={(valor) => cart.setDescuento(cart.descuento.tipo, valor)}
          onMetodoPago={cart.setMetodoPago}
          onTipoPago={cart.setTipoPago}
          onCliente={cart.setClienteId}
          onNombreChange={cart.setClienteNombre}
          onDocumentoChange={cart.setClienteDocumento}
          onCancel={() => setCancelOpen(true)}
          onConfirm={openConfirm}
        />
        </div>
      </div>

      <BarraCarrito totals={cart.totals} carritoRef={carritoRef} />

      {registrada ? (
        <VentaRegistradaModal
          venta={registrada.venta}
          vuelto={registrada.vuelto}
          onNuevaVenta={handleNuevaVenta}
        />
      ) : null}

      <ConfirmVentaModal
        open={confirmOpen}
        totals={cart.totals}
        metodoPago={cart.metodoPago}
        submitting={submitting}
        fecha={fechaBoleta}
        onFechaChange={setFechaBoleta}
        recibido={cobraEfectivo ? recibido : null}
        onRecibidoChange={setRecibido}
        onConfirm={handleConfirm}
        onClose={() => {
          if (!submitting) setConfirmOpen(false);
        }}
      />

      <CancelVentaModal
        open={cancelOpen}
        onConfirm={handleCancel}
        onClose={() => setCancelOpen(false)}
      />

      <LineaLibreModal
        open={libreOpen}
        onClose={() => setLibreOpen(false)}
        onAdd={handleAddLibre}
      />
    </PageContainer>
  );
}
