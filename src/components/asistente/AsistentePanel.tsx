/**
 * AsistentePanel: chat lateral con el asistente de IA.
 *
 * Se abre sobre cualquier pantalla sin taparla del todo, así se puede preguntar
 * mientras se trabaja. Permanece montado al cerrarse para no perder la respuesta.
 */

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import {
  ArrowUp,
  Banknote,
  Fish,
  Gift,
  History,
  KeyRound,
  Maximize2,
  Minimize2,
  PackagePlus,
  ShoppingCart,
  SquarePen,
  Trash2,
  TrendingUp,
  Truck,
  X,
  type LucideIcon,
} from "lucide-react";
import { MensajeChat } from "@/components/asistente/MensajeChat";
import { Loader } from "@/components/ui/Loader";
import { useToast } from "@/context/ToastContext";
import { useAsistente } from "@/hooks/useAsistente";
import { useAuth } from "@/hooks/useAuth";
import { getErrorMessage } from "@/utils/errorHandler";
import { formatDate, formatMoney } from "@/utils/format";

interface Props {
  abierto: boolean;
  onCerrar: () => void;
  /** Se llama cuando una acción cambió datos del sistema. */
  onCambio: () => void;
}

interface Sugerencia {
  icono: LucideIcon;
  texto: string;
  /** Si termina en espacio, se deja escrita para que el usuario la complete. */
  mensaje: string;
}

const PREGUNTAS: Sugerencia[] = [
  { icono: TrendingUp, texto: "¿Cómo van mis ventas este mes?", mensaje: "¿Cómo van mis ventas este mes frente al mes pasado?" },
  { icono: Truck, texto: "¿Qué tengo que pedir esta semana?", mensaje: "¿Qué tengo que pedir esta semana y cuánto me cuesta?" },
  { icono: Gift, texto: "Arma un combo para lo que no sale", mensaje: "Sugiéreme un combo para vender lo que no sale y escríbeme el anuncio para WhatsApp" },
];

const TAREAS: Sugerencia[] = [
  { icono: ShoppingCart, texto: "Registrar una venta", mensaje: "Registra una venta de " },
  { icono: PackagePlus, texto: "Llegó mercadería", mensaje: "Llegaron " },
  { icono: Banknote, texto: "Anotar un gasto", mensaje: "Anota un gasto de " },
];

const ICONO =
  "rounded-lg p-2 text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50 disabled:opacity-40";

export function AsistentePanel({ abierto, onCerrar, onCambio }: Props) {
  const { user } = useAuth();
  const toast = useToast();
  const chat = useAsistente(onCambio);
  const [texto, setTexto] = useState("");
  const [ancho, setAncho] = useState(false);
  const [verHistorial, setVerHistorial] = useState(false);
  const entrada = useRef<HTMLTextAreaElement>(null);
  const lista = useRef<HTMLDivElement>(null);
  const seguir = useRef(true);

  const { estado, mensajes, respondiendo } = chat;
  const sinPreguntas = estado !== null && estado.preguntas_hoy >= estado.limite_diario;

  useEffect(() => {
    if (abierto) entrada.current?.focus();
  }, [abierto, verHistorial, estado?.activo]);

  // Sigue la respuesta mientras se escribe, salvo que el usuario haya subido a leer.
  useEffect(() => {
    const el = lista.current;
    if (el && seguir.current) el.scrollTop = el.scrollHeight;
  }, [mensajes, respondiendo, verHistorial]);

  // El cuadro de texto crece con lo escrito.
  useEffect(() => {
    const el = entrada.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [texto]);

  const enviar = (mensaje: string) => {
    if (!mensaje.trim() || respondiendo) return;
    seguir.current = true;
    setTexto("");
    void chat.enviar(mensaje);
  };

  const usar = (s: Sugerencia) => {
    if (!s.mensaje.endsWith(" ")) return enviar(s.mensaje);
    setTexto(s.mensaje);
    entrada.current?.focus();
  };

  const alTeclear = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      enviar(texto);
    }
  };

  const intentar = async (tarea: Promise<void>) => {
    try {
      await tarea;
    } catch (e) {
      toast.error(getErrorMessage(e));
    }
  };

  const sugerencias = (titulo: string, opciones: Sugerencia[]) => (
    <div>
      <h3 className="mb-1.5 text-xs font-medium text-ink-soft">{titulo}</h3>
      <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
        {opciones.map((s) => (
          <li key={s.texto}>
            <button
              type="button"
              onClick={() => usar(s)}
              disabled={sinPreguntas}
              className="flex w-full items-center gap-3 px-3.5 py-3 text-left text-sm transition-colors hover:bg-accent-soft focus:outline-none focus-visible:bg-accent-soft disabled:opacity-50"
            >
              <s.icono size={17} className="shrink-0 text-accent-deep" aria-hidden="true" />
              {s.texto}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );

  let contenido;
  if (chat.errorCarga && mensajes.length === 0) {
    contenido = (
      <div className="m-auto max-w-xs text-center text-sm text-ink-soft">
        <p>{chat.errorCarga}</p>
        <button
          type="button"
          onClick={() => void chat.actualizar()}
          className="mt-2 font-medium text-accent-deep hover:underline"
        >
          Volver a intentar
        </button>
      </div>
    );
  } else if (!estado) {
    contenido = <Loader className="m-auto text-ink-faint" size={22} />;
  } else if (verHistorial) {
    contenido = (
      <div className="w-full">
        <h3 className="mb-2 text-sm font-semibold">Conversaciones anteriores</h3>
        {chat.conversaciones.length === 0 ? (
          <p className="text-sm text-ink-soft">Aquí aparecerán tus conversaciones.</p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
            {chat.conversaciones.map((c) => (
              <li key={c.id} className="flex items-center">
                <button
                  type="button"
                  onClick={() => {
                    seguir.current = true;
                    void intentar(chat.abrir(c.id).then(() => setVerHistorial(false)));
                  }}
                  className="min-w-0 flex-1 px-3.5 py-3 text-left transition-colors hover:bg-accent-soft focus:outline-none focus-visible:bg-accent-soft"
                >
                  <span className="block truncate text-sm">{c.titulo}</span>
                  <span className="text-xs text-ink-soft">{formatDate(c.actualizada_at)}</span>
                </button>
                <button
                  type="button"
                  aria-label={`Eliminar la conversación "${c.titulo}"`}
                  onClick={() => void intentar(chat.eliminar(c.id))}
                  className="mr-1.5 rounded-lg p-2 text-ink-faint transition-colors hover:bg-rose-50 hover:text-danger focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
                >
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  } else if (mensajes.length > 0) {
    contenido = (
      <div className="w-full space-y-6">
        {mensajes.map((m, i) => (
          <MensajeChat
            key={i}
            mensaje={m}
            escribiendo={respondiendo && i === mensajes.length - 1}
            onResolver={chat.resolver}
            onNavegar={() => {
              // En el celular el chat ocupa toda la pantalla: se cierra para ver el destino.
              if (window.matchMedia("(max-width: 767px)").matches) onCerrar();
            }}
          />
        ))}
      </div>
    );
  } else if (!estado.activo) {
    contenido = (
      <div className="m-auto max-w-xs text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent-deep">
          <KeyRound size={22} aria-hidden="true" />
        </span>
        <h3 className="mt-4 font-semibold">Falta activar el asistente</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
          Crea una clave en platform.claude.com y guárdala en Railway, en las variables del
          backend, con el nombre{" "}
          <code className="break-all rounded bg-line/70 px-1 py-0.5 text-xs text-ink">
            ANTHROPIC_API_KEY
          </code>
          .
        </p>
      </div>
    );
  } else {
    contenido = (
      <div className="w-full space-y-5">
        <div>
          <h3 className="text-xl font-semibold">
            Hola{user?.nombre ? `, ${user.nombre.split(" ")[0]}` : ""}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">
            Pregúntame por tu negocio o pídeme que registre algo. Siempre te muestro el detalle
            antes, y tú confirmas.
          </p>
        </div>
        {sugerencias("Preguntar", PREGUNTAS)}
        {sugerencias("Hacer", TAREAS)}
      </div>
    );
  }

  return (
    <aside
      role="dialog"
      aria-label="Asistente"
      aria-hidden={!abierto}
      onKeyDown={(e) => {
        if (e.key === "Escape") onCerrar();
      }}
      className={[
        "fixed inset-y-0 right-0 z-40 flex w-full flex-col bg-paper shadow-[0_0_60px_-12px_rgba(15,23,42,0.35)]",
        "transition-[transform,visibility,max-width] duration-300 ease-out motion-reduce:transition-none",
        ancho ? "md:max-w-3xl" : "md:max-w-[430px]",
        abierto ? "visible translate-x-0" : "invisible translate-x-full",
      ].join(" ")}
    >
      <header className="flex h-16 shrink-0 items-center gap-1 bg-midnight pl-4 pr-2 text-white">
        <span className="mr-2 flex h-9 w-9 items-center justify-center rounded-xl bg-accent">
          <Fish size={19} aria-hidden="true" />
        </span>
        <h2 className="mr-auto text-sm font-semibold">Asistente</h2>
        <button
          type="button"
          className={ICONO}
          aria-label="Nueva conversación"
          title="Nueva conversación"
          disabled={respondiendo}
          onClick={() => {
            chat.nueva();
            setVerHistorial(false);
            entrada.current?.focus();
          }}
        >
          <SquarePen size={18} />
        </button>
        <button
          type="button"
          className={ICONO}
          aria-label="Conversaciones anteriores"
          title="Conversaciones anteriores"
          aria-pressed={verHistorial}
          disabled={respondiendo}
          onClick={() => setVerHistorial((v) => !v)}
        >
          <History size={18} />
        </button>
        <button
          type="button"
          className={`${ICONO} hidden md:block`}
          aria-label={ancho ? "Reducir" : "Ampliar"}
          title={ancho ? "Reducir" : "Ampliar"}
          onClick={() => setAncho((v) => !v)}
        >
          {ancho ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
        </button>
        <button
          type="button"
          className={ICONO}
          aria-label="Cerrar asistente"
          title="Cerrar"
          onClick={onCerrar}
        >
          <X size={20} />
        </button>
      </header>

      <div
        ref={lista}
        onScroll={(e) => {
          const el = e.currentTarget;
          seguir.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
        }}
        className="flex-1 overflow-y-auto overscroll-contain"
      >
        <div className="mx-auto flex min-h-full max-w-2xl px-4 py-5" aria-live="polite" aria-busy={respondiendo}>
          {contenido}
        </div>
      </div>

      {estado?.activo && !verHistorial ? (
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            enviar(texto);
          }}
          className="mx-auto w-full max-w-2xl shrink-0 px-4 pb-3"
        >
          <div className="flex items-end gap-2 rounded-2xl border border-line bg-white p-1.5 shadow-card transition-colors focus-within:border-accent">
            <textarea
              ref={entrada}
              rows={1}
              value={texto}
              maxLength={4000}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={alTeclear}
              disabled={sinPreguntas}
              aria-label="Mensaje para el asistente"
              placeholder={sinPreguntas ? "Ya usaste las preguntas de hoy" : "Pregunta o pide algo…"}
              className="max-h-[140px] min-w-0 flex-1 resize-none bg-transparent px-2.5 py-2 text-base leading-6 placeholder:text-ink-soft/80 focus:outline-none md:text-sm"
            />
            <button
              type="submit"
              aria-label="Enviar"
              disabled={!texto.trim() || respondiendo || sinPreguntas}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-deep text-white transition-all hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 disabled:bg-line disabled:text-ink-faint"
            >
              {respondiendo ? <Loader size={16} /> : <ArrowUp size={18} />}
            </button>
          </div>
          <p className="mt-2 text-center text-[11px] tabular-nums text-ink-soft">
            {estado.preguntas_hoy} de {estado.limite_diario} preguntas hoy · unos{" "}
            {formatMoney(estado.gasto_mes_soles)} este mes
          </p>
        </form>
      ) : null}
    </aside>
  );
}
