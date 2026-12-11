/** Gráficos del panel que se alimentan de GET /dashboard/graficos. */

import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { COLOR, ChartCard, EJE, Globo, enUnaLinea, montoCorto, num } from "@/components/dashboard/ChartCard";
import type { GraficosDashboard } from "@/types/dashboard";
import { formatMoney } from "@/utils/format";

const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const RESALTE = { fill: "rgba(99,102,241,0.07)" };
const MARGEN = { top: 8, right: 8, left: 0, bottom: 0 };

function nombreMes(mes: string, corto = false): string {
  const d = new Date(`${mes}-01T12:00:00`);
  return corto
    ? `${d.toLocaleDateString("es-PE", { month: "short" }).replace(".", "")} ${mes.slice(2, 4)}`
    : d.toLocaleDateString("es-PE", { month: "long", year: "numeric" });
}

/** 13 -> "1 p. m." */
function hora(h: number): string {
  return `${h % 12 || 12} ${h < 12 ? "a" : "p"}. m.`;
}

/** Avisa cuando la conclusión sale de muy pocas boletas. */
const aviso = (filas: { ventas: number }[]) =>
  filas.reduce((a, f) => a + f.ventas, 0) < 30 ? " Aún son pocas boletas: mira también el histórico." : "";

const boletas = (n: number) => (n === 1 ? "boleta" : "boletas");

export function ComparacionMesCard({ data }: { data: GraficosDashboard["comparacion"] }) {
  const actual = num(data.total_actual);
  const antes = num(data.total_anterior_a_la_fecha);
  const dif = actual - antes;
  const mes = nombreMes(data.mes);
  const previo = nombreMes(data.mes_anterior);
  const filas = data.dias.map((d) => ({
    dia: d.dia,
    actual: d.actual === null ? null : num(d.actual),
    anterior: d.anterior === null ? null : num(d.anterior),
  }));
  const texto = (v: number | null) => (v === null ? "—" : formatMoney(v));

  let conclusion = `Igual que en ${previo}.`;
  if (antes === 0) conclusion = `Llevas ${formatMoney(actual)}; no hay ventas anteriores para comparar.`;
  else if (dif !== 0) {
    const pct = Math.round((Math.abs(dif) / antes) * 100);
    conclusion = `${formatMoney(Math.abs(dif))} ${dif > 0 ? "más" : "menos"} (${pct} %) que en ${previo}${
      data.completo ? "" : " a esta misma fecha"
    }.`;
  }

  return (
    <ChartCard
      titulo={`¿Cómo va ${mes}?`}
      conclusion={conclusion}
      vacio={filas.every((f) => !f.actual && !f.anterior)}
      leyenda={[
        { color: COLOR.principal, label: mes },
        { color: COLOR.referencia, label: previo },
      ]}
      tabla={{
        columnas: ["Hasta el día", mes, previo],
        filas: filas.map((f) => [f.dia, texto(f.actual), texto(f.anterior)]),
      }}
    >
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={filas} margin={MARGEN} accessibilityLayer>
            <CartesianGrid stroke={COLOR.rejilla} vertical={false} />
            <XAxis dataKey="dia" {...EJE} minTickGap={16} />
            <YAxis {...EJE} width={44} tickFormatter={montoCorto} />
            <Tooltip
              cursor={{ stroke: COLOR.referencia }}
              content={({ active, payload }) => {
                const f = payload?.[0]?.payload as (typeof filas)[number] | undefined;
                if (!active || !f) return null;
                return (
                  <Globo
                    titulo={`Vendido hasta el día ${f.dia}`}
                    filas={[
                      { valor: texto(f.actual), label: mes, color: COLOR.principal },
                      { valor: texto(f.anterior), label: previo, color: COLOR.referencia },
                    ]}
                  />
                );
              }}
            />
            <Line dataKey="anterior" stroke={COLOR.referencia} strokeWidth={2} dot={false} isAnimationActive={false} />
            <Line dataKey="actual" stroke={COLOR.principal} strokeWidth={2} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}

export function MesesCard({ data }: { data: GraficosDashboard["meses"] }) {
  const filas = data.map((m) => ({
    ...m, corto: nombreMes(m.mes, true), vendido: num(m.vendido), ganancia: num(m.ganancia),
  }));
  // Con pocos meses se fija el ancho para que cada par de barras quede junto.
  const ancho = filas.length <= 6 ? 20 : undefined;
  const mejor = filas.reduce((a, b) => (b.vendido > a.vendido ? b : a), filas[0]);

  return (
    <ChartCard
      titulo="Ventas y ganancia por mes"
      conclusion={mejor ? `Tu mejor mes fue ${nombreMes(mejor.mes)}: vendiste ${formatMoney(mejor.vendido)}.` : null}
      vacio={!filas.some((f) => f.ventas > 0)}
      leyenda={[
        { color: COLOR.principal, label: "Vendido" },
        { color: COLOR.ganancia, label: "Ganancia (sin restar gastos)" },
      ]}
      tabla={{
        columnas: ["Mes", "Vendido", "Ganancia", "Boletas"],
        filas: filas.map((f) => [f.corto, formatMoney(f.vendido), formatMoney(f.ganancia), f.ventas]),
      }}
    >
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={filas} margin={MARGEN} barGap={2} barCategoryGap="24%" accessibilityLayer>
            <CartesianGrid stroke={COLOR.rejilla} vertical={false} />
            <XAxis dataKey="corto" {...EJE} minTickGap={8} />
            <YAxis {...EJE} width={44} tickFormatter={montoCorto} />
            <Tooltip
              cursor={RESALTE}
              content={({ active, payload }) => {
                const f = payload?.[0]?.payload as (typeof filas)[number] | undefined;
                if (!active || !f) return null;
                return (
                  <Globo
                    titulo={nombreMes(f.mes)}
                    filas={[
                      { valor: formatMoney(f.vendido), label: "Vendido", color: COLOR.principal },
                      { valor: formatMoney(f.ganancia), label: "Ganancia", color: COLOR.ganancia },
                      { valor: String(f.ventas), label: boletas(f.ventas) },
                    ]}
                  />
                );
              }}
            />
            <Bar dataKey="vendido" fill={COLOR.principal} radius={[4, 4, 0, 0]} barSize={ancho} maxBarSize={24} isAnimationActive={false} />
            <Bar dataKey="ganancia" fill={COLOR.ganancia} radius={[4, 4, 0, 0]} barSize={ancho} maxBarSize={24} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}

export function SemanaCard({ data }: { data: GraficosDashboard["semana"] }) {
  const filas = data.map((d) => ({
    nombre: DIAS[d.dia], corto: DIAS[d.dia].slice(0, 3), promedio: num(d.promedio), ventas: d.ventas,
  }));
  const mejor = filas.reduce((a, b) => (b.promedio > a.promedio ? b : a), filas[0]);

  return (
    <ChartCard
      titulo="¿Qué días vendes más?"
      conclusion={mejor ? `${mejor.nombre} es tu mejor día: ${formatMoney(mejor.promedio)} en promedio.${aviso(filas)}` : null}
      vacio={filas.length === 0}
      tabla={{
        columnas: ["Día", "Promedio por día", "Boletas"],
        filas: filas.map((f) => [f.nombre, formatMoney(f.promedio), f.ventas]),
      }}
    >
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={filas} margin={MARGEN} accessibilityLayer>
            <CartesianGrid stroke={COLOR.rejilla} vertical={false} />
            <XAxis dataKey="corto" {...EJE} interval={0} />
            <YAxis {...EJE} width={44} tickFormatter={montoCorto} />
            <Tooltip
              cursor={RESALTE}
              content={({ active, payload }) => {
                const f = payload?.[0]?.payload as (typeof filas)[number] | undefined;
                if (!active || !f) return null;
                return (
                  <Globo
                    titulo={f.nombre}
                    filas={[
                      { valor: formatMoney(f.promedio), label: "en promedio" },
                      { valor: String(f.ventas), label: `${boletas(f.ventas)} en total` },
                    ]}
                  />
                );
              }}
            />
            <Bar dataKey="promedio" fill={COLOR.principal} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}

export function HorasCard({ data }: { data: GraficosDashboard["horas"] }) {
  const pico = data.reduce((a, b) => (b.ventas > a.ventas ? b : a), data[0]);

  return (
    <ChartCard
      titulo="¿A qué hora vendes más?"
      conclusion={pico ? `Se registran más boletas entre ${hora(pico.hora)} y ${hora((pico.hora + 1) % 24)}${aviso(data)}` : null}
      vacio={data.length === 0}
      tabla={{ columnas: ["Hora", "Boletas"], filas: data.map((h) => [hora(h.hora), h.ventas]) }}
    >
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={MARGEN} accessibilityLayer>
            <CartesianGrid stroke={COLOR.rejilla} vertical={false} />
            <XAxis dataKey="hora" {...EJE} tickFormatter={(h: number) => enUnaLinea(hora(h))} minTickGap={12} />
            <YAxis {...EJE} width={32} allowDecimals={false} />
            <Tooltip
              cursor={RESALTE}
              content={({ active, payload }) => {
                const h = payload?.[0]?.payload as (typeof data)[number] | undefined;
                if (!active || !h) return null;
                return (
                  <Globo
                    titulo={`De ${hora(h.hora)} a ${hora((h.hora + 1) % 24)}`}
                    filas={[{ valor: String(h.ventas), label: boletas(h.ventas) }]}
                  />
                );
              }}
            />
            <Bar dataKey="ventas" fill={COLOR.principal} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}

export function CategoriasCard({ data }: { data: GraficosDashboard["categorias"] }) {
  const total = data.reduce((a, c) => a + num(c.monto), 0);
  const filas = data.map((c) => ({
    ...c, monto: num(c.monto), pct: total > 0 ? Math.round((num(c.monto) / total) * 100) : 0,
  }));

  return (
    <ChartCard
      titulo="Ventas por categoría"
      conclusion={filas[0] ? `${filas[0].nombre} representa el ${filas[0].pct} % de lo vendido.` : null}
      vacio={total === 0}
      tabla={{
        columnas: ["Categoría", "Vendido", "Unidades", "%"],
        filas: filas.map((f) => [f.nombre, formatMoney(f.monto), f.unidades, `${f.pct} %`]),
      }}
    >
      <div style={{ height: Math.max(120, filas.length * 36) }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={filas} layout="vertical" margin={{ top: 0, right: 76, left: 0, bottom: 0 }} accessibilityLayer>
            <XAxis type="number" hide />
            <YAxis
              type="category"
              dataKey="nombre"
              {...EJE}
              width={116}
              tickFormatter={(n: string) => enUnaLinea(n.length > 17 ? `${n.slice(0, 16)}…` : n)}
            />
            <Tooltip
              cursor={RESALTE}
              content={({ active, payload }) => {
                const f = payload?.[0]?.payload as (typeof filas)[number] | undefined;
                if (!active || !f) return null;
                return (
                  <Globo
                    titulo={f.nombre}
                    filas={[
                      { valor: formatMoney(f.monto), label: `${f.pct} % de lo vendido` },
                      { valor: String(f.unidades), label: f.unidades === 1 ? "unidad" : "unidades" },
                    ]}
                  />
                );
              }}
            />
            <Bar dataKey="monto" fill={COLOR.principal} radius={[0, 4, 4, 0]} maxBarSize={20} isAnimationActive={false}>
              <LabelList
                dataKey="monto"
                position="right"
                formatter={(v: number) => enUnaLinea(formatMoney(v))}
                style={{ fontSize: 11, fill: "#475569", fontWeight: 600 }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
