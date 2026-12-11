/** Estado de la conversación con el asistente: enviar, confirmar, abrir y borrar. */

import { useCallback, useEffect, useState } from "react";
import {
  eliminarConversacion,
  getConversacion,
  getConversaciones,
  getEstadoAsistente,
  preguntar,
  resolverAccion,
} from "@/services/asistenteService";
import type {
  Accion,
  ConversacionResumen,
  EstadoAsistente,
  EventoAsistente,
  Mensaje,
} from "@/types/asistente";
import { getErrorMessage } from "@/utils/errorHandler";

/** Cambia una tarjeta donde esté; devuelve null si todavía no aparece. */
function reemplazarAccion(mensajes: Mensaje[], accion: Accion): Mensaje[] | null {
  let encontrada = false;
  const nuevos = mensajes.map((m) => ({
    ...m,
    partes: m.partes.map((p) => {
      if (p.tipo !== "accion" || p.accion.id !== accion.id) return p;
      encontrada = true;
      return { ...p, accion };
    }),
  }));
  return encontrada ? nuevos : null;
}

function aplicar(mensajes: Mensaje[], evento: EventoAsistente): Mensaje[] {
  if (evento.tipo === "inicio") return mensajes;
  if (evento.tipo === "accion") {
    const cambiados = reemplazarAccion(mensajes, evento.accion);
    if (cambiados) return cambiados;
  }
  const anteriores = mensajes.slice(0, -1);
  const ultimo = mensajes[mensajes.length - 1];
  if (evento.tipo === "error") return [...anteriores, { ...ultimo, error: evento.mensaje }];

  const parte = ultimo.partes[ultimo.partes.length - 1];
  if (evento.tipo === "texto" && parte?.tipo === "texto") {
    const unida = { ...parte, texto: parte.texto + evento.texto };
    return [...anteriores, { ...ultimo, partes: [...ultimo.partes.slice(0, -1), unida] }];
  }
  return [...anteriores, { ...ultimo, partes: [...ultimo.partes, evento] }];
}

export function useAsistente(onCambio: () => void) {
  const [estado, setEstado] = useState<EstadoAsistente | null>(null);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [conversaciones, setConversaciones] = useState<ConversacionResumen[]>([]);
  const [conversacionId, setConversacionId] = useState<number | null>(null);
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [respondiendo, setRespondiendo] = useState(false);

  const actualizar = useCallback(async () => {
    try {
      const [e, c] = await Promise.all([getEstadoAsistente(), getConversaciones()]);
      setEstado(e);
      setConversaciones(c);
      setErrorCarga(null);
    } catch (error) {
      setErrorCarga(getErrorMessage(error));
    }
  }, []);

  useEffect(() => {
    void actualizar();
  }, [actualizar]);

  const enviar = async (texto: string) => {
    const mensaje = texto.trim();
    if (!mensaje || respondiendo) return;
    setRespondiendo(true);
    setMensajes((m) => [
      ...m,
      { rol: "usuario", partes: [{ tipo: "texto", texto: mensaje }] },
      { rol: "asistente", partes: [] },
    ]);
    try {
      await preguntar(mensaje, conversacionId, (evento) => {
        if (evento.tipo === "inicio") setConversacionId(evento.conversacion_id);
        setMensajes((m) => aplicar(m, evento));
      });
    } catch (error) {
      setMensajes((m) => aplicar(m, { tipo: "error", mensaje: getErrorMessage(error) }));
    } finally {
      setRespondiendo(false);
      void actualizar();
    }
  };

  const resolver = async (accion: Accion, decision: "confirmar" | "cancelar") => {
    const resuelta = await resolverAccion(accion.id, decision);
    setMensajes((m) => reemplazarAccion(m, resuelta) ?? m);
    if (resuelta.estado === "ejecutada") onCambio();
  };

  const nueva = () => {
    setConversacionId(null);
    setMensajes([]);
  };

  const abrir = async (id: number) => {
    const c = await getConversacion(id);
    setConversacionId(c.id);
    setMensajes(c.mensajes);
  };

  const eliminar = async (id: number) => {
    await eliminarConversacion(id);
    setConversaciones((c) => c.filter((x) => x.id !== id));
    if (id === conversacionId) nueva();
  };

  return {
    estado, errorCarga, conversaciones, conversacionId, mensajes, respondiendo,
    actualizar, enviar, resolver, nueva, abrir, eliminar,
  };
}
