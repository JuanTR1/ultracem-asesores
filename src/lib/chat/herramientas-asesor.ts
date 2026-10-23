import "server-only";

/**
 * Herramientas del chat para el ASESOR (D-50). El asesor sale SIEMPRE de la sesión: ninguna
 * herramienta recibe un código de asesor. Las lecturas usan los mismos cargadores y cálculos de las
 * pantallas (con RLS). Las de acción no ejecutan nada: validan y dejan una tarjeta para confirmar.
 */
import { evaluarCanje, NOMBRE_ESTADO_CANJE, NOMBRE_TIPO, textoLimite, usadosAsesor, type MotivoBloqueo, type PremioCatalogo } from "@/lib/calculos/catalogo";
import { ETIQUETA_RESULTADO, BONO_POR_MISION, puntosMision } from "@/lib/calculos/gamificacion";
import { cargarDatosAsesor, type DatosAsesor } from "@/lib/datos/cargar";
import { cargarCatalogoAsesor } from "@/lib/datos/catalogo";
import { gamificacion } from "@/lib/datos/vista-asesor";
import { formatoNumero, formatoPorcentaje, formatoToneladas } from "@/lib/formato";
import type { TipoAccion } from "@/lib/tarea/reglas";
import { buscar } from "./buscar";
import { NOMBRE_ESTADO_ASESOR, nombreMesCorto } from "./consultas";
import type { Declaracion } from "./gemini";
import type { Propuesta } from "./tipos";

export const NOMBRE_MISION: Record<TipoAccion, string> = {
  recuperar: "Recuperar cliente",
  nuevo: "Cliente nuevo",
  municipio_sin_compra: "Municipio sin compra",
  subir_pedido: "Subir pedido",
};
const NOMBRE_ESTADO_CLIENTE: Record<string, string> = { activo: "activo", nuevo: "nuevo", recuperado: "recuperado", por_recuperar: "por recuperar", potencial: "potencial" };

export const DECLARACIONES_ASESOR: Declaracion[] = [
  { name: "mi_avance", description: "Avance del asesor en su meta de toneladas del período: ventas, meta, % de avance, cuánto falta, estado y clientes por estado." },
  { name: "mis_puntos_y_nivel", description: "Puntos acumulados, saldo para canjear, nivel actual, cuánto falta para el siguiente nivel, racha de días y misiones de hoy." },
  { name: "mi_tarea_de_hoy", description: "Misiones (sugerencias de visita) de la tarea de hoy, con su item_id, cliente, tipo de misión, razón, estado y puntos." },
  {
    name: "mis_clientes",
    description: "Clientes del asesor, filtrados por estado o color. Devuelve conteos y una lista.",
    parameters: {
      type: "OBJECT",
      properties: {
        estado: { type: "STRING", enum: ["activo", "nuevo", "recuperado", "por_recuperar", "potencial"] },
        color: { type: "STRING", enum: ["verde", "amarillo", "rojo"], description: "verde: compró igual o más que su promedio; amarillo: 80–99 %; rojo: menos del 80 % o sin compra el último mes." },
        limite: { type: "INTEGER" },
      },
    },
  },
  {
    name: "detalle_cliente",
    description: "Historial de compras por mes y estado de UN cliente del asesor, para dar consejos de venta.",
    parameters: { type: "OBJECT", properties: { cliente: { type: "STRING", description: "Nombre o código del cliente." } }, required: ["cliente"] },
  },
  {
    name: "premios",
    description: "Catálogo de premios con su costo en puntos y si el asesor puede canjearlo ya (o por qué no).",
    parameters: { type: "OBJECT", properties: { solo_disponibles: { type: "BOOLEAN" } } },
  },
  { name: "mis_canjes", description: "Canjes que ha hecho el asesor y su estado (confirmado, entregado)." },
  {
    name: "proponer_completar_mision",
    description: "Prepara la tarjeta para marcar como completada una misión de la tarea de HOY. No la marca: el asesor debe confirmar en la tarjeta.",
    parameters: { type: "OBJECT", properties: { item_id: { type: "STRING" }, cliente: { type: "STRING", description: "Nombre del cliente de la misión, si no se tiene el item_id." } } },
  },
  {
    name: "proponer_canje",
    description: "Prepara la tarjeta para canjear un premio. No canjea: el asesor debe confirmar en la tarjeta.",
    parameters: { type: "OBJECT", properties: { premio: { type: "STRING", description: "premio_id o nombre del premio." } }, required: ["premio"] },
  },
];

const MOTIVO: Record<MotivoBloqueo, string> = {
  pausado: "está pausado por ahora",
  nivel: "se desbloquea en un nivel más alto",
  limite: "ya alcanzaste el límite de este premio en el período",
  agotado: "se agotó este mes para el equipo",
  saldo: "aún no te alcanzan los puntos",
};

const falla = (mensaje: string) => new Error(`usuario:${mensaje}`);

export function crearHerramientasAsesor(codigo: string, puedeActuar: boolean, propuestas: Propuesta[]) {
  let datos: Promise<DatosAsesor> | null = null;
  const cargar = () =>
    (datos ??= cargarDatosAsesor(codigo).then((c) => {
      if (c.estado !== "ok") throw falla("No pude leer tus datos en este momento.");
      return c.datos;
    }));
  let catalogo: Promise<{ premios: PremioCatalogo[]; usoEquipo: Map<string, number> }> | null = null;
  const cargarCatalogo = () =>
    (catalogo ??= cargarCatalogoAsesor().then((c) => {
      if (c.estado !== "ok") throw falla(c.estado === "sin-migracion" ? "El catálogo de premios aún no está activo." : "No pude leer el catálogo de premios.");
      return c.datos;
    }));

  async function premiosEvaluados() {
    const [d, cat] = await Promise.all([cargar(), cargarCatalogo()]);
    const g = gamificacion(d, d.tareaHoy);
    const ahora = new Date();
    const nivelOrden = g.nivel?.actual.orden ?? 1;
    const lista = cat.premios.map((p) => ({ p, e: evaluarCanje({ premio: p, nivelOrden, saldo: g.saldo, usadosAsesor: usadosAsesor(p, d.canjes, ahora), usadosEquipo: cat.usoEquipo.get(p.id) ?? 0 }) }));
    return { d, g, lista };
  }

  function nombreCliente(d: DatosAsesor, id: string) {
    return d.clientes.find((c) => c.id === id)?.nombre ?? "Cliente";
  }

  const ejecutores: Record<string, (args: Record<string, unknown>) => Promise<unknown>> = {
    async mi_avance() {
      const d = await cargar();
      const a = d.asesor;
      return {
        periodo: `${nombreMesCorto(d.meses[0])}–${nombreMesCorto(d.meses[d.meses.length - 1])}`,
        ventas: formatoToneladas(a.ventasT),
        meta: formatoToneladas(a.metaT),
        avance: formatoPorcentaje(a.cumplimiento, 1),
        faltan: formatoToneladas(a.brechaT),
        estado: NOMBRE_ESTADO_ASESOR[a.estado],
        participacion_objetivo: formatoPorcentaje(a.participacion_objetivo, 2),
        clientes: { activos: a.activos, objetivo: a.clientes_objetivo, nuevos: a.nuevos, recuperados: a.recuperados, por_recuperar: a.porRecuperar, potenciales: a.potenciales },
        pedido_promedio_por_cliente: formatoToneladas(a.pedidoPromedio),
      };
    },
    async mis_puntos_y_nivel() {
      const d = await cargar();
      const g = gamificacion(d, d.tareaHoy);
      return {
        puntos_acumulados: formatoNumero(g.puntos),
        saldo_para_canjear: formatoNumero(g.saldo),
        nivel: g.nivel?.actual.nombre ?? "Sin dato",
        siguiente_nivel: g.nivel?.siguiente?.nombre ?? "Ya estás en el nivel más alto",
        faltan_para_siguiente: g.nivel?.faltan === null || g.nivel?.faltan === undefined ? null : formatoNumero(g.nivel.faltan),
        premio_simbolico_del_siguiente: g.nivel?.siguiente?.premio_simbolico ?? null,
        racha_dias: g.racha,
        puntos_hoy: formatoNumero(g.puntosHoy),
        misiones_hoy: { hechas: g.hechas, total: g.total },
        niveles: d.niveles.map((n) => ({ nivel: n.nombre, desde_puntos: formatoNumero(n.puntos_min) })),
      };
    },
    async mi_tarea_de_hoy() {
      const d = await cargar();
      if (!d.tareaHoy) return { tarea: null, nota: "Aún no hay tarea de hoy. Se prepara al abrir la pestaña Tarea." };
      return {
        origen: d.tareaHoy.origen === "ia" ? "sugerida con IA" : "sugerencia automática",
        misiones: d.tareaHoy.items.map((i) => ({
          item_id: i.id,
          cliente: nombreCliente(d, i.cliente_id),
          mision: NOMBRE_MISION[i.tipo_accion],
          razon: i.razon,
          estado: i.estado === "hecha" ? "completada" : "pendiente",
          puntos: `+${puntosMision(i.tipo_accion)} pts`,
        })),
      };
    },
    async mis_clientes(args) {
      const d = await cargar();
      let lista = d.clientes;
      if (typeof args.estado === "string") lista = lista.filter((c) => c.estado === args.estado);
      if (typeof args.color === "string") lista = lista.filter((c) => c.color === args.color);
      const tope = Math.min(Math.max(1, Math.round(Number(args.limite) || 10)), 20);
      const ordenados = [...lista].sort((a, b) => b.base3MesesT - a.base3MesesT);
      const contar = (f: (c: (typeof d.clientes)[number]) => boolean) => d.clientes.filter(f).length;
      return {
        conteos: {
          verde: contar((c) => c.color === "verde"),
          amarillo: contar((c) => c.color === "amarillo"),
          rojo: contar((c) => c.color === "rojo"),
          por_recuperar: contar((c) => c.estado === "por_recuperar"),
          potenciales: contar((c) => c.estado === "potencial"),
        },
        total_filtrados: lista.length,
        clientes: ordenados.slice(0, tope).map((c) => ({
          cliente: c.nombre,
          codigo: c.codigo ?? null,
          municipio: d.municipios.find((m) => m.id === c.municipio_id)?.nombre ?? "?",
          estado: NOMBRE_ESTADO_CLIENTE[c.estado],
          color: c.color ?? "sin color",
          ultimo_mes: formatoToneladas(c.ultimoMesT),
          promedio_3_meses_anteriores: formatoToneladas(c.base3MesesT),
        })),
      };
    },
    async detalle_cliente(args) {
      const d = await cargar();
      const encontrados = buscar(d.clientes, args.cliente, { codigo: (c) => c.codigo, nombre: (c) => c.nombre });
      if (!encontrados.length) return { error: `No encontré «${String(args.cliente)}» entre tus clientes.` };
      if (encontrados.length > 1) return { error: "Hay varios clientes con ese nombre.", opciones: encontrados.slice(0, 6).map((c) => c.nombre) };
      const c = encontrados[0];
      return {
        cliente: c.nombre,
        codigo: c.codigo ?? null,
        municipio: d.municipios.find((m) => m.id === c.municipio_id)?.nombre ?? "?",
        tipo: c.tipo,
        estado: NOMBRE_ESTADO_CLIENTE[c.estado],
        color: c.color ?? "sin color",
        compras_por_mes: d.meses.map((m, i) => ({ mes: nombreMesCorto(m), toneladas: formatoToneladas(c.historial[i] ?? 0) })),
        total_periodo: formatoToneladas(c.totalPeriodoT),
        tamano_estimado: c.tamano_estimado_t === null ? "sin dato" : formatoToneladas(Number(c.tamano_estimado_t)),
        en_tarea_de_hoy: Boolean(d.tareaHoy?.items.some((i) => i.cliente_id === c.id)),
      };
    },
    async premios(args) {
      const { g, lista } = await premiosEvaluados();
      const visibles = args.solo_disponibles ? lista.filter((x) => x.e.disponible) : lista;
      return {
        saldo_para_canjear: formatoNumero(g.saldo),
        disponibles_ahora: lista.filter((x) => x.e.disponible).length,
        premios: visibles.slice(0, 30).map(({ p, e }) => ({
          premio_id: p.id,
          nombre: p.nombre,
          tipo: NOMBRE_TIPO[p.tipo],
          puntos: formatoNumero(p.puntos),
          limite: textoLimite(p.limite_cantidad, p.limite_periodo),
          disponible: e.disponible,
          por_que_no: e.motivo ? MOTIVO[e.motivo] : null,
          faltan_puntos: e.motivo === "saldo" ? formatoNumero(e.faltanPuntos) : null,
        })),
      };
    },
    async mis_canjes() {
      const d = await cargar();
      return {
        canjes: d.canjes.slice(0, 15).map((c) => ({
          premio: c.premio_nombre,
          puntos: formatoNumero(c.puntos),
          estado: NOMBRE_ESTADO_CANJE[c.estado],
          fecha: c.creado_en.slice(0, 10),
        })),
      };
    },
    async proponer_completar_mision(args) {
      if (!puedeActuar) return { error: "Solo el asesor puede completar sus misiones." };
      const d = await cargar();
      const items = d.tareaHoy?.items ?? [];
      if (!items.length) return { error: "No hay tarea de hoy todavía." };
      let item = typeof args.item_id === "string" ? items.find((i) => i.id === args.item_id) : undefined;
      if (!item && args.cliente) {
        const porCliente = buscar(items, args.cliente, { nombre: (i) => nombreCliente(d, i.cliente_id) });
        if (porCliente.length > 1) return { error: "Hay varias misiones con ese cliente; dime cuál.", opciones: porCliente.map((i) => nombreCliente(d, i.cliente_id)) };
        item = porCliente[0];
      }
      if (!item) return { error: "Ese cliente no está en tu tarea de hoy. Solo se completan misiones de la tarea de hoy." };
      if (item.estado === "hecha") return { error: "Esa misión ya estaba completada. Tus puntos están a salvo." };
      const pts = puntosMision(item.tipo_accion);
      const cliente = nombreCliente(d, item.cliente_id);
      if (!propuestas.some((p) => p.tipo === "completar_mision" && p.campos.item === item!.id))
        propuestas.push({
          tipo: "completar_mision",
          titulo: `Misión completada · +${pts} pts`,
          detalle: `${cliente} · ${NOMBRE_MISION[item.tipo_accion]} (${ETIQUETA_RESULTADO[BONO_POR_MISION[item.tipo_accion]]})`,
          campos: { item: item.id },
          avance: { hechas: items.filter((i) => i.estado === "hecha").length, total: items.length },
        });
      return { tarjeta: "mostrada", nota: "El asesor verá una tarjeta para confirmar; aún NO está marcada.", cliente, puntos: `+${pts} pts` };
    },
    async proponer_canje(args) {
      if (!puedeActuar) return { error: "Solo el asesor puede canjear sus puntos." };
      const { g, lista } = await premiosEvaluados();
      const porId = lista.find((x) => x.p.id === args.premio);
      const encontrados = porId ? [porId] : buscar(lista, args.premio, { nombre: (x) => x.p.nombre });
      if (!encontrados.length) return { error: `No encontré el premio «${String(args.premio)}» en el catálogo.` };
      if (encontrados.length > 1) return { error: "Hay varios premios con ese nombre; dime cuál.", opciones: encontrados.slice(0, 6).map((x) => x.p.nombre) };
      const { p, e } = encontrados[0];
      if (!e.disponible) return { error: `No se puede canjear «${p.nombre}»: ${e.motivo ? MOTIVO[e.motivo] : "no está disponible"}.`, faltan_puntos: e.motivo === "saldo" ? formatoNumero(e.faltanPuntos) : null };
      if (!propuestas.some((x) => x.tipo === "canjear" && x.campos.premio === p.id))
        propuestas.push({
          tipo: "canjear",
          titulo: `Canjear ${p.nombre}`,
          detalle: `${formatoNumero(p.puntos)} pts · te quedarían ${formatoNumero(g.saldo - p.puntos)} pts para canjear`,
          campos: { premio: p.id },
        });
      return { tarjeta: "mostrada", nota: "El asesor verá una tarjeta para confirmar; aún NO está canjeado.", premio: p.nombre, puntos: formatoNumero(p.puntos), saldo_despues: formatoNumero(g.saldo - p.puntos) };
    },
  };

  return {
    declaraciones: DECLARACIONES_ASESOR,
    async ejecutar(nombre: string, args: Record<string, unknown>) {
      const f = ejecutores[nombre];
      if (!f) return { error: `La herramienta «${nombre}» no existe.` };
      return f(args);
    },
  };
}
