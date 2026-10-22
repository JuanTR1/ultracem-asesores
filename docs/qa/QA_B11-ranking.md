# QA B11 · Ranking semanal por departamento (D-25)

- **Rama / commit:** `bloque/b10-ranking` · `67f1a89`
- **Fecha:** 2026-10-21 (miércoles; semana en curso = lunes **19**-oct a sábado 24-oct). Ojo: el 20-oct es martes y el 06-oct también, así que la semana cerrada de prueba fue la del **lunes 2026-10-05**.
- **Entorno:** `npm run dev` en `http://localhost:3000` contra el Supabase real (migración 0003 ya aplicada). Edge headless por CDP a 375 y 1280 px. La sesión se abrió con un ayudante local (`signInWithPassword` desde Node con la contraseña de demo leída de `.env.local`, cookie inyectada solo en `localhost`). No se imprimió ningún valor de `.env.local` ni se escribió una contraseña en producción. **A02 Carlos Pérez no se tocó.**

## Veredicto: **APROBADO** (3 defectos menores, ninguno bloqueante ni mayor)

## Criterios

| # | Criterio | Resultado | Evidencia |
|---|---|---|---|
| 1 | `npm test` | ✅ | `vitest run` → 14 archivos, **247/247** pruebas (incluye `ranking.test.ts`: límites de semana, domingo, sábado 23:59, cambio de mes y año, desempates, < 3 asesores, lo que recibe el asesor, reglas de asignación). |
| 2 | `tsc` / `eslint` / `build` | ✅ | `npx tsc --noEmit` → exit 0; `npx eslint .` → sin salida; `npm run build` → exit 0, ruta `ƒ /supervisor/ranking`. |
| 3 | Cálculo del ranking contra consulta independiente (semana actual) | ✅ | Script propio (service role, solo lectura) que convierte `hecha_en` a día de Bogotá con `Intl` (método distinto al del código) y ordena por tareas → puntos → última tarea → nombre. Coincide fila a fila con la UI: Atlántico Natalia, Óscar, Paola, Ricardo, Zulma (0 t, 120 pts) y Sandra (0 t, 60 pts); Bolívar Andrea 10 t/350, Carlos 5 t/430, Diana 0/120, Felipe 0/120; Córdoba Miguel 10 t/670, Jorge 2 t/200, Laura 0/60. Capturas `b11-sup-1280.png`, `b11-sup-375.png`. |
| 4 | Cortes de semana (sábado 23:59 cuenta, domingo no) | ✅ | Datos temporales en la semana 05-oct: Laura con una tarea el **sábado 10-oct 23:59 Bogotá** (= dom 04:59Z) → contó (2 tareas); Miguel con una tarea el **domingo 11-oct** → no contó (2, no 3). La UI y la consulta independiente coinciden. |
| 5 | Desempates | ✅ | Miguel y Laura con 2 tareas: Miguel 2.º por puntos de la semana (110 vs 20). «Quién terminó antes» y el orden por nombre cubiertos por pruebas unitarias; en datos reales Atlántico (todos 0 t / 120 pts) cae al orden por nombre en español (Natalia < Óscar < Paola…). |
| 6 | Departamentos con < 3 asesores | ✅ | «Sin ranking esta semana (menos de 3 asesores)»: Cesar · 2, Magdalena · 2, Sucre · 1. Asesor de Cesar (A16) en Logros: «Llevas 0 tareas esta semana. Tu departamento no tiene ranking semanal…». Asignar con el id de Cesar → «Este departamento no tiene ranking (menos de 3 asesores).» |
| 7 | Semana en curso provisional | ✅ | Badge «Provisional · semana en curso», «Provisional» en el top 3 sin botones. |
| 8 | Asignar → Asignado → Marcar entregado (semana cerrada, UI) | ✅ | Semana 05-oct, Córdoba: «Asignar premio» a Jorge (1.º) → «Asignado» + «Marcar entregado» → «Entregado el 21/10/2026»; Miguel (2.º) → «Asignado». BD: 2 filas en `premios_semanales` con `asignado_por` = admin. Captura `b11-sup-cerrada-despues.png`. |
| 9 | Vista del ganador «¡Ganaste un premio!» | ✅ | Jorge (A05) Logros: «¡Ganaste un premio! 1.º puesto de la semana del 5 de oct: Tarjeta de regalo Dollarcity de $60.000. Entregado el 21/10/2026.» Miguel (A07): «2.º puesto… Bono de 50 % de descuento en gasolina. Asignado: tu supervisor te lo entregará.» Captura `b11-a05-ganaste-375.png`. |
| 10 | El asesor no ve datos de compañeros (HTML, RSC, red) | ✅ | Se descargaron **todos** los cuerpos de respuesta (documento, payloads RSC, JS; 27–28 respuestas por página) de Inicio y Logros de A01, A05, A07 y A16, y se buscaron los nombres y apellidos de los 17 compañeros, códigos (`A02`…), «430 pts», `asesor_id`, `asignado_por` y el uuid del admin → **0 coincidencias**. A01 ve solo «Ranking semanal · Bolívar: vas 1.º · 10 tareas esta semana». El asesor que abre `/supervisor/ranking` o `/asesor/A02/logros` es devuelto a `/asesor/A01`. Captura `b11-a01-logros-375.png`. |
| 11 | RLS de `premios_semanales` | ✅ | Sesión de Andrea (anon key + su JWT): `select` → 0 filas (ningún premio de otros; había 2 de Córdoba), `insert` → `42501 new row violates row-level security policy`, `update`/`delete` → 0 filas afectadas. Sin sesión: 0 filas. Con premios propios (Jorge/Miguel) la vista del asesor muestra solo los suyos. |
| 12 | Asignar solo admin / solo semana cerrada / no duplica | ✅ | Acción `asignarPremio` invocada directo con la sesión de Andrea → «Solo el supervisor puede asignar premios.»; sin sesión → 307 a `/login`; `marcarPremioEntregado` como asesor → «Solo el supervisor…». Formulario del admin manipulado en el DOM: semana en curso → «La semana aún no termina: el ranking es provisional.»; 2026-11-02 (futura) → igual; martes 2026-10-06 y «basura» → «Semana no válida.»; puesto 4, −1 y «abc» → «Solo se premia el top 3.»; departamento «zzz» → «Departamento no válido.»; repetir puesto 1 y 2 → «Este premio ya estaba asignado.» Conteo de filas antes/después: 2 → 2. |
| 13 | Aviso «pendientes de aprobación de Ultracem» | ✅ | Supervisor: «Premios propuestos · pendientes de aprobación de Ultracem… Sin pagos reales.» Asesor (Logros): «Premios propuestos · pendientes de aprobación de Ultracem.» |
| 14 | 375 y 1280 px sin scroll horizontal | ✅ (ver D3) | `scrollWidth == clientWidth`: supervisor ranking 375/375 y 1265/1265; Logros/Inicio asesor 375/375 y 1265/1265. |
| 15 | Estados carga / vacío / error | ⚠️ | Carga: `supervisor/loading.tsx` («Cargando el panel del equipo…», visto en ranking) y `asesor/[codigo]/loading.tsx`. Error: rama `TarjetaError` con «Reintentar» en el código; no se forzó un fallo de BD. Vacío «Ningún departamento tiene ranking» no se puede forzar sin borrar asesores. En el asesor, si falla la carga la tarjeta no aparece (no rompe la página). |
| 16 | Sin regresiones | ✅ | 247 pruebas; `/supervisor`, `/supervisor/metas`, `/supervisor/zonas`, Inicio/Logros del asesor → 200, sin errores de consola ni respuestas ≥ 400; registro del servidor sin errores. |
| 17 | Seguridad | ✅ | `git log -p main..HEAD` sin `eyJ`, `AIza`, `sb_secret`, `sk-`; solo `.env.example` versionado; `.env*` en `.gitignore`; el cálculo usa el cliente de servicio dentro de `import "server-only"`; los componentes del asesor son de servidor y no reciben el ranking completo. |
| 18 | Tono sin regaño ni comparación | ✅ | «cada tarea sigue sumando puntos», sin nombres ni cifras de otros. |

## Defectos

**D1 · menor · Una semana futura se presenta como «semana en curso».**
Pasos: admin → `/supervisor/ranking?semana=2030-01-07`. Esperado: aviso de semana futura / no disponible (o volver a la actual). Obtenido: se añade «7 de ene – 12 de ene» al selector y el badge dice «Provisional · semana en curso» con un ranking de ceros. Archivo: `src/app/supervisor/ranking/page.tsx` (la etiqueta usa solo `!cerrada`).

**D2 · menor (decisión de producto) · Se pueden premiar semanas sin actividad o muy antiguas.**
Pasos: admin → `/supervisor/ranking?semana=1999-01-04` (o la semana 12-oct, que no tiene tareas). Obtenido: «Semana cerrada» con «Asignar premio» para Natalia, Óscar y Paola con **0 tareas y 0 puntos**, elegidos por orden alfabético. Hay evidencia real: durante esta prueba, **otra sesión de admin (no la de QA)** asignó y entregó el Dollarcity de la semana 12-oct a A08 Zulma Arias, que tuvo 0 tareas esa semana. Cumple la regla aprobada «sin mínimo de tareas», pero un departamento con 0 tareas en total premia por orden alfabético. Sugerencia: no ofrecer «Asignar premio» a quien tiene 0 tareas (o si el departamento no tuvo actividad) y limitar `semana` a las del selector. Archivos: `src/lib/calculos/ranking.ts` (`validarAsignacion`), `page.tsx`.

**D3 · menor · A 375 px la pestaña «Ranking» queda fuera de la vista.**
Pasos: admin a 375 px → `/supervisor/ranking`. Obtenido: la barra de pestañas mide 433 px en 375 (tiene scroll horizontal propio, la página no); «Ranking», la pestaña activa, aparece cortada a la derecha («Rank…»). Se llega deslizando la barra. Esperado: que la pestaña activa se vea, o que las 4 quepan (p. ej. etiquetas más cortas o desplazar la activa a la vista). Archivo: `src/components/NavSupervisor.tsx`. Captura `b11-sup-375.png`.

Observaciones (no defectos): los puntos de muestra de la semilla (`es_muestra`) cuentan en el desempate (por eso Atlántico empata a 120); el texto de carga del ranking dice «Cargando el panel del equipo…»; el servidor de desarrollo estuvo muy lento durante la prueba (páginas de 20 s a varios minutos) por la carga de la máquina (procesos Edge de QA que no se cerraban, ya terminados), no por el código: la consulta independiente del ranking tarda ~2 s.

## Datos creados y borrados

Creados con service role en la semana cerrada **lunes 2026-10-05** (Córdoba: A05, A06, A07; marca `modelo`/`razon` = `QA-B11-TEMP`):
- 8 `tareas_dia` (A05: lun, mar, mié; A06: jue, sáb; A07: jue, vie, dom), 8 `tarea_items` hechos, 3 `puntos_eventos` (30, 20, 10).
- 2 `premios_semanales` creados desde la UI (A05 1.º entregado, A07 2.º asignado).

Borrado: `premios 2, puntos 3, items 8, tareas 8, err null`. Comprobación: `tareasTag 0, itemsTag 0, tareas de la semana 05-oct 0, puntos de la semana 108` (igual que antes de sembrar); el ranking de esa semana volvió a Córdoba A07 0 t/100, A05 0/0, A06 0/0.

**Datos que NO son de QA y se dejaron como estaban (avisar al equipo):**
- `premios_semanales`: semana 2026-10-12, puesto 1, A08 Zulma Arias, entregado 2026-10-22 00:38Z, `asignado_por` = admin. Lo creó otra sesión mientras corría la prueba (el registro del servidor de QA no tiene esa petición). Es la única fila que queda en la tabla.
- Carlos (A02) pasó de 5 tareas/430 pts a 7/530 durante la prueba, también por otra sesión; QA no entró como Carlos.
- La tarea de hoy (21-oct) de A05 Jorge (`ia`, 5 ítems pendientes, 0 puntos) se generó a las 00:43Z, probablemente al abrir su Inicio en esta prueba (comportamiento normal de B5). No se borró para no tocar datos reales de la semana en curso.

## Capturas
`docs/qa/capturas_b11-ranking/`: `b11-sup-1280.png`, `b11-sup-375.png`, `b11-sup-cerrada-despues.png`, `b11-a01-logros-375.png`, `b11-a05-ganaste-375.png`.
