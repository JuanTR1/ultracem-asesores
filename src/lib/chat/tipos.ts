/**
 * Tipos del chat con Cemi (B21, D-50), compartidos entre el servidor y el navegador.
 * El historial vive solo en el navegador; al servidor llegan los últimos mensajes en texto.
 */

export type Rol = "usuario" | "cemi";
export type MensajeHistorial = { rol: Rol; texto: string };

/** Gráfico que arma el SERVIDOR con datos de la base; la IA nunca escribe sus cifras. */
export type Grafico = {
  tipo: "barras" | "linea";
  titulo: string;
  unidad: string;
  puntos: { etiqueta: string; valor: number }[];
};

/**
 * Acción propuesta por la IA y ya validada por el servidor. La tarjeta la muestra y, al confirmar,
 * llama a la MISMA acción de servidor de las pantallas con estos campos.
 */
export type Propuesta =
  | {
      tipo: "completar_mision";
      titulo: string;
      detalle: string;
      campos: { item: string };
      /** Misiones hechas y total de hoy ANTES de confirmar, para la barra del mixer de la celebración (D-39 #2). No se envía al servidor. */
      avance: { hechas: number; total: number };
    }
  | { tipo: "canjear"; titulo: string; detalle: string; campos: { premio: string } }
  | { tipo: "entregar_canje"; titulo: string; detalle: string; campos: { id: string; accion: "entregar" } }
  | { tipo: "editar_meta"; titulo: string; detalle: string; campos: { codigo: string; participacion: string; clientes: string } }
  | { tipo: "asignar_premio"; titulo: string; detalle: string; campos: { semana: string; departamento: string; puesto: string } };

export type TipoAtajo =
  | "como_voy"
  | "mi_nivel"
  | "mi_tarea"
  | "que_canjear"
  | "resumen_equipo"
  | "mas_atrasados"
  | "ventas_mes"
  | "canjes_entregar";

export type Atajo = { id: TipoAtajo; texto: string };

/** Por qué Cemi está en modo atajos (sin IA). */
export type MotivoSinIA = "sin_llave" | "error_ia" | "limite" | "sin_configurar";

export type RespuestaChat = {
  texto: string;
  propuestas: Propuesta[];
  graficos: Grafico[];
  /** Presente solo en modo atajos (sin IA). */
  sinIA?: { motivo: MotivoSinIA; atajos: Atajo[] };
  error?: boolean;
};

export const LIMITE_DIARIO = 50;
export const MAX_HISTORIAL = 12;
export const MAX_LARGO_MENSAJE = 600;
