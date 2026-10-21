import pkg from "../../package.json";

/** Configuración del producto en un solo lugar (D-16). */
export const PRODUCTO = {
  nombre: "Ultracem | Asesores",
  marca: "Ultracem",
  submarca: "Asesores",
  lema: "Tu meta clara, tus clientes de hoy y tu avance a la vista.",
  /** Versión leída de package.json (no escrita a mano). */
  version: pkg.version,
} as const;
