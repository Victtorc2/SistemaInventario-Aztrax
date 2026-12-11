/**
 * BarraCarrito: en pantallas donde el carrito queda debajo de los productos,
 * muestra siempre el total y lleva hasta él. Se oculta al llegar al carrito.
 */

import { useEffect, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { ArrowDown, ShoppingCart } from "lucide-react";
import type { CartTotals } from "@/types/cart";
import { formatMoney } from "@/utils/format";

interface BarraCarritoProps {
  totals: CartTotals;
  carritoRef: RefObject<HTMLDivElement | null>;
}

export function BarraCarrito({ totals, carritoRef }: BarraCarritoProps) {
  const [carritoVisible, setCarritoVisible] = useState(false);

  useEffect(() => {
    const el = carritoRef.current;
    if (!el) return;
    const observador = new IntersectionObserver(
      ([entrada]) => setCarritoVisible(entrada.isIntersecting),
      { rootMargin: "0px 0px -120px 0px" },
    );
    observador.observe(el);
    return () => observador.disconnect();
  }, [carritoRef]);

  if (totals.unidades === 0 || carritoVisible) return null;

  // En <body> porque la animación de la página usa transform (ver Modal).
  return createPortal(
    <div className="animate-fade-in fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgba(15,23,42,0.25)] md:left-64 lg:hidden">
      <button
        type="button"
        onClick={() => carritoRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
        className="flex w-full items-center gap-3 rounded-xl bg-accent-deep px-4 py-3 text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:ring-offset-2"
      >
        <ShoppingCart size={18} aria-hidden="true" />
        <span className="text-sm">
          {totals.unidades} {totals.unidades === 1 ? "unidad" : "unidades"}
        </span>
        <span className="ml-auto text-lg font-semibold tabular-nums">
          {formatMoney(totals.total)}
        </span>
        <span className="inline-flex items-center gap-1 text-sm font-medium">
          Cobrar
          <ArrowDown size={16} aria-hidden="true" />
        </span>
      </button>
    </div>,
    document.body,
  );
}
