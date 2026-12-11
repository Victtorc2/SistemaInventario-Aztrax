/**
 * MainLayout: estructura visual principal de la app autenticada.
 *
 * Compone el Sidebar (fijo en escritorio, deslizante en móvil), el Navbar
 * superior y el área de contenido dinámico (<Outlet />). Gestiona el estado
 * de apertura del sidebar en móvil y el panel del asistente.
 */

import { lazy, Suspense, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Sidebar } from "@/components/layout/Sidebar";
import { Navbar } from "@/components/layout/Navbar";

const AsistentePanel = lazy(() =>
  import("@/components/asistente/AsistentePanel").then((m) => ({ default: m.AsistentePanel })),
);

export function MainLayout() {
  const { pathname } = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [asistente, setAsistente] = useState({ cargado: false, abierto: false });
  // Al cambiar, la página se vuelve a montar y muestra los datos nuevos.
  const [version, setVersion] = useState(0);

  const alCambiarDatos = () => {
    // En Ventas no: se perdería el carrito a medio armar.
    if (pathname !== "/ventas") setVersion((v) => v + 1);
  };

  return (
    <div className="min-h-screen bg-paper text-ink">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* El contenido se desplaza para dejar sitio al sidebar fijo (md+). */}
      <div className="md:pl-64">
        <Navbar
          onOpenSidebar={() => setSidebarOpen(true)}
          onOpenAsistente={() => setAsistente({ cargado: true, abierto: true })}
        />
        <main className="px-4 py-6 md:px-8 md:py-8">
          <Outlet key={version} />
        </main>
      </div>

      {asistente.cargado ? (
        <Suspense fallback={null}>
          <AsistentePanel
            abierto={asistente.abierto}
            onCerrar={() => setAsistente({ cargado: true, abierto: false })}
            onCambio={alCambiarDatos}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
