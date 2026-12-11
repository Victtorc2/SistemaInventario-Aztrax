/** Tipos del asistente de IA (espejo de app/schemas/asistente.py). */

export interface EstadoAsistente {
  activo: boolean;
  preguntas_hoy: number;
  limite_diario: number;
  gasto_mes_soles: string;
}

export interface Tarjeta {
  titulo: string;
  boton: string;
  lineas: { texto: string; detalle: string; monto: string }[];
  datos: { etiqueta: string; valor: string }[];
  total: string | null;
  aviso: string | null;
  peligro: boolean;
}

export interface Accion {
  id: number;
  estado: "pendiente" | "ejecutada" | "cancelada" | "fallida";
  tarjeta: Tarjeta;
  resultado: { texto: string; enlace: { texto: string; ruta: string } | null } | null;
}

export type Parte =
  | { tipo: "texto"; texto: string }
  | { tipo: "paso"; texto: string }
  | { tipo: "accion"; accion: Accion };

export interface Mensaje {
  rol: "usuario" | "asistente";
  partes: Parte[];
  error?: string;
}

export interface ConversacionResumen {
  id: number;
  titulo: string;
  actualizada_at: string;
}

export interface Conversacion extends ConversacionResumen {
  mensajes: Mensaje[];
}

export type EventoAsistente =
  | { tipo: "inicio"; conversacion_id: number }
  | { tipo: "error"; mensaje: string }
  | Parte;
