# QA B12 · Ajustes de interfaz (rama `bloque/b12-interfaz`)

**Veredicto: APROBADO** (sin defectos bloqueantes ni mayores; 4 defectos menores para el programador).

- **Fecha:** 21/22-oct-2026 · **Commit probado:** `92a44ea` (3 commits de B12 sobre `d4d751b`).
- **Entorno:** `npm run build` + `next start -p 3005` en localhost contra el Supabase real (además se levantó `npm run dev` en :3000; ver observación O1). Edge headless por CDP con eventos reales de mouse y teclado a 375 px, 320 px y 1280 px. La sesión se abrió con `signInWithPassword` desde Node leyendo `.env.local` solo en scripts locales; no se imprimió ningún valor ni se escribió una contraseña en producción.
- **Usuarios:** Andrea Molina (A01) y `admin@ultracem.com`. **A02 Carlos Pérez no se usó.** **No se modificó ningún dato** (no se marcaron tareas; la verificación de que el contador sube al marcar se hizo por código, ver C-9).

## Pruebas automáticas

| Comando | Resultado |
|---|---|
| `npm test` | ✅ 14 archivos, 247 pruebas pasan |
| `npx tsc --noEmit` | ✅ sin errores |
| `npx eslint` | ✅ sin avisos |
| `npm run build` | ✅ compila, 15 rutas |
| `git log -p d4d751b..HEAD` filtrando `eyJ`, `AIza`, `sb_secret`, `sk-…`, `SERVICE_ROLE_KEY=`, `password=` | ✅ 0 coincidencias; solo `.env.example` versionado; `.env*` en `.gitignore`; `MenuPerfil` (cliente) solo recibe `nombre` y `rol` |

## Criterios

| # | Criterio | Resultado | Evidencia |
|---|---|---|---|
| C-1 | «Cerrar sesión» ya no aparece como botón suelto; Cemi sostiene el ícono de perfil con la inicial | ✅ | En Inicio/Clientes/Tarea/Logros: `cerrarSuelto: false`, botón `aria-label="Abrir menú de perfil"` de 48×48 px; Cemi con la «A» (Andrea) y la «S» (supervisor). Captura `b12-menu-perfil-375.png`. |
| C-2 | Hover: se inclina y crece | ✅ | Mouse sobre el botón → `rotate: -8deg`, `scale: 1.1`, `transition-duration: 0.2s`; al salir → `none`. Captura `b12-hover-mosaicos-1280.png`. |
| C-3 | Foco de teclado | ✅ | Tab ×2 desde el inicio → foco en «Abrir menú de perfil», `:focus-visible` true, misma inclinación −8° y escala 1,1. |
| C-4 | Clic/Enter/Espacio abre el menú; `aria-expanded`; foco al ítem | ✅ | Enter → `aria-expanded="true"`, `aria-haspopup="menu"`, `aria-controls` = id del `role="menu"`, foco en «Cerrar sesión» (`role="menuitem"`). Menú: «Andrea Molina · Asesor comercial · Cerrar sesión». Espacio y clic también abren; segundo clic cierra. |
| C-5 | Esc cierra y devuelve el foco | ✅ | Esc → `aria-expanded="false"`, foco vuelve al botón. |
| C-6 | Clic/toque fuera cierra | ✅ | Clic de mouse en (640,600) → cerrado. A 375 px, `touchstart` sobre el título → cerrado; `touchstart` dentro del menú → sigue abierto. |
| C-7 | «Cerrar sesión» de verdad | ✅ | 375 px, clic en el ítem → `/login`, 0 cookies `sb-` en el navegador; luego `/asesor/A01/tarea` → redirige a `/login`. |
| C-8 | `prefers-reduced-motion` | ✅ | Emulado `reduce`: al pasar el mouse `rotate: 0deg`, `scale: 1`, `transition-duration: 0s`. |
| C-9 | Contador de puntos naranja-amarillo en todas las secciones del asesor y coincide con la BD | ✅ | Inicio, Clientes, Tarea y Logros a 375 y 1280: «★ 350» para A01; BD (`puntos_eventos`, suma con service role) = **350**. Texto `#A65200` sobre `#FFF0D6` = **4,88:1** (AA). Lectores: «350 puntos» (`sr-only`), «pts» oculto. ⚠ Subida tras marcar una tarea no probada en vivo (no se modifican datos): `marcarHecha` llama `revalidatePath("/asesor", "layout")`, que refresca el layout donde se calcula. |
| C-10 | Supervisor viendo la vista de un asesor | ✅ | Admin en `/asesor/A05` (Inicio, Clientes, Tarea, Logros, 375 y 1280): contador «250»; BD A05 = **250**. Menú: «S · Supervisor comercial · Supervisor». Captura `b12-supervisor-A05-375.png`. |
| C-11 | Supervisor: menú en móvil y en la barra lateral | ✅ con D2 | 375: menú en el encabezado, caja [103–359] dentro de 375 px. 1280: el menú lateral abre hacia arriba (caja y 597–720, dentro de 800 px), Esc devuelve el foco. Ver D2 (posición del botón). |
| C-12 | Filtros renombrados con ícono, conteos correctos | ✅ | «Todos (49) · Riesgo crítico (25) · En seguimiento (5) · Al día (13) · Potenciales (6)»; 25+5+13+6 = 49 = clientes de A01 en la BD. Cada filtro lista exactamente su conteo (25, 5, 13, 6) y solo insignias de su estado. Todos llevan ícono SVG (✕ ⚠ ✓ −), así que no dependen solo del color. |
| C-13 | Filtro activo iluminado en su color, contraste AA | ✅ | Activo: Riesgo crítico `#B3261E` sobre `#FCE8E6` (5,55:1); En seguimiento `#8A4B00`/`#FFF0D6` (6,05:1); Al día `#17663A`/`#E2F3E8` (6,08:1); Potenciales `#0B4A94`/`#E8F0FA` (7,55:1); borde del mismo color; `aria-current="true"`. Íconos inactivos sobre blanco ≥ 6,5:1. Captura `b12-clientes-seguimiento-375.png`. |
| C-14 | Insignias con los mismos nombres e íconos | ✅ | Lista: «Riesgo crítico», «En seguimiento», «Al día», «Potencial». El detalle dice «**En seguimiento**: compró entre el 80 % y el 99 %…». |
| C-15 | Nombre y número del cliente en negrita (lista, detalle, tarea) | ✅ con D3 | Lista: nombre y «N.º A01-C014» con `font-weight 700`. Detalle: «**Construcentro Sol Caribe · N.º A01-C002**», teléfono en `<strong>` (o «Sin dato» si falta). Tarea: nombre y teléfono en negrita; el N.º no aparece (D3). Los 0 clientes sin `codigo` en la BD. |
| C-16 | Bordes de mosaicos | ✅ | Inicio y Logros, 2 px: Racha `rgb(224,123,0)` = `#E07B00`, Nivel `rgb(138,155,179)` = `#8A9BB3`, Puntos `rgb(229,168,0)` = `#E5A800`. |
| C-17 | D3 de QA_B11: pestañas del supervisor a 375 px | ✅ | «Equipo · Zonas · Metas · Ranking» en x 16–305 de 375 px en las 4 rutas, activa marcada; a 320 px la barra mide 321/320 y «Ranking» termina en x 305 (visible). |
| C-18 | Sin scroll horizontal (incluida Tarea) | ✅ | `scrollWidth == clientWidth` en Inicio, Clientes (5 filtros), Tarea, Logros (375 y 1280), panel, Zonas, Metas, Ranking (375 y 1280) y vistas de A05; ningún elemento con `right > innerWidth`. |
| C-19 | Sin errores de consola | ✅ | 0 excepciones, 0 `console.error`, 0 respuestas ≥ 400 en todas las corridas contra el build (ver O1 para dev). |
| C-20 | Sin regresiones (ranking, metas, tarea, logros) | ✅ | Todas cargan con datos; Logros muestra ranking semanal, camino de niveles y puntos recientes; Tarea muestra las 5 sugerencias con botones; KPI nacional 7,83 % / 100.996 t / 5.611 t sin cambios. |
| C-21 | Se entiende sin explicación | ✅ | Filtros con verbo de estado, ícono y conteo; el menú muestra nombre y rol. |

## Defectos

**D1 · menor · El menú no se cierra al salir con Tab.**
Pasos: abrir el menú con Enter → Tab. Esperado: el menú se cierra al perder el foco (o el foco queda atrapado en él). Obtenido: el foco pasa a «Inicio» de la navegación y el menú sigue abierto (`aria-expanded="true"`). Archivo: `src/components/MenuPerfil.tsx` (añadir `focusout`/`onBlur` del contenedor que cierre si `relatedTarget` queda fuera).

**D2 · menor · En escritorio el menú de perfil del supervisor queda al final de la página.**
Pasos: admin a 1280×800 → `/supervisor`. Esperado: Cemi-perfil visible sin desplazarse. Obtenido: la barra lateral es `static` y crece con el contenido (2.623 px); el botón queda en y = 2.551 y hay que bajar ≈ 1.800 px para encontrarlo (en Zonas, y = 941). Ya pasaba con el botón anterior, pero ahora es la única forma de cerrar sesión. Archivo: `src/app/supervisor/layout.tsx` (`aside` con `lg:sticky lg:top-0 lg:h-screen`).

**D3 · menor · La tarea del día no muestra el N.º del cliente.**
PLAN (tarea B12) dice «nombre, código y teléfono en negrita en la lista, el detalle y la tarea del día». En Tarea van en negrita nombre y teléfono, pero el código «N.º A01-Cxxx» no se muestra. Archivo: `src/components/asesor/ListaTarea.tsx` (y `ItemVista`/carga si falta el campo).

**D4 · menor · El teléfono en negrita se parte en dos líneas a 375 px en Tarea.**
Pasos: Andrea → Tarea a 375 px. Obtenido: «Tel. **300 000** / **0393**» (Ferretería La 30). Esperado: el número completo en una línea. Archivo: `src/components/asesor/ListaTarea.tsx` (`whitespace-nowrap` en el `<strong>`).

## Observaciones (no defectos del bloque)

- **O1 · Entorno dev.** Con `npm run dev` (:3000) las páginas tardaban 10–90 s y aparecía «The server could not finish this Suspense boundary…» con recargas en bucle. Causa encontrada: instancias de Edge headless huérfanas de mis propias corridas y otra sesión usando el mismo servidor (`/supervisor/zonas` que QA no abrió) provocaban recompilaciones y recargas HMR. Con el build de producción (`next start`) todo cargó en ≈ 3 s y sin errores. No se atribuye al código de B12.
- El borde de 1,5 px de los filtros activos se pinta de 1 px a DPR 1 (redondeo del navegador); a DPR 2 se ve como 1,5 px. Sin impacto.
- El detalle del cliente repite el nombre y el N.º justo debajo de la tarjeta abierta; es intencional (D-27), pero redundante. Sugerencia para el diseñador.

## Capturas (`docs/qa/capturas_b12-interfaz/`)
- `b12-clientes-seguimiento-375.png`: filtro «En seguimiento» iluminado, negritas en la lista y en el detalle.
- `b12-menu-perfil-375.png`: menú de perfil abierto (Andrea), contador «★ 350».
- `b12-supervisor-A05-375.png`: supervisor en la vista de Jorge (A05): contador 250 y menú del supervisor.
- `b12-hover-mosaicos-1280.png`: Cemi inclinado al pasar el mouse y bordes de Racha, Nivel y Puntos.
