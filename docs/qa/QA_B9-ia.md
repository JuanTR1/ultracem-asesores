# QA B9 · IA de la tarea del día (modelos de respaldo, validación por ítem, registro) — D-24

- **Rama:** `bloque/b9-ia` (commit `08c776f`, PR abierto hacia `main`). Diferencia con `origin/main`: `ia.ts`, `tarea.test.ts`, `DECISIONES.md`, `README.md`, `.env.example`.
- **Fecha:** 2026-10-21 · **Entorno:** localhost:3000 (`next dev`) contra la BD real de Supabase, `GEMINI_API_KEY` de `.env.local` (no se mostró ni se escribió en ningún archivo).
- **Llamadas reales a Gemini:** 2 (un 404 del modelo inválido forzado + un 200 de `gemini-3.5-flash-lite`), más 1 petición con llave inválida (400, sin cuota).

## Veredicto: **APROBADO** (con 2 defectos menores)

## Criterios

| # | Criterio | Resultado | Evidencia |
|---|---|---|---|
| 1 | `npm test` | ✅ | `vitest run` → 12 archivos, 216 pruebas OK. Con las 9 pruebas QA nuevas: 13 archivos, **225 OK**. |
| 2 | `tsc --noEmit` | ✅ | salida vacía, código 0. |
| 3 | `eslint` | ✅ | sin avisos (también sobre `src/lib/qa-ia-b9.test.ts`). |
| 4 | `npm run build` | ✅ | «Compiled successfully»; rutas `/api/cron/tareas` y `/asesor/[codigo]/tarea` dinámicas. |
| 5 | Tarea nueva con origen `ia` y modelo guardado (y respaldo ante 404) | ✅ | Servidor con `GEMINI_MODEL=modelo-inexistente-qa`. Abrir `/asesor/A03/tarea` (A03 no tenía tarea hoy). Log: `[tarea-ia] respuesta HTTP no exitosa modelo=modelo-inexistente-qa status=404`. BD: `tareas_dia` A03 → `origen=ia`, `modelo=gemini-3.5-flash-lite`, 5 ítems (recuperar ×2, nuevo, municipio_sin_compra, subir_pedido). Primera carga 6,8 s (con «Cargando… preparamos tu tarea»). |
| 6 | La vista dice «Sugerida con IA» (no «Sugerencia automática») cuando es IA | ✅ | A03, 375 px y escritorio: insignia `Sugerida con IA`, `title="Modelo gemini-3.5-flash-lite"`. Sin scroll horizontal a 375 px. |
| 7 | La vista dice «Sugerencia automática» cuando cae a reglas | ✅ | A13 (reglas, ya existente) e A04 (forzada, ver #10): insignia `Sugerencia automática`, `title="Motor de reglas"`. |
| 8 | Razones con datos reales del cliente | ✅ | Comparado con `ventas`/`clientes` (script con la llave de servicio, solo lectura): Don Pacho «unas 101 t» = promedio con compra (111,566+114,653+108,334+67,929)/4 = 100,62; El Triunfo «99 t» = 99,43; Construcentro «66 t» = `tamano_estimado_t` 66; El Puerto «173 t» = 173; El Constructor «último mes 69 t» = jul-2026 68,871. Ninguna cifra inventada. |
| 9 | Sin regaño ni rankings; cliente sin tamaño lo dice | ✅ / ⚠️ | Textos de A03 cordiales, sin comparaciones. Los clientes con `tamano_estimado_t=null` dicen «no tenemos dato de su tamaño» (ver defecto 2: lo dice también de atendidos, donde sobra). Mensajes de ánimo/recordatorio de la IA se ven en `/asesor/A03` («CEMI DICE» y «RECORDATORIO»). |
| 10 | Logs `[tarea-ia]` ante un fallo, sin llave ni nombres | ✅ | Servidor con `GEMINI_MODEL` y `GEMINI_API_KEY` inválidos (solo en ese proceso) → `/asesor/A04/tarea`: `[tarea-ia] respuesta HTTP no exitosa modelo=modelo-inexistente-qa status=400` y `[tarea-ia] ningún modelo dio una tarea válida: se usan las reglas`. BD: A04 `origen=reglas`, `modelo=null`. `grep` de la llave real y de la falsa en ambos logs → 0; nombres de clientes y municipios → 0. Prueba automática nueva lo confirma para 404/ítem descartado/429. |
| 11 | La llave no llega al navegador | ✅ | `grep -F <llave>` en `.next/static` → 0 archivos (también 0 en `.next/server`); «GEMINI» en `.next/static` → 0. En el navegador: 19 scripts descargados, 0 con `AIza`, `GEMINI`, `generativelanguage` o `x-goog`; red sin peticiones a `google*`. |
| 12 | Llaves en repo e historial | ✅ | `git grep -F <llave>` → 0; `git log --all -p` → 0 apariciones; patrones `AIza…`, `sk-…` → 0. `.env*` en `.gitignore` (salvo `.env.example`). |
| 13 | Cron `/api/cron/tareas` sin secreto → 401 | ✅ | Local: sin cabecera, `Bearer x` y `Bearer ` vacío → `401 {"ok":false,"error":"no autorizado"}`. Producción (`https://ultracem-asesores.vercel.app`), solo GET sin secreto → 401. No se disparó con secreto. |
| 14 | Consola del navegador | ✅ | Solo errores del WebSocket de HMR de `next dev` (ruido del entorno), ninguno de la app. |

## Pruebas automáticas añadidas

`src/lib/qa-ia-b9.test.ts` (9 pruebas, todas pasan): miles con punto («1.250 t» real sí, «1.251 t» no); «13 meses» no se cuela por la excepción de «3 meses»; potencial sin tamaño (decirlo vale, cifra en t no); compañeros/ranking → ítem descartado; mensaje con «18 asesores» → plantilla sin tocar los ítems; 400 corta la cadena; 500 → siguiente, respuesta sin ítems válidos → siguiente y se guarda el modelo que respondió; límite total respetado con modelos colgados; logs con prefijo `[tarea-ia]` sin llave ni nombres.

## Defectos

1. **Menor — El cron diario va a superar `maxDuration = 60` ahora que la IA funciona.**
   - Pasos: revisar `src/app/api/cron/tareas/route.ts`: recorre los 18 asesores en serie y por cada uno llama a Gemini (medido: ~5–7 s por tarea con IA, hasta 15 s si hay respaldo).
   - Esperado: el cron pregenera las 18 tareas dentro del límite. Obtenido (por análisis, no se disparó en producción): 18 × 5–7 s ≈ 90–130 s > 60 s → Vercel corta la función a mitad; además 18 llamadas en 1–2 min superan la cuota de 5/min por modelo (429 → modelos de respaldo → reglas). Antes del arreglo no pasaba porque la IA fallaba al instante.
   - Impacto: los asesores que el cron no alcance generan su tarea al abrir la vista (D-05), con la espera de ~5–7 s; riesgo pequeño de cortar entre el `upsert` de `tareas_dia` y el `insert` de `tarea_items`, lo que dejaría una tarea sin ítems ese día.
   - Sugerencia: subir `maxDuration` (p. ej. 300) o procesar por lotes con pausa según la cuota, y/o cortar el bucle cuando queden < 15 s.
   - Archivo: `src/app/api/cron/tareas/route.ts` (y `src/lib/tarea/servicio.ts`).

2. **Menor — La IA dice «no tenemos dato de su tamaño» de clientes atendidos.**
   - Pasos: abrir `/asesor/A03/tarea`. Ítems 1, 2 y 5 (atendidos con historial) terminan en «…y no tenemos dato de su tamaño».
   - Esperado: mencionar la falta de tamaño solo cuando importa (potenciales). Obtenido: es cierto pero sobra y alarga la razón.
   - Causa probable: `contextoParaIA` envía `tamano_estimado_t: "sin dato"` a todos y el prompt pide decirlo. Archivo: `src/lib/tarea/ia.ts` (`contextoParaIA` / `construirPrompt`).

## Cambios en la BD (Supabase, producción compartida)

- `tareas_dia` + 5 `tarea_items` creados para **A03** (2026-10-21, `origen=ia`, `modelo=gemini-3.5-flash-lite`, id `6ed2c3ea-…`).
- `tareas_dia` + 5 `tarea_items` creados para **A04** (2026-10-21, `origen=reglas`, forzada con llave inválida).
- Nada más modificado (A02 sin tocar; A12, A13 y A14 solo leídas). No se hizo commit, push, merge ni despliegue.
