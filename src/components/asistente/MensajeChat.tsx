/** MensajeChat: un mensaje del usuario o la respuesta del asistente por partes. */

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { RespuestaTexto } from "@/components/asistente/RespuestaTexto";
import { TarjetaAccion } from "@/components/asistente/TarjetaAccion";
import { Loader } from "@/components/ui/Loader";
import type { Accion, Mensaje } from "@/types/asistente";

interface Props {
  mensaje: Mensaje;
  /** True en la respuesta que todavía se está escribiendo. */
  escribiendo: boolean;
  onResolver: (accion: Accion, decision: "confirmar" | "cancelar") => Promise<void>;
  onNavegar: () => void;
}

export function MensajeChat({ mensaje, escribiendo, onResolver, onNavegar }: Props) {
  const [copiado, setCopiado] = useState(false);
  const textos = mensaje.partes.flatMap((p) => (p.tipo === "texto" ? [p.texto] : []));

  if (mensaje.rol === "usuario") {
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-accent-deep px-3.5 py-2.5 text-sm leading-relaxed text-white">
          {textos.join("\n")}
        </p>
      </div>
    );
  }

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(textos.join("\n\n").trim());
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 1800);
    } catch {
      setCopiado(false);
    }
  };

  const ultima = mensaje.partes[mensaje.partes.length - 1];

  return (
    <div className="space-y-3">
      {mensaje.partes.map((parte, i) => {
        if (parte.tipo === "texto") return <RespuestaTexto key={i} texto={parte.texto} />;
        if (parte.tipo === "accion") {
          return (
            <TarjetaAccion
              key={i}
              accion={parte.accion}
              onResolver={onResolver}
              onNavegar={onNavegar}
            />
          );
        }
        const anterior = mensaje.partes[i - 1];
        if (anterior?.tipo === "paso" && anterior.texto === parte.texto) return null;
        return (
          <p key={i} className="flex items-center gap-2 text-xs text-ink-soft">
            <Check size={13} className="text-success" aria-hidden="true" />
            {parte.texto}
          </p>
        );
      })}

      {escribiendo && ultima?.tipo !== "texto" ? (
        <Loader size={13} label="Un momento…" className="text-ink-soft [&>span]:text-xs" />
      ) : null}

      {mensaje.error ? (
        <p role="alert" className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
          {mensaje.error}
        </p>
      ) : null}

      {!escribiendo && textos.length > 0 ? (
        <button
          type="button"
          onClick={() => void copiar()}
          className="-ml-1.5 inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs text-ink-soft transition-colors hover:bg-line/60 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
        >
          {copiado ? <Check size={13} /> : <Copy size={13} />}
          {copiado ? "Copiado" : "Copiar"}
        </button>
      ) : null}
    </div>
  );
}
