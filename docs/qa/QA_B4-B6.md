# QA · Bloques B4, B5 y B6 + correcciones D1–D7 (rama `bloque/b4-asesor`)

- **Fecha:** 20 oct 2026 (21:45–22:05 Bogotá) · **Probador:** QA
- **Commit probado:** `c3cc997` (B4–B6) sobre `6fca88c` (correcciones D1–D7). Durante la prueba el PR #4 quedó **fusionado** en `main` (`be52131`, 02:49 UTC); producción ya sirve B4–B6.
- **Entorno:** `npm run dev` en `http://localhost:3000` contra el Supabase real; navegador integrado a 375 px y 1280 px; scripts de Node en el scratchpad (sesión de prueba solo en memoria del proceso, contra localhost; ningún valor de `.env.local` se imprimió). Producción revisada solo sin sesión (no se escribieron contraseñas en Vercel).
- **Migración 0002:** no aplicada (confirmado: `rpc guardar_meta_asesor` → `PGRST202`). La app funciona con su respaldo (ver D4).
- **Carlos Pérez (A02) no se tocó:** sigue con 190 puntos, tarea de hoy con 5 sugerencias pendientes.

## Veredictos

| Bloque | Veredicto | Motivo |
|---|---|---|
| **B4** Vista vendedor (V1, V2) | **APROBADO** | Avance, aporte 7,83 % / 5.611 t, clientes por color con filtro, conteos verificados contra la BD, detalle con historial y «Sin dato». Sin defectos mayores. |
| **B5** Tarea del día (V3) | **APROBADO con condición** | Reglas, una tarea por asesor/día, razones con datos reales verificadas contra las ventas, 0 ítems ajenos, «Sugerencia automática» sin llave, llave nunca en el navegador, cron 401 sin secreto. **Condición:** la IA real nunca se ejecutó (`iaConfigurada:false` en producción) y el paso 5 de la demo dice «sugeridos por la IA»; configurar `GEMINI_API_KEY` y `CRON_SECRET` en Vercel y repetir CA-5.1, CA-5.3 y CA-5.6 en producción. |
| **B6** Puntos, racha, niveles, recordatorio, Cemi | **APROBADO** | Puntos D-08, idempotencia (doble clic y 3 envíos simultáneos → una sola suma), validaciones de servidor, supervisor no marca, racha D-09, subida de nivel con premio, Cemi en sus 5 estados, recordatorio amable que desaparece. Solo defectos menores. |
| **D1–D7** (QA anterior) | **Resueltos** (D1 solo por código; D7 con una regresión menor, N1) | Ver tabla. |

Fuera de estos bloques hay un hallazgo **mayor de seguridad (S1)** y un **cambio de datos de demo (O1)** que el equipo debe atender antes de la demo final.

## Pruebas automáticas

| Comprobación | Resultado | Evidencia |
|---|---|---|
| `npm test` | ✅ | Sin las de QA: `Test Files 10 passed · Tests 145 passed`. Con las nuevas: `Test Files 11 passed · Tests 184 passed`. |
| Pruebas añadidas por QA `src/lib/qa-bordes-b4-b6.test.ts` (39) | ✅ | Puntos exactos D-08 y totales por resultado (10/40/60/30/50); resultados no permitidos (`sugerencia_hecha`, `NUEVO`, vacío, número, objeto); niveles en 0/199/200/399/400/600/799/800/5000, sin niveles → `null`, niveles desordenados; racha: martes sin actividad tras lunes = 1, semana completa = 7, miércoles vacío rompe, domingo no cuenta, hoy sábado/domingo no rompe, fechas repetidas; Cemi 1/1, 2/5, 3/4, 4/5, 1/3, 1/2, 6/5, 0/3, −1/5; reglas con los 18 asesores de la semilla: sin «unas 0 t», sin palabras de ranking/regaño, las cifras de las reglas pasan la misma validación exigida a la IA, `max=1`, cliente sin tamaño en municipio sin compra lo dice sin cifra. |
| `npm run build` | ✅ | Compila; TypeScript OK; rutas nuevas `/asesor/[codigo]/clientes`, `/tarea`, `/logros`, `/api/cron/tareas`. |
| `npx eslint` | ✅ | Código de salida 0 (incluida la prueba nueva). |

## B4 · Criterios

| Criterio | Resultado | Evidencia |
|---|---|---|
| Barra inferior en celular / bajo el encabezado en escritorio | ✅ | 375 px: `nav "Navegación principal"` `position: fixed`, `top 742` (Inicio · Clientes · Tarea · Logros). 1280 px: barra bajo el encabezado (captura). |
| CA-4.1 Meta, venta, estado y «Te faltan N clientes … o X t más por cliente» | ✅ | A01 (Andrea): «Crítico · 14.346 t de 24.738 t · 58 % … Te faltan 10.392 t. Puedes llegar sumando 27 clientes con tu pedido promedio actual, o con 288,7 t más por cliente con tus 36 clientes activos». A05 (Jorge): «En riesgo · 20.449 t de 24.937 t · 82 % … Te faltan 4.488 t … 11 clientes … 97,6 t más». Venta de A05 sumada en la BD: 20.449 t (263 filas). |
| CA-4.2 Mensaje de aporte 7,83 % / 101 mil t / 5.611 t | ✅ | «Ultracem participa con el 7,83 % del mercado. Si el equipo llega al 10 %, se generan unas 101 mil toneladas adicionales. Tu aporte esperado es de 5.611 toneladas.» (A01 y A05), igual al panel del supervisor. |
| CA-4.3 Filtro por color, texto «Rojo», historial de 7 meses, «Sin dato» | ✅ | A01 pastillas «Todos (49) · Rojo (25) · Amarillo (5) · Verde (13) · Potencial (6)»; A05 «58 · 13 · 6 · 33 · 6». Recalculado por QA desde `ventas` (jul frente al promedio abr–jun): **idéntico** en ambos. `?color=rojo` → 25 tarjetas, 0 sin la palabra «Rojo» (insignia icono + texto). Detalle de «Ferrecentro El Cacique»: «Teléfono: Sin dato», 7 barras con `aria-label` «ene 108 t … jul 73 t». Potenciales: «Tamaño estimado: Sin dato» para Almacén Buenavista. |
| CA-4.4 Sin rankings ni nombres de otros asesores | ✅ | En las 5 pantallas de A01 `/ranking|Carlos|Natalia|Miguel/` → falso. Jorge pidiendo `/asesor/A10`, `/asesor/a10/tarea`, `/asesor/A02/logros`, `/supervisor`, `/supervisor/metas`, `/asesor/Z99` → `307 → /asesor/A05`. |
| CA-4.5 Funcionalidad buena en Vercel, títulos y unidades, estado vacío | ⚠️ parcial | Local: ✅ títulos («Mi avance · ene–jul 2026», «Clientes por color») y unidades (t, %). Producción: solo sin sesión (`/asesor/A01*` → 307 `/login`), por la regla de no escribir contraseñas allí. Estado vacío («Aún no tienes clientes asignados», «No hay clientes con este color») solo por código: ningún asesor tiene un filtro en 0 y no se creó un asesor de prueba para no alterar las 18 filas de la demo. |
| 375 px y 1280 px sin desplazamiento horizontal | ✅ | `scrollWidth = 375` en Inicio, Clientes, Clientes rojo, Tarea y Logros; 1280 px sin desborde. |
| Cliente sin tamaño / sin teléfono en BD | ✅ | 1 potencial sin tamaño por asesor (18); A01 8 y A05 6 clientes sin teléfono, mostrados como «Sin dato». |

## B5 · Criterios

| Criterio | Resultado | Evidencia |
|---|---|---|
| CA-5.1 1–5 sugerencias con cliente, acción, razón y origen | ✅ (reglas) | A05: 5 ítems «Recuperar / Cliente nuevo / Municipio sin compra / Subir pedido», etiqueta «Sugerencia automática», título «Tu tarea de hoy» y frase de ayuda. Prioridad: 2 × recuperar → nuevo → municipio sin compra → subir pedido. |
| Razones con datos reales | ✅ | Recalculado desde `ventas` para los 20 ítems de hoy (A01, A02, A05, A10). Ej.: A05 «Compraba unas 94 t al mes y no compra desde febrero» ← historial 119/69/0/0/0/0/0 (promedio con compra 94, última compra feb.); «En julio compró 129 t, por debajo de su promedio de 157 t» ← jul 129, abr–jun 153/148/169 (157); «Tierralta … unas 156 t al mes» ← `tamano_estimado_t = 156`. |
| CA-5.2 Una tarea por asesor y día | ✅ | Óscar (A10, sin tarea): 3 peticiones simultáneas (`/tarea`, `/`, `/tarea`) → las tres «0 de 5»; en la BD 1 fila en `tareas_dia` con 5 ítems; recarga → mismas sugerencias. Duplicados `(asesor, fecha)` en toda la tabla: 0. |
| CA-5.3 Respaldo sin llave / con llave inválida | ✅ / ⚠️ | Sin `GEMINI_API_KEY` (local y producción, `/api/health` → `iaConfigurada:false`): tareas por reglas sin error. Llave inválida en Vercel no probada (no se despliega). Pruebas unitarias: error HTTP, JSON roto y tiempo agotado → reglas. |
| CA-5.4 No inventa | ✅ | 20 ítems de hoy: 0 clientes ajenos (`clientes.asesor_id ≠ tareas_dia.asesor_id`). Cliente sin tamaño: «no tenemos dato de su tamaño, confírmalo en la visita» (prueba unitaria; en datos reales las reglas ordenan los sin tamaño al final, así que hoy ningún asesor lo recibe). |
| CA-5.5 Llave fuera del navegador | ✅ | `.next/static` (37 archivos) y los 8 chunks de producción: sin `generativelanguage`, `GEMINI`, `CRON_SECRET` ni el valor de `SUPABASE_SERVICE_ROLE_KEY`. La llamada a Gemini va en `src/lib/tarea/ia.ts` (servidor) con cabecera `x-goog-api-key`. Red del navegador: ninguna petición a Google. |
| CA-5.6 Cron | ⚠️ / ✅ | `GET /api/cron/tareas` sin cabecera, `Bearer ` vacío o `Bearer undefined` → `401 {"ok":false,"error":"no autorizado"}` (local); producción → 401. Ejecución con secreto y 18 filas: no verificable (no tengo el secreto ni acceso a Vercel). `vercel.json` declara el cron. |
| CA-5.7 Vercel | ⚠️ | Solo sin sesión (rutas protegidas → `/login`). |
| Estados | ✅ / ⚠️ | Carga: «Cargando… Si es la primera visita del día, preparamos tu tarea (puede tardar unos segundos).» (visto). Vacío («Hoy no hay sugerencias») y error («No pudimos preparar tu tarea del día» + «Reintentar»): por código. |

## B6 · Criterios

| Criterio | Resultado | Evidencia |
|---|---|---|
| CA-6.1 Marcar suma puntos y sube de nivel (demo paso 6) | ✅ (equivalente) | Con Carlos no (reservado). Jorge (A05) 150 → «Recuperé al cliente» → «+40 puntos. Bien hecho.» (190) → segunda sin resultado → «+10 puntos. ¡Subiste a Asesor junior! Ganaste: Insignia «Primeros pasos».» (200); Inicio y Logros: «Nivel 2 · Asesor junior», «Estás aquí» en Asesor junior. Andrea en el navegador: «Subió el pedido» → botón «Marcar como hecha · +30 pts» → «Guardando…» → «+30 puntos. Bien hecho.» y la tarjeta pasa a «4 de 5 · Feliz» sin recargar. 190 + 60 = 250 / Asesor junior / «Primeros pasos» cubierto por `gamificacion.test.ts`. |
| CA-6.2 Idempotencia | ✅ | Navegador: doble clic en la última sugerencia de Andrea → 2 POST, +10 una sola vez (260 → 300 contando el +30 anterior). Script: 3 envíos simultáneos → `+40`, «Ya la tenías marcada. Tus puntos están a salvo.» ×2; reenvío con otro resultado → mismo mensaje, puntos sin cambio. Duplicados `(tarea_item_id, accion)`: 0. |
| CA-6.3 Racha | ✅ | Pruebas existentes + QA. Real: Jorge (vie 16, lun 19, hoy mar 20) → «3 días»; Andrea (vie 16, hoy) → «1 día»; texto «La racha cuenta de lunes a viernes; el sábado suma pero no la rompe». |
| CA-6.4 Cemi | ✅ | Real: 0/5 «Descansando · Vamos por la primera visita del día.», 1/5 «Atento · Ya arrancamos. Sigue así.», 2/5 «Contento · Buen ritmo…», 4/5 «Feliz · ¡Vas volando!…», 5/5 «¡Meta cumplida! · ¡Lo lograste! Cemi está de fiesta.» (con `motion-safe:animate-bounce`). Ningún estado triste. |
| CA-6.5 Recordatorio | ✅ | Tarjeta amarilla de marca (`border-amarillo bg-amarillo-100`, no de semáforo), «Construcentro El Maestro te espera hoy. ¿Le damos una vuelta? Te quedan 4 sugerencias…» (pasa al siguiente pendiente); con 5/5 desaparece y «Siguiente paso» dice «¡Completaste tu tarea de hoy!». Sin nombres de asesores ni regaños. |
| CA-6.6 Validación de servidor | ✅ | Con la sesión de Jorge: resultado `millonario` o `sugerencia_hecha` → «Ese resultado no está permitido.»; ítem de A01 o UUID inexistente → «Esta sugerencia no es tuya.»; `1 or 1=1` → «Sugerencia no válida.»; admin → «Solo el asesor puede marcar sus sugerencias.»; sin sesión → 307 `/login`. Tras todos: puntos 150 y el ítem sigue «pendiente». La vista del supervisor muestra la tarea con «Pendiente. Solo el asesor puede marcarla como hecha.» y 0 botones. |
| RLS de las tablas nuevas | ✅ | Sesión de Jorge: `tareas_dia` 1 fila propia, `tarea_items` 5, `puntos_eventos` solo propios; `insert puntos_eventos` (1.000 pts) → `42501`; `insert tareas_dia` → `42501`; `update tarea_items` → 0 filas. |
| CA-6.7 Persistencia | ✅ local / ⚠️ Vercel | Tras recargar, puntos, racha, nivel y estado de cada ítem salen de la BD. En Vercel no se pudo entrar. |
| Logros y estado vacío | ✅ / ⚠️ | Camino de 5 niveles con premio y «Tienes 150 puntos. Te faltan 50 puntos para Asesor junior.»; puntos recientes con fecha. «Marca tu primera sugerencia para sumar 10 puntos» solo por código (todos los asesores tienen puntos en la semilla). |
| Supervisor | ✅ | Panel: «¿Qué hace hoy el equipo? 4 asesores con tarea · 20 sugerencias: 7 hechas y 13 pendientes» (cuadra con la BD). |

## Correcciones D1–D7 del QA anterior

| Defecto | Resultado | Evidencia |
|---|---|---|
| D1 desborde horizontal a 1024 px | ✅ por código / ⚠️ visual | `relative` añadido al contenedor `overflow-x-auto` en `supervisor/page.tsx`, `zonas/page.tsx` y `zonas/[codigo]/page.tsx`. No se repitió la medida en el navegador (habría que escribir la contraseña del admin en el formulario). |
| D2 cerrar sesión solo en este dispositivo | ✅ | `signOut({ scope: "local" })`. Prueba: dos sesiones de Jorge; `cerrarSesion` con la primera → la segunda sigue entrando (`GET /asesor/A05` → 200). |
| D3 saludos contradictorios | ✅ | A las 21:50: «Buenas noches, Jorge» y Cemi «Vamos por la primera visita del día.» |
| D4 meta + historial atómicos | ✅ (respaldo) | RPC ausente (`PGRST202`) → respaldo: A05 23,75 → 22,75 → 23,75 «Meta guardada…», 2 filas nuevas en `metas_historial` con `cambiado_por` del admin; la vista de A05 se recalcula («20.449 t de 23.887 t · 86 %»). El caso «falla el historial → se deshace» solo por código. |
| D5 ventas paginadas | ✅ | `leerPaginas` de 1.000 en 1.000 y lotes de 150 clientes; totales de A01/A05 iguales a la suma en la BD. No hay asesor con más de 1.000 filas para ejercitar la paginación. |
| D6 desempate por potencial | ✅ | `/supervisor/zonas/BOL`: Arjona > El Carmen de Bolívar > **Mompox > San Juan Nepomuceno** > Magangué > María La Baja > Cartagena > Turbaco. |
| D7 negativos | ✅ con regresión | Clientes `-3` → «Debe estar entre 1 y 500.»; participación `-5` → «Debe estar entre 0,1 % y 100 %.»; `2,5` → «sin decimales»; `1e2` → «Escribe un número…». Regresión: ver **N1**. |

## Seguridad

| Comprobación | Resultado | Evidencia |
|---|---|---|
| `.env*` ignorado y nunca versionado | ✅ | `.gitignore`: `.env*`, `!.env.example`; historial solo con `.env.example`. |
| Llaves en el historial | ✅ | `git log --all -p`: sin `sk-…`, `AIza…`, `eyJhbGciOi…`, `sb_secret_…`, `CRON_SECRET=…`, `GEMINI_API_KEY=…`; el valor de `SUPABASE_SERVICE_ROLE_KEY` no aparece. |
| Contraseña de demo | ❌ | Ver **S1**. |
| Bundle | ✅ | Ver CA-5.5. |
| Cron protegido | ✅ | 401 sin secreto (local y producción). |
| Producción sin sesión | ✅ | `/asesor/A01`, `/clientes`, `/tarea`, `/logros`, `/supervisor/metas` → 307 `/login`; POST a la acción `marcarSugerencia` sin sesión → 307 `/login`; `/api/health` → `0.1.0`. |

## Reglas de producto

| Comprobación | Resultado | Evidencia |
|---|---|---|
| Sin rankings ni comparaciones en la vista del asesor | ✅ | CA-4.4; las razones y mensajes de los 18 asesores no contienen ranking/compañero/regaño (prueba QA). |
| La IA no inventa datos | ✅ (reglas) / ⚠️ (IA) | Las reglas citan solo datos de la BD y dicen «no tenemos dato» cuando falta el tamaño. La validación de la respuesta de Gemini tiene huecos menores (N3). |
| Tono amable | ✅ | «¿Le damos una vuelta?», «Tus puntos están a salvo», «No pudimos guardar… la sugerencia sigue pendiente». |

## Defectos

No hay defectos bloqueantes ni mayores **dentro de B4–B6**.

**S1 · Mayor (seguridad, transversal; no es del código de B4–B6) · La contraseña común de los usuarios de demo es débil y su valor aparece en el repositorio**
- La contraseña de `SEED_DEMO_PASSWORD` (8 caracteres) es idéntica a una contraseña por defecto citada en `docs/qa/QA_ultracem-mvp-vercel.md` (fila «Credenciales de demo en el bundle», commit `bb6b2bd`, ya en `main`). Con ella cualquiera que lea el repo, o que la adivine por ser un valor típico, entra en `https://ultracem-asesores.vercel.app` como `admin@ultracem.com` y puede cambiar metas en producción. (El QA anterior no lo vio porque ese archivo entró en el mismo commit del informe.) Comprobado sin imprimir el valor.
- Esperado: una contraseña fuerte y única. Acción: rotar la contraseña de los 19 usuarios de Auth (solo usuarios, sin volver a sembrar datos), actualizar `.env.local` del equipo y, si se quiere, sustituir el valor en ese informe por `<contraseña de la otra app>`. El repo es privado, lo que reduce pero no elimina el riesgo.

**N1 · Menor (regresión de D7, B3) · «1.000» en clientes objetivo se guarda como 1**
- Pasos: `/supervisor/metas`, A05, clientes objetivo `1.000` → «Meta guardada…». BD: `clientes_objetivo` 50 → **1** (`metas_historial` 03:00:01 UTC).
- Esperado: «Debe estar entre 1 y 500.» (en es-CO «1.000» es mil) o «Escribe un número entero». Obtenido: lo guarda como 1. Igual con `2.000` → 2, `1.0` → 1.
- Causa: `validarMeta` acepta ahora `NUMERO = /^-?\d+([.,]\d+)?$/` para clientes y convierte con `Number(c.replace(",", "."))`. Archivo: `src/lib/validacion/metas.ts` (para clientes, aceptar solo `^-?\d+$`, y tratar el punto como separador de miles o rechazarlo).

**N2 · Menor · Error al marcar sin botón «Reintentar»**
- El plan pide «mensaje + Reintentar» si falla el guardado. `ListaTarea.tsx` muestra el mensaje en `role="alert"` y deja el botón «Marcar como hecha» activo (sirve para reintentar), pero no hay un «Reintentar» explícito. Archivo: `src/components/asesor/ListaTarea.tsx`.

**N3 · Menor · Huecos en la validación de la respuesta de Gemini (aún no se ejecuta en producción)**
- `validarRespuestaIA` no comprueba que `tipo_accion` coincida con el tipo del candidato (la IA podría poner «recuperar» a un potencial que nunca compró), ignora las cifras ≤ 12 (podría decir «unas 10 t» de un cliente atendido sin ese dato) y no revisa cifras en `mensaje_animo`/`mensaje_recordatorio`. Archivo: `src/lib/tarea/ia.ts`. Cobra importancia cuando se configure la llave (condición de B5).

**N4 · Menor · Ventana de carrera al crear la tarea del día**
- Si dos peticiones crean la tarea a la vez, la segunda lee `tareas_dia` sin ítems mientras la primera aún inserta `tarea_items` y muestra «Hoy no hay sugerencias» en ese render (no se reprodujo con 3 peticiones simultáneas a A10). Mejor crear tarea e ítems en una función SQL o reintentar la lectura si la tarea existe sin ítems. Archivo: `src/lib/tarea/servicio.ts`.

**O1 · Observación de datos (no la cambió QA) · La meta de Carlos Pérez ya no es la de la semilla**
- `metas_historial`: 02:48:56 UTC, A02 `participacion_objetivo` 0,2356 → **0,28**. Ahora el panel muestra a Carlos con meta 30.871 t, **47 %**, brecha 16.327 t (antes 25.976 t, 56 %, 11.432 t). Los guiones de la demo y de `PLAN.md` (pasos 1 y 3) usan las cifras anteriores. El equipo debe decidir si lo deja así o lo devuelve a 23,56 %. Sus 190 puntos y su tarea pendiente siguen intactos.

## Cambios que QA dejó en la BD (producción de Supabase)
- **A01 Andrea Molina:** marcadas las sugerencias 4 («Subió el pedido», +30) y 5 (sin resultado, +10, con doble clic) → 300 puntos, tarea 5/5.
- **A05 Jorge Castillo:** sugerencia 1 «Recuperé al cliente» (+40) y 2 sin resultado (+10) → 200 puntos, nivel Asesor junior, tarea 2/5, racha 3.
- **A10 Óscar Ramírez:** se generó su tarea de hoy (5 ítems, reglas) al abrir su vista.
- **Metas de A05:** clientes 50 → 1 → 50 (por la prueba de N1) y participación 23,75 % → 22,75 % → 23,75 %; quedó como estaba (0,2375 / 50). 4 filas nuevas en `metas_historial` (11 en total).
- Sesiones de prueba (`signInWithPassword` desde scripts locales) para Jorge, Óscar y el admin; una sesión de Jorge cerrada con alcance local. **A02 Carlos Pérez sin cambios.**
- Archivo nuevo en el repo (sin commit): `src/lib/qa-bordes-b4-b6.test.ts`.

## Pendiente
1. Rotar la contraseña de demo (S1) antes de la demo.
2. Configurar `GEMINI_API_KEY` y `CRON_SECRET` en Vercel; repetir en producción CA-5.1 (etiqueta «Sugerida con IA»), CA-5.3 (llave inválida → «Sugerencia automática») y CA-5.6 (cron → 18 filas).
3. Decidir O1 (meta de Carlos) y, con una persona del equipo con la contraseña, recorrer los pasos 4–6 en la URL de Vercel con Carlos (190 → 250).
4. Corregir N1 (rápido) y aplicar la migración 0002.
