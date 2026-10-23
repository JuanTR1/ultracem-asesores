import "server-only";

/**
 * Herramientas del chat para el SUPERVISOR (D-50). Lecturas con los mismos cargadores de las
 * pantallas (panel, catálogo, ranking). Las consultas de ventas devuelven la serie del gráfico y el
 * servidor la adjunta al mensaje. Las de acción no ejecutan nada: validan y dejan una tarjeta.
 */
import { NOMBRE_ESTADO_CANJE } from "@/lib/calculos/catalogo";
import { premioDePuesto, semanaCerrada, semanasRecientes, validarAsignacion } from "@/lib/calculos/ranking";
import { cargarDatosSupervisor, type DatosSupervisor } from "@/lib/datos/cargar";
import { cargarCatalogoSupervisor } from "@/lib/datos/catalogo";
import { cargarRankingSemana } from "@/lib/datos/ranking";
import { formatoNumero, formatoPorcentaje, formatoToneladas } from "@/lib/formato";
import { validarMeta } from "@/lib/validacion/metas";
import { AGRUPACIONES, avanceAsesores, clientesEnRiesgo, filaAsesor, nombreMesCorto, resolverAsesor, resolverDepartamento, ventasAgrupadas } from "./consultas";
import type { Declaracion } from "./gemini";
import type { Grafico, Propuesta } from "./tipos";

const FILTROS = {
  departamento: { type: "STRING" as const, description: "Nombre o código del departamento (p. ej. Bolívar o BOL)." },
  asesor: { type: "STRING" as const, description: "Nombre o código del asesor (p. ej. A02)." },
};

export const DECLARACIONES_SUPERVISOR: Declaracion[] = [
  { name: "resumen_equipo", description: "Participación de mercado nacional frente a la meta, ventas, oportunidad, asesores por estado y misiones de hoy del equipo." },
  {
    name: "avance_asesores",
    description: "Avance de los asesores frente a su meta (ventas, meta, %, faltante, estado, puntos). Sirve para «quién va más atrasado», «cómo va A02», etc.",
    parameters: {
      type: "OBJECT",
      properties: { ...FILTROS, orden: { type: "STRING", enum: ["mas_atrasados", "mejor_avance", "mayor_brecha"] }, limite: { type: "INTEGER" } },
    },
  },
  {
    name: "ventas",
    description: "Toneladas vendidas por Ultracem agrupadas por mes, departamento, asesor, municipio o cliente, con filtros. Devuelve filas y un gráfico que la app muestra sola.",
    parameters: {
      type: "OBJECT",
      properties: {
        agrupar: { type: "STRING", enum: [...AGRUPACIONES] },
        ...FILTROS,
        mes: { type: "STRING", description: "Mes del período (p. ej. «jul» o «2026-07»). Sin mes, suma todo el período." },
        limite: { type: "INTEGER" },
      },
      required: ["agrupar"],
    },
  },
  {
    name: "clientes_en_riesgo",
    description: "Clientes por recuperar o en rojo, ordenados por lo que compraban, con su asesor y municipio.",
    parameters: { type: "OBJECT", properties: { ...FILTROS, limite: { type: "INTEGER" } } },
  },
  {
    name: "ranking_semana",
    description: "Ranking semanal por departamento (misiones hechas) y premios asignados. «actual» es provisional; «anterior» ya está cerrada.",
    parameters: { type: "OBJECT", properties: { semana: { type: "STRING", enum: ["actual", "anterior"] } } },
  },
  { name: "canjes_por_entregar", description: "Canjes de premios confirmados que faltan por entregar, con asesor, premio y canje_id." },
  {
    name: "proponer_entregar_canje",
    description: "Prepara la tarjeta para marcar un canje como entregado. No lo marca: el supervisor confirma en la tarjeta.",
    parameters: { type: "OBJECT", properties: { canje_id: { type: "STRING" } }, required: ["canje_id"] },
  },
  {
    name: "proponer_meta",
    description: "Prepara la tarjeta para cambiar la meta de un asesor: participación objetivo en % y/o clientes objetivo. Lo que no se diga queda igual. No guarda: el supervisor confirma.",
    parameters: {
      type: "OBJECT",
      properties: { asesor: FILTROS.asesor, participacion_pct: { type: "NUMBER", description: "Porcentaje, p. ej. 12 para 12 %." }, clientes: { type: "INTEGER" } },
      required: ["asesor"],
    },
  },
  {
    name: "proponer_asignar_premio",
    description: "Prepara la tarjeta para asignar el premio del ranking de la SEMANA ANTERIOR (cerrada) a un puesto 1–3 de un departamento. No asigna: el supervisor confirma.",
    parameters: { type: "OBJECT", properties: { departamento: FILTROS.departamento, puesto: { type: "INTEGER" } }, required: ["departamento", "puesto"] },
  },
];

const falla = (mensaje: string) => new Error(`usuario:${mensaje}`);
const esError = (x: unknown): x is { error: string } => Boolean(x && typeof x === "object" && "error" in x);

export function crearHerramientasSupervisor(propuestas: Propuesta[], graficos: Grafico[]) {
  let datos: Promise<DatosSupervisor> | null = null;
  const cargar = () =>
    (datos ??= cargarDatosSupervisor().then((c) => {
      if (c.estado !== "ok") throw falla("No pude leer los datos del equipo en este momento.");
      return c.datos;
    }));

  async function canjesPendientes() {
    const c = await cargarCatalogoSupervisor();
    if (c.estado === "sin-migracion") throw falla("El catálogo de premios aún no está activo.");
    if (c.estado !== "ok") throw falla("No pude leer los canjes.");
    return c.datos.canjes.filter((x) => x.estado === "aprobado" || x.estado === "en_revision");
  }

  async function ranking(cual: "actual" | "anterior") {
    const [actual, anterior] = semanasRecientes(new Date(), 1);
    const lunes = cual === "anterior" ? anterior : actual;
    const r = await cargarRankingSemana(lunes);
    if (r.estado !== "ok") throw falla("No pude calcular el ranking.");
    return { lunes, datos: r.datos };
  }

  const ejecutores: Record<string, (args: Record<string, unknown>) => Promise<unknown>> = {
    async resumen_equipo() {
      const d = await cargar();
      const n = d.resumen.nacional;
      const por = (e: string) => d.resumen.asesores.filter((a) => a.estado === e).length;
      return {
        periodo: `${nombreMesCorto(d.meses[0])}–${nombreMesCorto(d.meses[d.meses.length - 1])}`,
        participacion_actual: formatoPorcentaje(n.participacion, 2),
        participacion_meta: formatoPorcentaje(n.participacionObjetivo, 2),
        ventas: formatoToneladas(n.ventasT),
        mercado: formatoToneladas(n.mercadoT),
        oportunidad_para_la_meta: formatoToneladas(n.oportunidadT),
        aporte_por_asesor: formatoToneladas(n.aportePorAsesorT),
        asesores: { total: n.numeroAsesores, cumplen: por("cumple"), en_riesgo: por("en_riesgo"), criticos: por("critico") },
        misiones_hoy: { asesores_con_tarea: d.tareasHoy.asesoresConTarea, sugerencias: d.tareasHoy.sugerencias, hechas: d.tareasHoy.hechas, pendientes: d.tareasHoy.pendientes },
        departamentos: d.resumen.departamentos
          .filter((x) => x.zona_comercial)
          .map((x) => ({ departamento: x.nombre, participacion: formatoPorcentaje(x.participacion, 1), objetivo: formatoPorcentaje(x.participacion_objetivo, 1), oportunidad: formatoToneladas(x.oportunidadT) })),
      };
    },
    async avance_asesores(args) {
      const d = await cargar();
      return avanceAsesores(d.resumen, args, Number(args.limite) || 18, d.puntosPorAsesor);
    },
    async ventas(args) {
      const d = await cargar();
      const r = ventasAgrupadas(d.resumen, d.meses, args.agrupar, args, Number(args.limite) || 10);
      if (esError(r)) return r;
      const { grafico, ...resto } = r;
      if (grafico && !graficos.some((g) => g.titulo === grafico.titulo)) graficos.push(grafico);
      return { ...resto, grafico: grafico ? "La app ya muestra el gráfico; no repitas todas las cifras." : null };
    },
    async clientes_en_riesgo(args) {
      const d = await cargar();
      return clientesEnRiesgo(d.resumen, args, Number(args.limite) || 10);
    },
    async ranking_semana(args) {
      const cual = args.semana === "anterior" ? "anterior" : "actual";
      const { lunes, datos } = await ranking(cual);
      return {
        semana: `${datos.rango.lunes} a ${datos.rango.sabado}`,
        estado: datos.cerrada ? "cerrada" : "provisional",
        departamentos: datos.ranking.map((dep) => ({
          departamento: dep.departamento.nombre,
          valido: dep.valido,
          top3: dep.valido ? dep.filas.filter((f) => f.puesto <= 3).map((f) => ({ puesto: f.puesto, asesor: f.nombre, misiones: f.tareas, puntos: formatoNumero(f.puntos) })) : [],
          premios_asignados: datos.premios.filter((p) => p.departamento_id === dep.departamento.id).map((p) => ({ puesto: p.puesto, premio: p.premio, estado: p.estado })),
        })),
        lunes,
      };
    },
    async canjes_por_entregar() {
      const lista = await canjesPendientes();
      return {
        total: lista.length,
        canjes: lista.slice(0, 20).map((c) => ({
          canje_id: c.id,
          premio: c.premio_nombre,
          asesor: c.asesor ? `${c.asesor.nombre} (${c.asesor.codigo})` : "?",
          puntos: formatoNumero(c.puntos),
          estado: NOMBRE_ESTADO_CANJE[c.estado],
          fecha: c.creado_en.slice(0, 10),
        })),
      };
    },
    async proponer_entregar_canje(args) {
      const lista = await canjesPendientes();
      const c = lista.find((x) => x.id === args.canje_id);
      if (!c) return { error: "Ese canje no está pendiente de entrega (o no existe). Consulta canjes_por_entregar." };
      if (!propuestas.some((p) => p.tipo === "entregar_canje" && p.campos.id === c.id))
        propuestas.push({
          tipo: "entregar_canje",
          titulo: `Marcar entregado: ${c.premio_nombre}`,
          detalle: `${c.asesor?.nombre ?? "Asesor"} · ${formatoNumero(c.puntos)} pts · pedido el ${c.creado_en.slice(0, 10)}`,
          campos: { id: c.id, accion: "entregar" },
        });
      return { tarjeta: "mostrada", nota: "El supervisor verá una tarjeta para confirmar; aún NO está entregado." };
    },
    async proponer_meta(args) {
      const d = await cargar();
      const a = resolverAsesor(d.resumen, args.asesor);
      if (esError(a)) return a;
      const pctActual = Math.round(a.participacion_objetivo * 10000) / 100;
      const pct = args.participacion_pct === undefined || args.participacion_pct === null ? pctActual : Number(args.participacion_pct);
      const clientes = args.clientes === undefined || args.clientes === null ? a.clientes_objetivo : Number(args.clientes);
      const textoPct = String(pct).replace(".", ",");
      const v = validarMeta(textoPct, String(clientes));
      if (!v.ok) return { error: `La meta no es válida: ${Object.values(v.errores).join(" ")}` };
      if (v.valor.participacionObjetivo === Math.round(a.participacion_objetivo * 10000) / 10000 && v.valor.clientesObjetivo === a.clientes_objetivo)
        return { error: "No hay cambios: la meta ya es esa." };
      const antes = filaAsesor(a);
      const sentido = (nuevo: number, viejo: number) => (nuevo > viejo ? "sube" : nuevo < viejo ? "baja" : "igual");
      const cambioPct = sentido(v.valor.participacionObjetivo, a.participacion_objetivo);
      const cambioClientes = sentido(v.valor.clientesObjetivo, a.clientes_objetivo);
      propuestas.splice(0, propuestas.length, ...propuestas.filter((p) => !(p.tipo === "editar_meta" && p.campos.codigo === a.codigo)));
      propuestas.push({
        tipo: "editar_meta",
        titulo: `Nueva meta para ${a.nombre} (${a.codigo})`,
        detalle: `Participación: ${antes.participacion_objetivo} → ${formatoPorcentaje(v.valor.participacionObjetivo, 2)} (${cambioPct}) · Clientes: ${a.clientes_objetivo} → ${v.valor.clientesObjetivo} (${cambioClientes})`,
        campos: { codigo: a.codigo, participacion: textoPct, clientes: String(v.valor.clientesObjetivo) },
      });
      return {
        tarjeta: "mostrada",
        nota: "El supervisor verá una tarjeta para confirmar; aún NO está guardada. Si el pedido decía «subir» y la participación baja (o al revés), adviérteselo.",
        participacion: cambioPct,
        clientes: cambioClientes,
        participacion_antes: antes.participacion_objetivo,
        participacion_nueva: formatoPorcentaje(v.valor.participacionObjetivo, 2),
        clientes_antes: a.clientes_objetivo,
        clientes_nuevos: v.valor.clientesObjetivo,
      };
    },
    async proponer_asignar_premio(args) {
      const d = await cargar();
      const dep = resolverDepartamento(d.resumen, args.departamento);
      if (esError(dep)) return dep;
      const puesto = Math.round(Number(args.puesto));
      const { lunes, datos } = await ranking("anterior");
      const rd = datos.ranking.find((r) => r.departamento.id === dep.id);
      const fila = rd?.filas.find((f) => f.puesto === puesto);
      const error = validarAsignacion({ rol: "admin", lunes, ahora: new Date(), puesto, valido: Boolean(rd?.valido), tareas: fila?.tareas ?? 0 });
      if (error) return { error };
      if (!semanaCerrada(lunes, new Date())) return { error: "La semana anterior aún no está cerrada." };
      if (!datos.premiosDisponibles) return { error: "Para asignar premios falta aplicar la migración 0003_ranking.sql." };
      if (datos.premios.some((p) => p.departamento_id === dep.id && p.puesto === puesto)) return { error: "Ese premio ya estaba asignado." };
      const premio = premioDePuesto(puesto);
      if (!fila || !premio) return { error: "No hay asesor en ese puesto." };
      if (!propuestas.some((p) => p.tipo === "asignar_premio" && p.campos.departamento === dep.id && p.campos.puesto === String(puesto)))
        propuestas.push({
          tipo: "asignar_premio",
          titulo: `Premio del puesto ${puesto} · ${dep.nombre}`,
          detalle: `${fila.nombre} · ${premio.nombre} · semana ${datos.rango.lunes} a ${datos.rango.sabado}`,
          campos: { semana: lunes, departamento: dep.id, puesto: String(puesto) },
        });
      return { tarjeta: "mostrada", nota: "El supervisor verá una tarjeta para confirmar; aún NO está asignado.", asesor: fila.nombre, premio: premio.nombre };
    },
  };

  return {
    declaraciones: DECLARACIONES_SUPERVISOR,
    async ejecutar(nombre: string, args: Record<string, unknown>) {
      const f = ejecutores[nombre];
      if (!f) return { error: `La herramienta «${nombre}» no existe.` };
      return f(args);
    },
  };
}
