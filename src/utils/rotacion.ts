/** Textos sencillos para hablar del ritmo de venta y del stock. */

/** 2.34 -> "2.3 al día"; 0.25 -> "1 cada 4 días". */
export function textoRitmo(ventaDiaria: number): string {
  if (ventaDiaria <= 0) return "Sin ventas";
  if (ventaDiaria >= 0.95) {
    const n = ventaDiaria >= 10 ? Math.round(ventaDiaria) : Math.round(ventaDiaria * 10) / 10;
    return `${n} al día`;
  }
  const cada = Math.max(2, Math.round(1 / ventaDiaria));
  return cada > 60 ? "Menos de 1 cada 2 meses" : `1 cada ${cada} días`;
}

/** Cuánto dura el stock al ritmo actual. */
export function textoDuracion(dias: number | null, stock: number): string {
  if (stock <= 0) return "Agotado";
  if (dias === null) return "Sin ventas recientes";
  if (dias < 1.5) return "Alcanza para 1 día";
  if (dias > 180) return "Alcanza más de 6 meses";
  return `Alcanza para ${Math.round(dias)} días`;
}

/** "Rapala · X-Rap · Rojo" sin los campos vacíos. */
export function detalleProducto(p: {
  codigo?: string | null;
  marca: string;
  modelo: string | null;
  color: string | null;
}): string {
  return [p.codigo, p.marca, p.modelo, p.color].filter(Boolean).join(" · ");
}

/** Número para wa.me, o null si no es un celular válido (los de Perú llevan 51). */
export function numeroWhatsApp(telefono: string | null): string | null {
  const digitos = (telefono ?? "").replace(/\D/g, "");
  if (/^9\d{8}$/.test(digitos)) return `51${digitos}`;
  return /^519\d{8}$/.test(digitos) ? digitos : null;
}

/** Fecha de hoy en Perú, "YYYY-MM-DD". */
export function hoyPeru(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(new Date());
}
