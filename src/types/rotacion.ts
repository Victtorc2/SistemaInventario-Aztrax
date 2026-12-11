/** Tipos de rotación, sugerencias de compra e historial de stock. */

export type Rotacion = "rapida" | "normal" | "lenta" | "sin_ventas" | "nuevo";
export type Tendencia = "sube" | "baja" | "estable" | "nueva";
export type FiltroRotacion = "rapida" | "normal" | "lenta" | "sin_ventas" | "por_agotarse";
export type OrdenRotacion = "velocidad" | "unidades" | "dias_stock" | "monto";
export type AgruparRotacion = "producto" | "modelo";

export interface FiltrosRotacion {
  dias?: number;
  desde?: string;
  hasta?: string;
  agrupar: AgruparRotacion;
  filtro?: FiltroRotacion;
  orden: OrdenRotacion;
  q?: string;
  categoria?: number;
  page: number;
  page_size: number;
}

export interface RotacionItem {
  clave: string;
  producto_id: number | null;
  codigo: string | null;
  nombre: string;
  marca: string;
  modelo: string | null;
  color: string | null;
  stock: number;
  unidades: number;
  veces_vendido: number;
  monto: string | number;
  venta_diaria: number;
  dias_disponibles: number;
  dias_stock: number | null;
  tendencia: Tendencia;
  variacion_pct: number | null;
  rotacion: Rotacion;
  por_agotarse: boolean;
  pocos_datos: boolean;
  valor_stock: string | number;
  /** Colores del modelo, al agrupar por modelo. */
  variantes: RotacionItem[];
}

export interface ReporteRotacion {
  desde: string;
  hasta: string;
  resumen: {
    rapida: number;
    por_agotarse: number;
    sin_ventas: number;
    dinero_sin_movimiento: string | number;
  };
  total: number;
  page: number;
  page_size: number;
  items: RotacionItem[];
  lineas_libres: {
    descripcion: string;
    veces: number;
    unidades: number;
    monto: string | number;
  }[];
}

export type Urgencia = "hoy" | "semana" | "esperar";

export interface SugerenciaCompra {
  producto_id: number;
  codigo: string;
  nombre: string;
  marca: string;
  modelo: string | null;
  color: string | null;
  proveedor_id: number;
  proveedor: string;
  proveedor_telefono: string | null;
  dias_entrega: number;
  stock: number;
  stock_minimo: number;
  venta_diaria: number;
  dias_stock: number | null;
  pocos_datos: boolean;
  urgencia: Urgencia;
  cantidad_sugerida: number;
  costo_unitario: string | number;
}

export interface CambioStock {
  /** "entrada" suma al stock; "conteo" lo fija en la cantidad indicada. */
  accion: "entrada" | "conteo";
  cantidad: number;
  nota?: string;
}

export interface MovimientoStock {
  id: number;
  tipo: "inicial" | "entrada" | "ajuste" | "venta" | "edicion" | "anulacion";
  cantidad: number;
  stock_resultante: number;
  venta_id: number | null;
  nota: string | null;
  fecha: string;
}

export interface ComboProducto {
  producto_id: number;
  codigo: string;
  nombre: string;
  marca: string;
  modelo: string | null;
  color: string | null;
  categoria: string;
  precio: string | number;
  stock: number;
  venta_diaria: number;
  valor_stock: string | number;
}

export interface Combo {
  gancho: ComboProducto;
  acompanante: ComboProducto;
  /** Por qué se sugieren juntos; `boletas` es cuántas lo respaldan. */
  motivo: "juntos" | "categorias" | "gancho";
  boletas: number;
  precio_normal: string | number;
  precio_combo: string | number;
  ahorro: string | number;
  ganancia: string | number;
  ganancia_extra: string | number;
  cantidad_posible: number;
}

export interface SugerenciasCombos {
  mover: Combo[];
  juntos: Combo[];
  omitidos: number;
}

/** Lo que CombosPanel deja en la navegación para armar la venta. */
export interface ComboParaVender {
  /** Ids de los productos. */
  productos: number[];
  ahorro: number;
}
