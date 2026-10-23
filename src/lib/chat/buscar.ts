/** Búsqueda por nombre o código para el chat: sin tildes, sin mayúsculas, palabras en cualquier orden. */

export const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Busca en una lista: primero el código exacto («A02», «BOL»), luego el nombre exacto, luego los
 * que contienen todas las palabras. Devuelve todos los empates del mejor nivel (si hay varios,
 * quien llama pide que el usuario precise).
 */
export function buscar<T>(lista: readonly T[], texto: unknown, claves: { codigo?: (x: T) => string | null | undefined; nombre: (x: T) => string }): T[] {
  if (typeof texto !== "string") return [];
  const q = normalizar(texto);
  if (!q) return [];
  if (claves.codigo) {
    const porCodigo = lista.filter((x) => normalizar(claves.codigo!(x) ?? "") === q);
    if (porCodigo.length) return porCodigo;
  }
  const exactos = lista.filter((x) => normalizar(claves.nombre(x)) === q);
  if (exactos.length) return exactos;
  const palabras = q.split(" ").filter((p) => p.length > 1);
  if (!palabras.length) return [];
  return lista.filter((x) => {
    const n = normalizar(claves.nombre(x));
    return palabras.every((p) => n.includes(p));
  });
}
