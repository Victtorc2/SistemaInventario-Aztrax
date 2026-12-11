/**
 * Servicio del dashboard.
 *
 * Encapsula las llamadas a /dashboard usando el axiosClient (JWT automático).
 */

import { axiosClient } from "@/api/axiosClient";
import { resolveAxiosError } from "@/utils/errorHandler";
import type {
  DashboardCompleto,
  GraficosDashboard,
  ResumenDashboard,
  VentaPorDia,
} from "@/types/dashboard";

export interface VentasProductoResultado {
  total: number;
  page: number;
  page_size: number;
  items: {
    producto_id: number; codigo: string; nombre: string; marca: string;
    modelo: string | null; color: string | null; activo: boolean;
    veces_vendido: number; unidades_vendidas: number;
  }[];
}

export async function getVentasProducto(q: string, page: number): Promise<VentasProductoResultado> {
  try {
    const { data } = await axiosClient.get<VentasProductoResultado>("/dashboard/ventas-por-producto", {
      params: { q, page, page_size: 20 },
    });
    return data;
  } catch (error) {
    throw new Error(resolveAxiosError(error, "No se pudieron consultar las ventas por producto"));
  }
}

/** Obtiene las métricas completas del dashboard. */
export async function getDashboard(
  dias = 14,
  top = 5,
  mes?: string,
): Promise<DashboardCompleto> {
  try {
    const { data } = await axiosClient.get<DashboardCompleto>("/dashboard", {
      params: { dias, top, mes },
    });
    return data;
  } catch (error) {
    throw new Error(resolveAxiosError(error, "No se pudo cargar el dashboard"));
  }
}

/** Datos de los gráficos: comparación, meses, semana, horas y categorías. */
export async function getGraficos(mes?: string): Promise<GraficosDashboard> {
  try {
    const { data } = await axiosClient.get<GraficosDashboard>("/dashboard/graficos", { params: { mes } });
    return data;
  } catch (error) {
    throw new Error(resolveAxiosError(error, "No se pudieron cargar los gráficos"));
  }
}

/**
 * Serie de ventas por día en un rango de fechas (para el gráfico con
 * navegación temporal). Las fechas van en formato ISO "YYYY-MM-DD".
 */
export async function getVentasPorDia(
  desde: string,
  hasta: string,
): Promise<VentaPorDia[]> {
  try {
    const { data } = await axiosClient.get<VentaPorDia[]>(
      "/dashboard/ventas-por-dia",
      { params: { desde, hasta } },
    );
    return data;
  } catch (error) {
    throw new Error(
      resolveAxiosError(error, "No se pudieron cargar las ventas por día"),
    );
  }
}

/** Obtiene solo las tarjetas KPI (respuesta ligera). */
export async function getResumen(): Promise<ResumenDashboard> {
  try {
    const { data } = await axiosClient.get<ResumenDashboard>(
      "/dashboard/resumen",
    );
    return data;
  } catch (error) {
    throw new Error(resolveAxiosError(error, "No se pudo cargar el resumen"));
  }
}
