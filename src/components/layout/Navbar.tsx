/**
 * Navbar: barra superior.
 *
 * Muestra (de izquierda a derecha): botón de menú en móvil, el breadcrumb,
 * la fecha actual (oculta en pantallas pequeñas), el acceso al asistente y el
 * nombre del usuario con un botón de logout compacto.
 */

import { Menu, CalendarDays, Fish } from "lucide-react";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { useAuth } from "@/hooks/useAuth";

interface NavbarProps {
  onOpenSidebar: () => void;
  onOpenAsistente: () => void;
}

export function Navbar({ onOpenSidebar, onOpenAsistente }: NavbarProps) {
  const { user } = useAuth();

  // Fecha actual legible en español (p. ej. "lun, 26 may 2026").
  const today = new Date().toLocaleDateString("es-PE", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-paper/80 px-4 backdrop-blur-md md:px-6">
      {/* Botón de menú (solo móvil) */}
      <button
        type="button"
        onClick={onOpenSidebar}
        className="rounded-lg p-2 text-ink-soft transition-colors hover:bg-line/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 md:hidden"
        aria-label="Abrir menú"
      >
        <Menu size={20} />
      </button>

      <Breadcrumb />

      <div className="ml-auto flex items-center gap-4">
        <span className="hidden items-center gap-1.5 text-sm text-ink-faint lg:inline-flex">
          <CalendarDays size={14} />
          {today}
        </span>
        <button
          type="button"
          onClick={onOpenAsistente}
          aria-label="Abrir asistente"
          className="inline-flex items-center gap-2 rounded-xl bg-midnight px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-midnight-line focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
        >
          <Fish size={16} className="text-accent" aria-hidden="true" />
          <span className="hidden sm:inline">Asistente</span>
        </button>
        <div className="hidden text-right sm:block">
          <p className="text-sm font-medium leading-none">
            {user?.nombre ?? "Administrador"}
          </p>
        </div>
        {/* En el celular está al final del menú lateral. */}
        <div className="hidden md:block">
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
