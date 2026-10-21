# QA · Bloques B1, B2 y B3 (rama `bloque/b3-supervisor`)

- **Fecha:** 20 oct 2026 · **Probador:** QA
- **Commit probado:** `6912d7b` (B3) sobre `4f31866` (B2) y `5bc36c3` (B1). PR #1 hacia `main` abierto.
- **Entorno:** `npm run dev` en `http://localhost:3000` contra el Supabase real (semilla cargada), navegador integrado a 360, 375, 1024 y 1280 px. Producción (`https://ultracem-asesores.vercel.app`) sigue con `main` = B0, así que el recorrido en la URL de Vercel queda pendiente hasta fusionar.
- **Credenciales:** la contraseña de demo se escribió en el formulario de `/login` mediante un ayudante local temporal (127.0.0.1:4111, fuera del repo, ya detenido) que la sirve solo al origen `localhost:3000`; nunca se imprimió ni se escribió en una URL.
- **Datos de producción:** solo se cambió la meta de Carlos Pérez (A02) de 23,56 % a 18,56 % para A5 y se devolvió a 23,56 % (verificado en BD: `participacion_objetivo = 0.2356`). Quedan 2 filas nuevas en `metas_historial` (4 en total).

## Veredictos

| Bloque | Veredicto | Motivo |
|---|---|---|
| **B1** Datos e inicio de sesión con roles | **APROBADO** | Cifras de la BD, RLS, login, roles y cierre de sesión verificados. Solo defectos menores. |
| **B2** Motor de cálculo y semáforos | **APROBADO** | 76 pruebas propias + 35 de QA pasan; cifras del PRD y bordes correctos. |
| **B3** Vista supervisor (F1 + F3 + A3) | **APROBADO** (con condición) | Pasos 1–3 de la demo funcionan de punta a punta con datos reales. Condición: repetir CA-3.7 en la URL de Vercel después de fusionar el PR. Solo defectos menores. |

## Pruebas automáticas

| Comprobación | Resultado | Evidencia |
|---|---|---|
| `npm test` | ✅ | `Test Files 7 passed (7) · Tests 76 passed (76)` |
| Pruebas añadidas por QA `src/lib/qa-bordes-b1-b3.test.ts` | ✅ | Con ellas: `Test Files 8 passed · Tests 111 passed`. Cubren los bordes 8 % / 10 % calculados desde toneladas, 80 % / 100 % del asesor, zona sobre / en / bajo su objetivo, validación del login y bordes de metas (0,1; 100; 100,01; 1e2; −5; 0/501/2.5 clientes). |
| `npm run build` | ✅ | Compila; TypeScript OK; 10 rutas (`/supervisor`, `/supervisor/metas`, `/supervisor/zonas`, `/supervisor/zonas/[codigo]`, `/asesor/[codigo]`, …) y el proxy. |
| `npx eslint` | ✅ | Código de salida 0, sin avisos. |
| `npm run seed:check` | ✅ | «OK: las cifras cuadran con el PRD» (7 asesores bajo el 100 %: 3 en riesgo, 4 críticos). |

## B1 · Criterios

| Criterio | Resultado | Evidencia |
|---|---|---|
| CA-1.1 Σ mercado = 4.653.177; Σ ventas ene–jul = 364.322 | ✅ | Script de lectura con `service_role`: `mercado 4653177`, `ventas 364321.99999` (redondeo de coma flotante, dentro de ±1 t), 4.937 filas. |
| CA-1.2 18 asesores, 1 admin, 18 perfiles asesor | ✅ | `asesores 18, admins 1, perfAsesor 18`. |
| CA-1.3 Semilla idempotente | ⚠️ no ejecutada | No se volvió a correr la semilla contra producción (modificaría datos). Revisión de código: `scripts/seed.mjs` hace `upsert` con `onConflict` e ids deterministas. Nota: volver a sembrar restablece las metas editadas en A5. |
| CA-1.4 Clientes sin tamaño y sin teléfono | ✅ | `sinTamano 1000` (los atendidos no llevan tamaño; 18 potenciales sin tamaño según `seed:check`), `sinTel 190`. |
| CA-1.5 Sin sesión: 0 filas e `insert` falla | ✅ | Con la anon key: `clientes, ventas, asesores, perfiles, municipios, metas_historial, parametros` → 0 filas; `insert asesores` → `42501 new row violates row-level security policy`; `rpc resumen_nacional` → `42501`. |
| CA-1.6 Asesor solo ve lo suyo | ✅ | Sesión de `andrea.molina@ultracem.com`: 1 perfil, `asesores` = solo A01, 49 clientes (0 ajenos, igual al conteo real), 231 ventas, 0 filas ajenas en `asesor_municipios`, `metas_historial` y `puntos_eventos`; `update` de su meta → 0 filas; `delete` de sus clientes → 0 filas. En el navegador, Carlos (A02) pidiendo `/asesor/A05`, `/asesor/a05`, `/supervisor`, `/supervisor/metas`, `/supervisor/zonas/BOL` o `/login` recibe 307 → `/asesor/A02` y el HTML final no contiene datos del panel ni de otro asesor. |
| CA-1.7 Admin entra al panel y abre cualquier asesor | ✅ | `admin@ultracem.com` → `/supervisor` con «Equipo comercial» y 18 filas. `/asesor/A02` muestra «Estás viendo la vista de Carlos Pérez como supervisor» y «Volver al panel del equipo». `/asesor/Z99` → «No encontramos este asesor». |
| CA-1.8 Contraseña incorrecta y cerrar sesión | ✅ | Vacío → «Escribe tu correo.» / «Escribe tu contraseña.» junto a cada campo. Clave incorrecta → «Correo o contraseña incorrectos. Revisa los datos e intenta de nuevo.» y el correo escrito se conserva. «Cerrar sesión» (asesor) y «Salir» (supervisor) → `/login`, cookie `sb-…-auth-token` borrada; volver a `/supervisor` → `/login`. Sin sesión, `curl /supervisor` y `/asesor/A02` → `307 → /login`. |
| Redirección por rol tras el login | ✅ | Admin → `/supervisor`; Carlos → `/asesor/A02` sin aviso de supervisor. |
| 375 px sin desplazamiento horizontal (login, asesor) | ✅ | `scrollWidth = 375` en `/login` y `/asesor/A02`. |

## B2 · Criterios

| Criterio | Resultado | Evidencia |
|---|---|---|
| CA-2.1 Pruebas pasan | ✅ | 76/76 (111/111 con las de QA). |
| CA-2.2 7,83 %, 100.996 t, 5.611 t | ✅ | `participacion.test.ts` y `datos-muestra.test.ts`; y en pantalla: «7,83 %», «100.996 t», «≈ 5.611 t por asesor (18)». `resumen_nacional()` con sesión de asesor: `mercado_t 4653177, ventas_t 364322, asesores 18`. |
| CA-2.3 Semáforo nacional 10 / 9,99 / 8 / 7,99 | ✅ | Pruebas existentes + QA con toneladas (`0.1 × mercado` → verde, `0.08 × mercado` → amarillo). |
| CA-2.4 Cesar Defender 0 t verde; Bolívar Atacar rojo | ✅ | Pruebas y pantalla `/supervisor/zonas`. QA: 37.499 t en Cesar → Atacar. |
| CA-2.5 Asesor 100 / 80 / 79,9 y pedido 80 t | ✅ | `asesor.test.ts` + QA (`0.8` → en riesgo, `0.7999` → crítico, `NaN` → sin dato). |
| CA-2.6 Color de cliente | ✅ | `cliente.test.ts` pasa (se verá en pantalla en B4). |
| CA-2.7 Formato es-CO | ✅ | `formato.test.ts`; en pantalla «4.653.177 t», «7,83 %», «78,3 %». |
| Sin cifras fijas | ✅ | `grep` de 364322 / 4653177 / 100996 / 5611 / 465318 en `src` (sin pruebas): solo aparecen en comentarios. |

## B3 · Criterios (pasos 1–3 de la demo)

| Criterio | Resultado | Evidencia |
|---|---|---|
| CA-3.1 KPI nacional (demo paso 1) | ✅ | `/supervisor`: «Rojo», «PARTICIPACIÓN ACTUAL 7,83 %», «Meta: 10,00 %», «Avance hacia la meta 78,3 %», «Mercado total 4.653.177 t», «Ventas Ultracem 364.322 t», «Meta (10 %) 465.318 t», «Oportunidad (faltante) 100.996 t · ≈ 5.611 t por asesor (18)». Las tres preguntas: dónde (Bolívar 42.000 t), quién (Carlos Pérez, 56 %, 11.432 t), qué hoy (sin tareas aún, estado vacío claro). |
| CA-3.2 18 asesores ordenados; ranking por brecha | ✅ | 18 filas; primero Carlos Pérez 56 % Crítico, luego Miguel 57 %, Andrea 58 %, Felipe 60 %, Diana 82 %…; conteo «Cumple 11 · En riesgo 3 · Crítico 4». «Ranking por brecha» (`?orden=brecha`): Carlos 11.432, Andrea 10.392, Miguel 10.215, Felipe 9.897, Jorge 4.488. Mención «Natalia Herrera llegó al nivel Asesor élite». Umbrales correctos: 82 % en riesgo, 101 % cumple, 60 % crítico. |
| CA-3.3 Departamentos por oportunidad (demo paso 2) | ✅ | `/supervisor/zonas`: Bolívar 42.000 (Atacar, 15 %/25 %, Rojo), Atlántico 26.000 («por confirmar», Atacar, 20 %, Amarillo), Córdoba 18.000 (Atacar, Rojo), Cesar 0 (Defender, Verde), Sucre 0 (Defender), Magdalena 0 (Defender, 28 %). Mercado, venta, clientes activos/por recuperar/potenciales y municipios con compra/sin cobertura. Nota «Resto del país… mercado 2.993.177 t, venta 30.522 t» explica que la tabla no suma el total nacional. |
| CA-3.4 Municipios de Bolívar (demo paso 2) | ✅ | `/supervisor/zonas/BOL`: 8 municipios, 4 con compra, 4 sin compra, cobertura 50 % (meta 80 %), alerta «Cartagena concentra el 72 % del mercado de Bolívar (más del 65 %)». Orden: Arjona, El Carmen de Bolívar, San Juan Nepomuceno, Mompox (sin compra) → María La Baja, Magangué (volumen en caída) → Cartagena, Turbaco (participación baja). `/supervisor/zonas/ZZZ` → «No encontramos esta zona». |
| CA-3.5 Editar meta y recalcular (demo paso 3) | ✅ | `/supervisor/metas`, Carlos 23,56 → 18,56: la vista previa muestra «meta 20.463 t · cumplimiento 71 %»; «Guardar y recalcular» → «Guardando…» → «Meta guardada. El avance ya está recalculado.»; sin recargar, la tarjeta pasa a «Meta 20.463 t · 71 %». En `/supervisor` Carlos baja al puesto 4 (71 %, brecha 5.919). «Cambios recientes»: «Carlos Pérez: Participación objetivo de 23,56 % a 18,56 %». BD: fila nueva en `metas_historial` (0.2356 → 0.1856, `cambiado_por` = admin). Con la sesión de Carlos, `/asesor/A02` muestra «14.544 t de 20.463 t · 71 %». Revertido a 23,56 % desde la UI a 375 px (25.976 t, 56 %). |
| CA-3.6 Validación cliente y servidor | ✅ | En el navegador: `0`, `150`, `100,01` → «Debe estar entre 0,1 % y 100 %.»; `12,345` → «Usa máximo 2 decimales.»; `abc`, `-5` → «Escribe un número, por ejemplo 23,5.»; vacío → «Escribe la participación objetivo.»; clientes `0`, `501` → «Debe estar entre 1 y 500.»; `2,5`, `-3` → «Escribe un número entero, sin decimales.»; vacío → «Escribe los clientes objetivo.» (`aria-invalid=true` en el campo). Envío directo al servidor (POST multipart a la acción, sin validación del navegador): mismos mensajes y «Revisa los campos marcados»; código `Z99; drop` → «Asesor no válido». Acción invocada con la sesión de Carlos (cabecera `Next-Action`) → «Solo el supervisor puede cambiar metas…». BD sin cambios (A05 sigue en 0.2375). Con la sesión del admin, `update` directo con la anon key → 0 filas (sin políticas de escritura). |
| CA-3.7 Funcionalidad buena en Vercel, sin datos quemados, títulos y unidades | ⚠️ parcial | En local contra la BD real: ✅ (el cambio de meta en la BD se refleja en panel, metas y vista del asesor; no hay cifras fijas). Cada tabla tiene título, unidades (t, %) y frase de ayuda. **No verificable en Vercel**: producción sigue en B0 (`/api/health` = 0.1.0, sin rutas de B1–B3 en `main`). No se cambió una venta en producción por la regla de no modificar datos. |
| CA-3.8 360 px: tarjetas sin desplazamiento horizontal | ✅ | 360 y 375 px: `/supervisor`, `/supervisor/zonas`, `/supervisor/zonas/BOL`, `/supervisor/metas` con `scrollWidth = ancho`, 0 tablas visibles (tarjetas), pestañas «Panel del equipo · Zonas · Metas» arriba y «Salir». |
| Estados carga / vacío / error | ✅ / ⚠️ | Carga: «Cargando el panel del equipo…» y «Cargando tu información…» con esqueletos (visto). Vacío: «Aún no hay tareas del día…», «No encontramos esta zona», «No encontramos este asesor» (visto); «Aún no hay asesores ni ventas…» y error con «Reintentar» (`supervisor/error.tsx`, ramas `estado === "error"`) solo por revisión de código: no se pudo forzar un fallo de BD sin tocar producción. |
| Se entiende sin explicación | ✅ | Textos de ayuda bajo cada tabla, leyendas de semáforo con icono + palabra, vista previa de la meta antes de guardar. |

## Seguridad

| Comprobación | Resultado | Evidencia |
|---|---|---|
| `.env*` en `.gitignore`; nunca versionado | ✅ | `.gitignore` tiene `.env*` y `!.env.example`; `git log --all --name-only` solo muestra `.env.example`. |
| Llaves en el repo y el historial | ✅ | `git grep` en todas las revisiones de `eyJ…`, `AIza…`, `sb_secret_…`, `sk-…`: solo un falso positivo (hash `integrity` de `package-lock.json`). `git log -p` con `PASSWORD|SECRET|KEY|TOKEN=`: solo `process.env.SEED_DEMO_PASSWORD`. Búsqueda de los **valores** reales de `.env.local` (sin imprimirlos) en el historial y en archivos versionados: 0 coincidencias. |
| Secretos en el bundle del navegador | ✅ | Valores de `SUPABASE_SERVICE_ROLE_KEY` y `SEED_DEMO_PASSWORD` en `.next/static` (36 archivos): 0. `GEMINI_API_KEY` vacía aún. `/api/health` solo devuelve booleanos. |
| `service_role` solo en servidor | ✅ | `src/lib/supabase/admin.ts` (server-only) y la acción `guardarMeta`, que valida sesión y rol antes de escribir. |

## Reglas de producto

| Comprobación | Resultado | Evidencia |
|---|---|---|
| La vista del asesor no compara con compañeros | ✅ | `/asesor/A02` con sesión de Carlos: solo su avance, su faltante y el aporte esperado 5.611 t; ningún nombre de otro asesor, ranking ni podio. «Ranking por brecha» solo existe en `/supervisor`. |
| Mensajes sin regaño | ✅ | «Te faltan 5.919 t. Puedes llegar sumando 16 clientes…»; estados con palabra neutra. |
| IA no inventa datos | n/a | La IA llega en B5. |

## Comparación con los defectos de la otra app (`QA_ultracem-mvp-vercel.md`)

| Defecto allí | Aquí |
|---|---|
| D1 datos quemados, sin BD | ✅ No se repite: todo sale de Supabase con la sesión del usuario (RLS) y el cambio de meta persiste. |
| D2 faltan pasos 2 y 3 | ✅ No se repite: municipios, Atacar/Defender y edición de metas con recálculo. |
| D3 KPI y cifras incorrectas | ✅ No se repite: 7,83 %, 4.653.177 t, 100.996 t, 5.611 t, 18 asesores. |
| D4 ranking en la vista del vendedor | ✅ No se repite. |
| D5 premios canjeables | ✅ No se repite (sin catálogo; `grep` de premio/canje/COP vacío). |
| D6 semáforos con umbrales equivocados | ✅ No se repite (82 % en riesgo, 60 % crítico, 20/25 amarillo). |
| D7 login decorativo, rol no respetado | ✅ No se repite (Supabase Auth, guardas en servidor, RLS). |
| D8–D10, D12 (tarea, IA, niveles, pedido sin t) | n/a hasta B5–B6. |
| D11 fechas 2024 | ✅ No se repite («ene–jul 2026», fechas de cambios 20/10/2026). |
| D13 cifras incoherentes | ✅ Cuadran: metas del equipo vendido 333.800 t + resto del país 30.522 t = 364.322 t. |
| D14 nombre | ✅ «Ultracem \| Asesores · v0.1.0». |
| D15 datos sin sustento | ✅ No hay cuotas de competidores ni mercados inventados. |

## Defectos

No hay defectos bloqueantes ni mayores.

**D1 · Menor · Desplazamiento horizontal de toda la página entre ~768 y ~1.200 px en el panel del equipo (B3)**
- Pasos: entrar como supervisor, ancho 1024 px, abrir `/supervisor`.
- Esperado: la tabla de asesores se desplaza dentro de su contenedor y la página no. Obtenido: `document.documentElement.scrollWidth = 1153` con ventana de 1024; `window.scrollTo(300,0)` desplaza 144 px. A 1280 px y por debajo de 768 px no ocurre.
- Causa: el `<span className="sr-only">Acciones</span>` de la última cabecera es `position: absolute` y el contenedor `overflow-x-auto` no está posicionado, así que el span se escapa del recorte (aparece a `right = 1153`).
- Archivo probable: `src/app/supervisor/page.tsx` línea ~184 (añadir `relative` al contenedor `hidden overflow-x-auto md:block` o al `<th>`). Revisar el mismo patrón en `zonas/page.tsx` y `zonas/[codigo]/page.tsx` (allí no se vio el desborde).

**D2 · Menor · «Cerrar sesión» cierra la sesión del usuario en todos los dispositivos**
- `src/app/acciones/sesion.ts` llama `supabase.auth.signOut()` sin `scope`, y en supabase-js el valor por defecto es `global`: revoca todas las sesiones del mismo usuario. Durante la prueba la sesión del admin se perdió una vez sin que este navegador cerrara sesión (la siguiente navegación fue a `/login`); es coherente con un cierre de sesión del mismo usuario en otro lugar (por ejemplo, otra persona probando con `admin@ultracem.com`), aunque no se pudo reproducir.
- Esperado: salir solo de este dispositivo (`signOut({ scope: "local" })`), sobre todo porque en la demo varias personas usan la misma cuenta de admin.

**D3 · Menor · Saludos contradictorios en la vista del asesor**
- Pasos: abrir `/asesor/A02` a las 21:00 (Bogotá). Obtenido: «Buenas noches, Carlos» y, en la tarjeta de Cemi, «Buenos días. Vamos por la primera consulta.» Esperado: un saludo según la hora. Es contenido del esqueleto de B4/B6; se reporta para que no llegue así a la demo.
- Archivo probable: `src/app/asesor/[codigo]/page.tsx` / `src/components/Cemi.tsx`.

**D4 · Menor · El cambio de meta y su historial no son atómicos**
- `guardarMeta` actualiza `asesores` y después inserta en `metas_historial`; si el insert falla solo se registra en consola y el usuario ve «Meta guardada», quedando un cambio sin rastro (incumple «registra en metas_historial»).
- Esperado: una función SQL / RPC que haga ambas cosas en una transacción, o devolver error si falla el historial. Archivo: `src/app/supervisor/metas/acciones.ts`.

**D5 · Menor · Lectura de ventas del asesor limitada en silencio**
- `cargarDatosAsesor` pide ventas con `.range(0, 4999)`, pero la API de Supabase devuelve como máximo 1.000 filas por petición (límite que el propio `leerTodo` ya respeta paginando). Hoy cada asesor tiene ≤ ~420 filas, así que no falla, pero con más meses o clientes la vista del asesor sumaría menos ventas sin avisar. Archivo: `src/lib/datos/cargar.ts`.

**D6 · Menor · Desempate de municipios sin el potencial constructivo**
- En Bolívar, San Juan Nepomuceno (potencial Bajo) aparece antes que Mompox (Medio) con la misma oportunidad de 1.050 t. El §4.8 pone el potencial constructivo como criterio; hoy solo se usa cuando no aplica otro motivo. Archivo: `src/lib/calculos/municipios.ts` (`ordenarPorPrioridad`).

**D7 · Menor · Mensaje impreciso para clientes negativos**
- Clientes objetivo `-3` muestra «Escribe un número entero, sin decimales.». Mejor: «Debe estar entre 1 y 500.». Archivo: `src/lib/validacion/metas.ts`.

## Observaciones (no son defectos)
- En modo desarrollo cada página del supervisor tarda 3–5 s (lee 4.937 ventas y 1.090 clientes por petición). Medir en producción tras fusionar; si pasa de 2–3 s, cachear o agregar en SQL.
- Una participación de 9,995 % se mostraría «10,00 %» con semáforo amarillo (redondeo de pantalla frente al corte). No afecta la demo (7,83 %).
- `cambiado_por` se guarda pero «Cambios recientes» no muestra quién hizo el cambio.

## Pendiente para cerrar B3 por completo
1. Fusionar el PR #1 y repetir en `https://ultracem-asesores.vercel.app`: login admin/asesor, pasos 1–3 y un cambio de meta revertido (CA-3.7).
2. Corregir D1 y D2 antes de la demo (son rápidos).
