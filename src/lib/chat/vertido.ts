/**
 * «Texto que se vierte» (D-51): la respuesta de Cemi, ya validada, se muestra palabra por palabra y
 * las cifras (con su unidad) saltan como chips. Funciones puras, sin DOM.
 */

export type Trozo = { tipo: "palabra" | "cifra" | "salto"; texto: string };

/** Cifra es-CO (1.250 · 56,0 · 7,83) seguida opcionalmente de su unidad (t, %, pts, puntos, días). */
const CIFRA = /^(\d[\d.]*(?:,\d+)?)(\s?(?:%|t|pts|puntos|días|dias)(?![A-Za-zÀ-ÿ\d]))?/;
const SOLO_DIGITOS = /^\d+$/;

/**
 * Parte el texto en trozos. Las palabras conservan su espacio al final; los saltos de línea son
 * trozos propios. Una cifra del 0 al 10 sola (conteos del habla: «3 ideas») no se marca como chip.
 */
export function partir(texto: string): Trozo[] {
  const out: Trozo[] = [];
  for (const linea of texto.split("\n")) {
    let resto = linea;
    while (resto.length) {
      // «(56,0 %)»: el paréntesis o la comilla de apertura va aparte para que la cifra sea chip.
      if (/^[(«"]/.test(resto) && CIFRA.test(resto.slice(1))) {
        out.push({ tipo: "palabra", texto: resto[0] });
        resto = resto.slice(1);
        continue;
      }
      const m = CIFRA.exec(resto);
      if (m && !(SOLO_DIGITOS.test(m[1]) && Number(m[1]) <= 10 && !m[2])) {
        const t = m[0];
        const sig = resto[t.length] ?? "";
        const pegado = /[.,;:!?)]/.test(sig) ? sig : "";
        resto = resto.slice(t.length + pegado.length);
        const espacio = resto.startsWith(" ") ? " " : "";
        resto = resto.slice(espacio.length);
        // El espacio va dentro del trozo (el chip lo dibuja sin él) para no perder ningún carácter.
        if (pegado) {
          out.push({ tipo: "cifra", texto: t });
          out.push({ tipo: "palabra", texto: pegado + espacio });
        } else out.push({ tipo: "cifra", texto: t + espacio });
        continue;
      }
      const fin = resto.search(/\s/);
      const palabra = fin < 0 ? resto : resto.slice(0, fin + 1);
      resto = fin < 0 ? "" : resto.slice(fin + 1);
      out.push({ tipo: "palabra", texto: palabra });
    }
    out.push({ tipo: "salto", texto: "\n" });
  }
  out.pop(); // último salto sobrante
  return out;
}

export const MS_POR_TROZO = 70;
export const MS_MAXIMO = 3000;

/** Retardo de cada trozo: 70 ms por palabra, acelerando para que todo entre en 3 s. */
export function retardos(n: number): number[] {
  const paso = Math.min(MS_POR_TROZO, n ? MS_MAXIMO / n : MS_POR_TROZO);
  return Array.from({ length: n }, (_, i) => Math.round(i * paso));
}
