/**
 * Servicio de rotación (qué se vende más rápido), sugerencias de compra e
 * historial de stock.
 */

import { axiosClient } from "@/api/axiosClient";
import { resolveAxiosError } from "@/utils/errorHandler";
import type { Producto } from "@/types/producto";
import type {
  CambioStock,
  FiltrosRotacion,
  MovimientoStock,
  ReporteRotacion,
  SugerenciaCompra,
  SugerenciasCombos,
} from "@/types/rotacion";

export async function getRotacion(filtros: FiltrosRotacion): Promise<ReporteRotacion> {
  try {
    const { data } = await axiosClient.get<ReporteRotacion>("/rotacion", {
      // Axios omite los valores undefined.
      params: filtros,
    });
    return data;
  } catch (error) {
    throw new Error(resolveAxiosError(error, "No se pudo cargar el reporte de ventas"));
  }
}

/** Qué pedir y cuánto, para cubrir `cobertura` días de venta. */
export async function getSugerencias(cobertura: number): Promise<SugerenciaCompra[]> {
  try {
    const { data } = await axiosClient.get<SugerenciaCompra[]>("/rotacion/sugerencias", {
      params: { cobertura },
    });
    return data;
  } catch (error) {
    throw new Error(resolveAxiosError(error, "No se pudieron cargar los productos por pedir"));
  }
}

/** Qué ofrecer junto, con `descuento` % de rebaja en el producto que no sale. */
export async function getCombos(descuento: number): Promise<SugerenciasCombos> {
  try {
    const { data } = await axiosClient.get<SugerenciasCombos>("/rotacion/combos", {
      params: { descuento },
    });
    return data;
  } catch (error) {
    throw new Error(resolveAxiosError(error, "No se pudieron cargar los combos"));
  }
}

/** Registra la llegada de mercadería o corrige el stock tras contarlo. */
export async function cambiarStock(id: number, cambio: CambioStock): Promise<Producto> {
  try {
    const { data } = await axiosClient.post<Producto>(`/productos/${id}/stock`, cambio);
    return data;
  } catch (error) {
    throw new Error(resolveAxiosError(error, "No se pudo actualizar el stock"));
  }
}

export async function getMovimientos(id: number): Promise<MovimientoStock[]> {
  try {
    const { data } = await axiosClient.get<MovimientoStock[]>(`/productos/${id}/movimientos`);
    return data;
  } catch (error) {
    throw new Error(resolveAxiosError(error, "No se pudo cargar el historial"));
  }
}
