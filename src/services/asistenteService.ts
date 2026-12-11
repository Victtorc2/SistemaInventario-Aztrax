/**
 * Servicio del asistente de IA. La clave de la API vive solo en el backend:
 * el panel nunca habla directamente con el proveedor.
 */

import { axiosClient, UNAUTHORIZED_EVENT } from "@/api/axiosClient";
import type {
  Accion,
  Conversacion,
  ConversacionResumen,
  EstadoAsistente,
  EventoAsistente,
} from "@/types/asistente";
import { getToken, removeToken } from "@/utils/auth";
import { resolveAxiosError } from "@/utils/errorHandler";

async function pedir<T>(peticion: Promise<{ data: T }>, fallback: string): Promise<T> {
  try {
    return (await peticion).data;
  } catch (error) {
    throw new Error(resolveAxiosError(error, fallback));
  }
}

export const getEstadoAsistente = () =>
  pedir(axiosClient.get<EstadoAsistente>("/asistente/estado"), "No se pudo abrir el asistente");

export const getConversaciones = () =>
  pedir(
    axiosClient.get<ConversacionResumen[]>("/asistente/conversaciones"),
    "No se pudieron cargar las conversaciones",
  );

export const getConversacion = (id: number) =>
  pedir(
    axiosClient.get<Conversacion>(`/asistente/conversaciones/${id}`),
    "No se pudo abrir la conversación",
  );

export const eliminarConversacion = (id: number) =>
  pedir(
    axiosClient.delete<void>(`/asistente/conversaciones/${id}`),
    "No se pudo eliminar la conversación",
  );

export const resolverAccion = (id: number, decision: "confirmar" | "cancelar") =>
  pedir(
    axiosClient.post<Accion>(`/asistente/acciones/${id}/${decision}`),
    "No se pudo completar la acción",
  );

/**
 * Envía una pregunta y entrega la respuesta a medida que llega.
 * Usa fetch porque axios no permite leer la respuesta por partes en el navegador.
 */
export async function preguntar(
  mensaje: string,
  conversacionId: number | null,
  onEvento: (evento: EventoAsistente) => void,
): Promise<void> {
  let respuesta: Response;
  try {
    respuesta = await fetch(axiosClient.getUri({ url: "/asistente/mensajes" }), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getToken() ?? ""}`,
      },
      body: JSON.stringify({ mensaje, conversacion_id: conversacionId }),
    });
  } catch {
    throw new Error("No se pudo conectar con el servidor");
  }
  if (respuesta.status === 401) {
    removeToken();
    window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
  }
  if (!respuesta.ok || !respuesta.body) {
    const cuerpo = await respuesta.json().catch(() => null);
    throw new Error(
      typeof cuerpo?.detail === "string" ? cuerpo.detail : "El asistente no pudo responder",
    );
  }

  const lector = respuesta.body.pipeThrough(new TextDecoderStream()).getReader();
  let pendiente = "";
  try {
    for (;;) {
      const { done, value } = await lector.read();
      if (done) return;
      const trozos = (pendiente + value).split("\n\n");
      pendiente = trozos.pop() ?? "";
      for (const trozo of trozos) {
        if (trozo.startsWith("data: ")) onEvento(JSON.parse(trozo.slice(6)));
      }
    }
  } catch {
    throw new Error("Se cortó la conexión antes de terminar la respuesta");
  }
}
