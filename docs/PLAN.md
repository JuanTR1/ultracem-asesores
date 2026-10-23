# Plan de trabajo · Reto Ultracem «Ultracem | Asesores» (MVP v0)

- Fuentes: `docs/REQUISITOS.md` (principal), `DECISIONES.md` (D-01 a D-19; D-15 login con roles, D-16 nombre, D-17 guía visual), `docs/PRD.txt`, `docs/ENTREGABLES_DIA2.md`.
- Equipo: Luis Arellana y Juan Trujillo. Fecha: 2026-10-20.
- Funcionalidades buenas de hoy (D-07): **F1** panel del administrador (A4 + A1 + A2), **F2** tarea del día con IA, marcarla como hecha y sumar puntos (V3 + V4), **F3** editar metas con recálculo (A5). **RF-S1 (semáforos) es obligatorio hoy.**
- Regla de despliegue: cada bloque se fusiona por PR a `main` y queda visible en la URL de Vercel. Se despliega desde B0, no al final.

## Tabla resumen

| Bloque | Contenido | Prioridad | Estado | Depende de | Estimación |
|---|---|---|---|---|---|
| B0 | Cimientos y despliegue «hola mundo» | Hoy | hecho (desplegado en https://ultracem-asesores.vercel.app) | — | 45 min |
| B1 | Datos + login: esquema Supabase, semilla, inicio de sesión con roles (D-15) | Hoy | aprobado (QA 20-oct, docs/qa/QA_B1-B3.md) | B0 | 60 min |
| B2 | Motor de cálculo + semáforos (RF-S1) | Hoy | aprobado (QA 20-oct, docs/qa/QA_B1-B3.md) | B1 | 60 min |
| B3 | Vista administrador: **F1** (A4, A1, A2) + **F3** (A5) + A3 mínima | Hoy | aprobado con condición: repetir CA-3.7 en Vercel tras fusionar (docs/qa/QA_B1-B3.md) | B2 | 120 min |
| B4 | Vista vendedor: V1 y V2 mínimas | Hoy | aprobado (QA 20-oct, docs/qa/QA_B4-B6.md) | B2 | 45 min |
| B5 | **F2a** Tarea del día con IA + respaldo por reglas (V3) | Hoy | aprobado con condición: configurar GEMINI_API_KEY y CRON_SECRET en Vercel y repetir CA-5.1/5.3/5.6 (docs/qa/QA_B4-B6.md) | B4 | 90 min |
| B6 | **F2b** Puntos, racha, niveles (V4) + recordatorio (V5) + Cemi (V6) | Hoy | aprobado (QA 20-oct, docs/qa/QA_B4-B6.md) | B5 | 60 min |
| B7 | Marca, móvil y estados carga/vacío/error | Hoy | pendiente | B3, B6 | 45 min |
| B8 | Cierre: demo de 6 pasos, PR, `v0.1.0` | Hoy | pendiente | B7 | 30 min |
| B9 | Etapa siguiente (importador, verificación de resultados, etc.) | Siguiente | pendiente | B8 | — |
| B10 | Etapa siguiente: pantallas del diseño fuera del PRD (stock, producto, cotización, pedidos, venta cerrada) | Siguiente | pendiente | B8 | — |
| B11 | Ranking semanal por departamento con premios propuestos (D-25, fuera del PRD) | Extra | aprobado | B6 | — |
| B12 | Interfaz: menú de perfil con Cemi, contador de puntos, estados de cliente con nombre e ícono, bordes de mosaicos (D-26 a D-28) | Extra | aprobado | B11 | — |
| B13 | Supervisor: barra lateral fija, mapa de calor en Zonas, filtro por departamento en Metas y defectos menores de QA B11/B12 (D-29 a D-31) | Extra | listo para QA | B12 | — |
| B14 | Catálogo de puntos: niveles recalibrados, saldo canjeable, canjes del asesor y gestión de premios del supervisor (D-32 a D-36) | Extra | aprobado | B13 | — |
| B15 | Cargas con Cemi: carretilla, trompo y pila de bultos (D-38) | Extra | listo para QA | B14 | — |
| B16 | Animaciones de obra (las 20 de la galería): celebraciones, mixer, cinta, trompo, ladrillos, filtros, lámpara, vacío/error, racha en muro, odómetro del encabezado, camino, podio, columnas, llana, fraguando, botones y casco (D-39) | Extra | listo para QA | B15 | — |
| B21 | Chat con Cemi: botón flotante para asesor y supervisor, consultas con IA, acciones con tarjeta de confirmación, ventas con gráficos, voz, límite diario y modo atajos (D-50) | Extra | listo para QA | B20 | — |
| B26 | Vida en la interfaz: nubes de fondo, sombras, barra inferior animada, pie con Cemi, Cemi asomando, filtro único del catálogo, confeti y cierre del día (D-53) | Extra | listo para QA | B21 | — |
| B27 | Supervisor: filtro por nombre y estado en las listas de asesores (panel y Metas) y botón azul de cambios recientes en Metas (D-54) | Extra | listo para QA | B26 | — |
| B29 | Visitas extra desde «Mis clientes»: hasta 3 al día, 5 pts, solo clientes en riesgo, en seguimiento o potenciales fuera de la tarea de hoy, con reglas antiabuso en la base (D-55) | Extra | listo para QA | B27 | — |

Total estimado para hoy: ≈ 9 h 30 min de trabajo (B3 y B4–B6 pueden ir en paralelo entre los dos integrantes tras B2, lo que baja el tiempo real a ≈ 6 h).

Reparto sugerido tras B2: Luis → B3 (admin). Juan → B4, B5, B6 (vendedor). Ambos → B7 y B8.

---

## B0 · Cimientos
Estado: hecho (producción: https://ultracem-asesores.vercel.app; SQL aplicado y semilla cargada)
Requisitos que cubre: RNF-2, RNF-3, RNF-9, Entregables 1, 4 y 5 (preparación), D-15, D-16, D-17
Depende de: —
Objetivo: tener un proyecto Next.js vacío desplegado en una URL pública de Vercel, sin llaves en git.
Tareas:
- [ ] **[MANUAL EQUIPO]** Crear el repositorio **privado** en GitHub y dar acceso a Luis Arellana y Juan Trujillo.
- [ ] **[MANUAL EQUIPO]** Crear el proyecto en Supabase (capa gratuita) y copiar URL, `anon key` y `service_role key`.
- [ ] **[MANUAL EQUIPO]** Crear la llave de Gemini en Google AI Studio (`GEMINI_API_KEY`).
- [ ] **[MANUAL EQUIPO]** Crear el proyecto en Vercel conectado al repo y cargar las variables de entorno (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`). Las dos últimas **sin** prefijo `NEXT_PUBLIC_`.
- [x] Crear el proyecto base Next.js (App Router, TypeScript, ESLint, Tailwind, `src/`). Next.js 16.4 (D-19).
- [x] `.gitignore` con `.env*` (excepto `.env.example`) y `.env.example` con los nombres de las variables sin valores.
- [x] Página de inicio con la marca (guía visual D-17: Barlow/Barlow Condensed, azul `#0B4A94`, amarillo `#FFC20E`, logo, Cemi en SVG) y el nombre del producto («Ultracem | Asesores», D-16) en un solo archivo de configuración (`src/lib/config.ts`).
- [x] Clientes de Supabase (navegador, servidor, `service_role` solo servidor) y `src/proxy.ts` que refresca la sesión. Sin variables, la app compila y muestra «Falta configurar Supabase».
- [x] Página `/login` (correo + contraseña, Supabase Auth) con validación en cliente y servidor, estados de carga («Entrando…») y error, y aviso si falta Supabase.
- [x] `/api/health` → `{ ok, version, supabaseConfigurado, servicioConfigurado, iaConfigurada }` sin valores secretos.
- [x] Versión `0.1.0` en `package.json`, visible en el pie de página (leída de `package.json`) y en `/api/health`; `CHANGELOG.md` con la entrada 0.1.0. La etiqueta git `v0.1.0` la crea el agente principal cuando el deploy funcione.
- [x] Adelanto de B1: `supabase/migrations/0001_esquema.sql` y `scripts/seed.mjs` escritos y verificados en local (sin ejecutar contra Supabase).
- [x] `README.md` (local, SQL Editor, semilla, variables, Vercel) y `.claude/launch.json` (`npm run dev`, puerto 3000).
- [x] Repositorio git local con rama `main` y commit inicial (sin secretos).
- [ ] Primer push a `main` y comprobar despliegue automático (lo hace el agente principal con aprobación del usuario).
- [x] Definir el flujo: una rama por bloque (`bloque/bN-nombre`) → PR → merge (D-13).
Archivos/áreas previstas: raíz del repo, `.gitignore`, `.env.example`, `src/app/`, `src/lib/config.ts`, `src/lib/supabase/`, `src/proxy.ts`, `src/components/`, `supabase/`, `scripts/`.
Criterios de aceptación (verificables):
- [ ] CA-0.1 Abrir la URL de Vercel en el navegador: se ve la página de inicio con «Ultracem | Asesores» y la versión «v0.1.0» en el pie.
- [ ] CA-0.2 Abrir el repo en GitHub sin sesión (ventana privada): responde 404 (es privado).
- [ ] CA-0.3 En el repo existe `.env.example` sin valores y `.gitignore` contiene `.env*`. Buscar en GitHub «AIza», «eyJ» y «sb_secret»: 0 resultados en archivos y en el historial (`service_role` aparece solo en documentación y nombres de variables, nunca con un valor).
- [ ] CA-0.4 En Vercel → Settings → Environment Variables están las 4 variables; `GEMINI_API_KEY` y `SUPABASE_SERVICE_ROLE_KEY` no empiezan por `NEXT_PUBLIC_`.
- [ ] CA-0.5 Sin variables de entorno, `npm run build` pasa y la página muestra «Falta configurar Supabase»; `/api/health` responde `{"ok":true,"version":"0.1.0","supabaseConfigurado":false,…}`.
- [ ] CA-0.6 En `/login`, enviar el formulario vacío muestra «Escribe tu correo.» y «Escribe tu contraseña.» junto a cada campo; con Supabase configurado y datos incorrectos aparece «Correo o contraseña incorrectos…».
- [ ] CA-0.7 A 375 px no hay desplazamiento horizontal en `/` ni en `/login`.
Estados obligatorios: «Falta configurar Supabase», error de conexión con «Reintentar» en el inicio, carga y error en el login.
Riesgos y notas: los 4 primeros pasos los hace el equipo a mano y bloquean todo lo demás; hacerlos primero. Si se filtra una llave, rotarla de inmediato (no basta con borrar el commit).

**Cómo probarlo (B0)**
1. `npm install` y `npm run build` (debe terminar sin errores, sin `.env.local`).
2. `npm run dev` → abrir `http://localhost:3000` a 375 px y en escritorio: encabezado blanco con logo + «ASESORES», tarjeta azul con Cemi, aviso «Falta configurar Supabase» y pie «Ultracem | Asesores · v0.1.0».
3. `http://localhost:3000/login`: sin variables, el formulario aparece deshabilitado con el aviso. Con un `.env.local` que tenga `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`: enviar vacío → errores por campo; correo mal escrito → «Revisa el correo…»; datos incorrectos → «Correo o contraseña incorrectos…». Tras aplicar el SQL y la semilla (B1), `admin@ultracem.com` con la contraseña `SEED_DEMO_PASSWORD` entra y ve su saludo.
4. `http://localhost:3000/api/health` → JSON con `ok`, `version` y `supabaseConfigurado`, sin valores de llaves.
5. `npm run seed:check` → imprime las cifras (4.653.177 t, 364.322 t, 7,83 %, 100.996 t, 5.611 t, 7 asesores bajo el 100 %) y «OK: las cifras cuadran con el PRD».
6. `git log --stat` y `git grep -nE "eyJ|AIza|sb_secret"` → sin secretos.

## B1 · Datos e inicio de sesión con roles
Estado: aprobado (QA 20-oct-2026, docs/qa/QA_B1-B3.md; defectos menores D2)
Requisitos que cubre: §3 del modelo de datos, RF-0.2, RNF-4, D-01, D-02, **D-15 (login real con roles; reemplaza el selector de usuario RF-0.1)**, D-18
Depende de: B0
Objetivo: tener en Supabase el esquema real y datos de muestra cuyos totales cuadran con el PRD, y entrar con correo y contraseña según el rol.
Tareas:
- [x] Migración SQL `supabase/migrations/0001_esquema.sql` con las tablas: `parametros`, `departamentos`, `municipios`, `asesores`, `asesor_municipios` (D-18), `metas_historial`, `clientes`, `ventas`, `perfiles` (enlazada a `auth.users`, rol `admin`/`asesor`), `tareas_dia`, `tarea_items`, `puntos_eventos`, `niveles`.
- [x] Restricciones: única (`asesor_id`, `fecha`) en `tareas_dia`; única (`tarea_item_id`, `accion`) en `puntos_eventos`; única (`cliente_id`, `periodo`) en `ventas`; `es_muestra default true` en tablas de negocio; checks de rangos (participación 0,1 %–100 %, clientes 1–500).
- [x] RLS en todas las tablas: sin sesión no se lee nada; el asesor solo lee lo suyo; el admin lee todo; sin políticas de escritura (solo el servidor con `service_role`). Función `resumen_nacional()` para el KPI nacional del asesor. Verificado en local con PGlite.
- [x] Script de semilla `scripts/seed.mjs` (determinista, idempotente por upsert) que cumple REQUISITOS §3: mercado 4.653.177 t, ventas ene–jul 364.322 t, 18 asesores repartidos por zona según su mercado (BOL 4, COR 3, ATL 6, MAG 2, CES 2, SUC 1), metas parejas (±30 % de la media), 7 por debajo del 100 % (3 en riesgo, 4 críticos), participaciones de zona del §03, capitales > 65 % (salvo Montería, 55 %), clientes en los 4 estados + potenciales, algunos sin tamaño o sin teléfono, metas ≈ 385.000 t. `npm run seed:check` lo verifica sin conectarse.
- [x] `niveles` (5 niveles de D-08), `parametros` y puntos iniciales (A02 Carlos Pérez en 190 puntos para el paso 6; A09 en nivel élite).
- [x] Usuarios de demo en Supabase Auth: 1 supervisor (`admin@ultracem.com`, rol `admin`) + 18 asesores (`nombre.apellido@ultracem.com`, rol `asesor`), contraseña común desde `SEED_DEMO_PASSWORD`. Se crean con `auth.admin.createUser` y `email_confirm: true`: no sale ningún correo al dominio del cliente.
- [x] **[MANUAL EQUIPO]** Aplicar el SQL en Supabase (SQL Editor) y correr `npm run seed` con `.env.local` (hecho: 18 asesores, 19 usuarios, 1.090 clientes, 4.937 ventas).
- [x] Tras el login, redirigir según el rol: `admin` → `/supervisor`; `asesor` → `/asesor/<código>` (p. ej. `/asesor/A02`). Protección en dos capas: `src/proxy.ts` (sin sesión → `/login`; con sesión, `/login` → inicio) y guardas de servidor en `src/lib/supabase/sesion.ts` (`requerirAdmin`, `requerirAccesoAsesor`) dentro de los layouts, antes del límite de carga, para que la redirección sea HTTP. Un asesor que pide la vista de otro o `/supervisor` vuelve a la suya; el admin abre cualquiera con el aviso «Estás viendo la vista de … como supervisor».
- [x] Cerrar sesión (encabezado del asesor y barra lateral / «Salir» del supervisor) → `/login`.
- [x] Marco del supervisor según el diseño «Panel del equipo»: barra lateral en escritorio y pestañas en móvil (Panel del equipo · Zonas · Metas). En B1 el panel lista los 18 asesores con «Ver su vista»; B3 lo completa.
- [x] Vista del asesor (esqueleto para B4): saludo, tarjeta azul con Cemi y «No encontramos este asesor» si el código no existe.
- [x] Estados: `loading.tsx` con esqueletos en `/supervisor` y `/asesor/[codigo]`, error con «Reintentar» y vacío «Aún no hay asesores».
- [x] Aviso «Datos de muestra» (RF-0.2) visible en las vistas con datos.
Archivos/áreas previstas: `supabase/migrations/`, `scripts/seed.mjs`, `src/lib/supabase/`, `src/app/login/`, rutas protegidas.
Criterios de aceptación (verificables):
- [ ] CA-1.1 En el editor SQL de Supabase: `select sum(mercado_t) from municipios` = 4.653.177 y `select sum(toneladas) from ventas where periodo between '2026-01-01' and '2026-07-01'` = 364.322 (tolerancia ±1 t).
- [ ] CA-1.2 `select count(*) from asesores` = 18; `select count(*) from perfiles where rol='admin'` = 1; `select count(*) from perfiles where rol='asesor'` = 18.
- [ ] CA-1.3 Correr la semilla dos veces seguidas no duplica filas (los conteos de CA-1.2 y de `clientes`/`ventas` no cambian).
- [ ] CA-1.4 Existen clientes con `tamano_estimado_t` nulo y clientes con `telefono` nulo (consulta `count(*) > 0` en ambos casos).
- [ ] CA-1.5 Con la `anon key` y sin sesión, un `select` a `clientes` devuelve 0 filas y un `insert` en `asesores` falla por RLS.
- [ ] CA-1.6 Iniciar sesión como `andrea.molina@ultracem.com`: solo ve su vista; con su sesión, `select` a `clientes` devuelve solo sus clientes. Pedir la URL de la vista de otro asesor → se niega o redirige.
- [ ] CA-1.7 Iniciar sesión como `admin@ultracem.com`: entra a la vista supervisor y puede abrir la vista de cualquier asesor.
- [ ] CA-1.8 Contraseña incorrecta → «Correo o contraseña incorrectos…»; cerrar sesión → vuelve a `/login`.
Estados obligatorios: login con carga («Entrando…»), error y «Falta configurar Supabase»; usuario sin perfil → mensaje claro; vista sin datos → «Aún no hay datos; ejecuta la semilla».
Riesgos y notas: calibrar la semilla para que salgan a la vez 7,83 % nacional y las participaciones del Caribe; por eso hay «otros departamentos» con venta baja atendidos por cuentas nacionales (suposición 2, D-18). Atlántico va con `participacion_por_confirmar = true`. Con D-15 se cierra el riesgo de P-5 (ya no cualquiera puede editar metas: solo el admin, validado en el servidor).

**Cómo probarlo (B1)**
- Local: `.env.local` con las variables de Supabase y `npm run dev` → `http://localhost:3000`. Producción: https://ultracem-asesores.vercel.app (tras fusionar el PR).
- Usuarios: supervisor `admin@ultracem.com`; asesores `nombre.apellido@ultracem.com` (p. ej. `carlos.perez@ultracem.com`, `andrea.molina@ultracem.com`). Contraseña: la de `SEED_DEMO_PASSWORD` (la tiene el equipo; no está en el repo).
1. Sin sesión, abrir `/supervisor` o `/asesor/A02` → lleva a `/login`.
2. En `/login`, enviar vacío → «Escribe tu correo.» / «Escribe tu contraseña.»; contraseña incorrecta → «Correo o contraseña incorrectos…».
3. Entrar como `admin@ultracem.com` → `/supervisor` con «Equipo comercial» y 18 asesores. «Ver su vista» en Jorge Castillo → `/asesor/A05` con el aviso «Estás viendo la vista de Jorge Castillo como supervisor» y «Volver al panel del equipo». `/asesor/Z99` → «No encontramos este asesor».
4. Entrar como `carlos.perez@ultracem.com` → `/asesor/A02` sin aviso de supervisor. Escribir a mano `/asesor/A05` o `/supervisor` → vuelve a `/asesor/A02`.
5. «Cerrar sesión» / «Salir» → `/login`; volver a `/supervisor` → `/login`.
6. RLS (consola o SQL): con la sesión de Carlos, `clientes` devuelve solo sus 51 clientes y `asesores` solo A02; sin sesión, 0 filas; `update` de su meta → 0 filas.
- Verificación hecha en local contra el Supabase real con un script de prueba (23 comprobaciones de redirecciones, roles y RLS: todas OK) y en la vista previa a 375 px y 1280 px (sin desplazamiento horizontal).

## B2 · Motor de cálculo y semáforos
Estado: aprobado (QA 20-oct-2026, docs/qa/QA_B1-B3.md)
Requisitos que cubre: §4.1–§4.5, §4.8, RF-S1, RNF-6 (base), RNF-9
Depende de: B1
Objetivo: tener todas las fórmulas en un módulo de servidor probado contra las cifras del PRD, sin cifras fijas.
Tareas:
- [x] Funciones puras (`src/lib/calculos/participacion.ts`): participación, objetivo_t, oportunidad_t, Atacar/Defender, avance y aporte por asesor.
- [x] Semáforo de participación relativo al objetivo (D-14): verde ≥ objetivo, amarillo ≥ 0,8 × objetivo, rojo por debajo; «sin dato» si no se puede calcular.
- [x] Asesor (`asesor.ts`): meta, cumplimiento, estado Cumple / En riesgo / Crítico, brechas en t y en clientes, pedido promedio y necesario, faltantes por los dos caminos, cobertura.
- [x] Cliente (`cliente.ts`): estado (activo, por recuperar, recuperado, nuevo, potencial) y color (§4.5).
- [x] Municipios (`municipios.ts`): caída de volumen, prioridad §4.8 y alerta de concentración > 65 %.
- [x] `agregados.ts`: arma desde las filas de la BD los resúmenes nacional, por departamento, municipio, asesor y cliente, y los órdenes (por avance, ranking por brecha, por oportunidad). Lo usarán B3 y B4.
- [x] Componentes de semáforo reutilizables (`src/components/Semaforo.tsx`): color + icono + palabra; «Sin dato» en gris.
- [x] Formato es-CO (`src/lib/formato.ts`): miles con punto, decimales con coma, «Sin dato».
- [x] Pruebas unitarias con Vitest (`npm test`): 61 pruebas. La semilla se separó en `scripts/semilla/generar.mjs` (genera) y `scripts/seed.mjs` (carga) para que las pruebas usen exactamente los datos que hay en Supabase.
Archivos/áreas previstas: `src/lib/calculos/`, `src/lib/formato.ts`, `src/components/Semaforo.tsx`, `scripts/semilla/`, `vitest.config.mts`.
Criterios de aceptación (verificables):
- [ ] CA-2.1 Ejecutar las pruebas (`npm test`): todas pasan.
- [ ] CA-2.2 Prueba con datos de la BD de muestra (`datos-muestra.test.ts`, mismo generador que la semilla cargada): participación nacional = **7,83 %**; oportunidad ≈ **100.996 t** (±1 t); aporte por asesor ≈ **5.611 t** (±1 t).
- [ ] CA-2.3 Pruebas de semáforo nacional: 10,00 % → verde; 9,99 % y 8,00 % → amarillo; 7,99 % → rojo.
- [ ] CA-2.4 Pruebas de zona: Cesar 25 % con objetivo 25 % → «Defender», oportunidad 0, verde. Bolívar 15 % con objetivo 25 % → «Atacar», rojo.
- [ ] CA-2.5 Pruebas de asesor: cumplimiento 100 % → Cumple; 80 % → En riesgo; 79,9 % → Crítico. Ejemplo PRD: meta 4.000 t y 50 clientes → pedido necesario 80 t.
- [ ] CA-2.6 Pruebas de color de cliente: base 10 y mes M 10 → verde; M 8 → amarillo; M 7,9 → rojo; sin compra en M → rojo; base 0 con compra en M → verde; potencial → sin color.
- [ ] CA-2.7 `formato(4653177)` → «4.653.177»; `formato(0.0783, "%")` → «7,83 %».
Estados obligatorios: no aplica (lógica). El componente de semáforo acepta «sin dato» y lo muestra en gris con el texto «Sin dato».
Riesgos y notas: es el bloque del que dependen las cifras de la demo; si CA-2.2 falla, se corrige la semilla (B1), no la fórmula.

**Cómo probarlo (B2)**
1. `npm install` y `npm test` → «Test Files 6 passed», «Tests 61 passed».
2. Revisar `src/lib/calculos/participacion.test.ts` (CA-2.2 a CA-2.4 con las cifras del PRD), `asesor.test.ts` (CA-2.5), `cliente.test.ts` (CA-2.6), `src/lib/formato.test.ts` (CA-2.7) y `datos-muestra.test.ts` (los mismos datos que hay en Supabase: 7,83 %, 100.996 t, 5.611 t, 3 en riesgo y 4 críticos, Cesar Defender, Bolívar Atacar con alerta de Cartagena, Atlántico «por confirmar»).
3. `npm run seed:check` sigue en «OK: las cifras cuadran con el PRD» (el generador no cambió sus datos).
4. Para ver un semáforo fallar: cambiar en `participacion.ts` el corte 0,8 por 0,85 → fallan las pruebas de 8,00 %.

## B3 · Vista administrador (F1 + F3 + A3 mínima)
Estado: aprobado con condición (QA 20-oct-2026, docs/qa/QA_B1-B3.md): repetir CA-3.7 en la URL de Vercel tras fusionar; defectos menores D1, D3–D7
Requisitos que cubre: RF-A4, RF-A1, RF-A2 [F1]; RF-A5 [F3]; RF-A3 (mínima); RF-S1; RNF-1; RNF-5
Depende de: B2
Objetivo: el administrador ve el KPI nacional, asesores, departamentos y municipios, y edita metas con recálculo inmediato.
Tareas:
- [x] A4: tarjeta del KPI nacional (mercado, 7,83 %, meta 10 %, oportunidad, avance, faltante) con semáforo; bloque «qué hace hoy el equipo» (tareas generadas, hechas, pendientes).
- [x] A1: tabla de asesores (meta t, venta, cumplimiento, brecha t, activos, nuevos, recuperados, brecha de clientes vs 50) con estado; orden por defecto del más atrasado al más adelantado; orden alternativo «ranking por brecha». Mención de asesores en nivel 5.
- [x] A2: tabla de departamentos (mercado, venta, participación actual y objetivo, faltante t, clientes activos/por recuperar/potenciales, municipios atendidos/sin cobertura), Atacar/Defender, ordenada por oportunidad desc. Etiqueta «por confirmar» en Atlántico.
- [x] A3 mínima: al abrir un departamento, lista de municipios ordenada por prioridad §4.8, cobertura y alerta de concentración.
- [x] A5: formulario por asesor (participación objetivo %, clientes objetivo) con validación en cliente y en servidor; guarda en `asesores`, registra en `metas_historial` y recalcula.
- [x] Tablas que se vuelven tarjetas en < 768 px.
Archivos/áreas previstas: `src/app/supervisor/` (panel `/supervisor` = A4 + A1; `/supervisor/zonas` = A2; `/supervisor/zonas/[codigo]` = A3; `/supervisor/metas` = A5 con `acciones.ts` y `FormularioMeta.tsx`), `src/lib/datos/cargar.ts` (lectura paginada con la sesión, RLS), `src/lib/validacion/metas.ts`, `src/components/ui.tsx`.
Criterios de aceptación (verificables):
- [ ] CA-3.1 (Demo paso 1) Iniciar sesión como supervisor: se ve «Participación actual 7,83 %», «Meta 10,00 %», «Oportunidad (faltante) 100.996 t» con semáforo **rojo** y texto «Rojo», y el mercado 4.653.177 t.
- [ ] CA-3.2 La tabla de asesores tiene 18 filas; la primera es la de menor cumplimiento; ≈ 7 filas muestran «En riesgo» o «Crítico». Cambiar a «Ranking por brecha»: la primera fila es la de mayor brecha en t.
- [ ] CA-3.3 La tabla de departamentos está ordenada por faltante t de mayor a menor; Cesar muestra «Defender» y faltante 0 t; Bolívar muestra «Atacar»; Atlántico muestra la etiqueta «por confirmar».
- [ ] CA-3.4 (Demo paso 2) Abrir Bolívar: se ven municipios con cobertura %, los sin compra arriba y la alerta «Cartagena concentra más del 65 % del mercado».
- [ ] CA-3.5 (Demo paso 3) Editar a un asesor: cambiar participación objetivo de su valor a uno 5 puntos menor y guardar. Sin recargar, su meta t baja y su cumplimiento sube; tras recargar la página el valor persiste; en Supabase hay una fila nueva en `metas_historial` con valor anterior y nuevo. Al abrir la vista de ese vendedor, su meta es la nueva.
- [ ] CA-3.6 Validación: escribir 0 %, 150 %, 12,345 %, «abc» o clientes 0, 501 o 2,5 → aparece un mensaje junto al campo y no se guarda. Enviar el mismo valor inválido directo a la acción de servidor (por ejemplo, desde las herramientas del navegador) → respuesta de error y la BD no cambia.
- [ ] CA-3.7 Funcionalidad buena: todo lo anterior se comprueba en la URL de Vercel (no en local); las cifras cambian si se edita un dato en Supabase (prueba: cambiar una venta y recargar), es decir, nada está escrito a mano; cada tabla tiene título, unidades (t, %) y una frase de ayuda.
- [ ] CA-3.8 En un celular o en las herramientas del navegador a 360 px, las tablas se ven como tarjetas, sin desplazamiento horizontal.
Estados obligatorios: carga (skeleton en KPI y tablas), vacío («Aún no hay asesores/ventas; carga los datos de muestra»), error (mensaje amable + «Reintentar»); en A5, estado «Guardando…» y error de guardado sin perder lo escrito.
Riesgos y notas: es el bloque más grande; si falta tiempo, A3 queda solo con lista y alerta. Solo el rol `admin` puede editar metas: la acción de servidor valida la sesión y el rol antes de escribir con `service_role` (D-15).

**Cómo probarlo (B3)**
- `npm run dev` con `.env.local` (o la URL de Vercel tras fusionar) e iniciar sesión como `admin@ultracem.com`.
1. **Panel del equipo** (`/supervisor`): tarjeta «Oportunidad nacional» con 7,83 %, «Rojo», meta 10,00 %, mercado 4.653.177 t, ventas 364.322 t, meta 465.318 t, oportunidad 100.996 t (≈ 5.611 t por asesor) y avance 78,3 %. Debajo, las tres preguntas (dónde: Bolívar 42.000 t; quién: Carlos Pérez; qué hoy: aún sin tareas, llegan con B5).
2. «Avance por asesor»: 18 filas; la primera es Carlos Pérez (56 %); 11 Cumple, 3 En riesgo, 4 Crítico; mención de Natalia Herrera en nivel élite. «Ranking por brecha» (`/supervisor?orden=brecha`) pone primero la mayor brecha en t.
3. **Zonas** (`/supervisor/zonas`): Bolívar, Atlántico («por confirmar»), Córdoba en «Atacar» (orden por faltante); Cesar, Sucre y Magdalena en «Defender» con faltante 0. Abrir **Bolívar**: 8 municipios, 4 con compra, cobertura 50 %, alerta «Cartagena concentra el 72 %…» y los sin compra arriba (Arjona primero).
4. **Metas** (`/supervisor/metas`, o «Editar meta» en una fila): cambiar Carlos Pérez de 23,56 a 18,56 → la vista previa muestra la nueva meta (20.463 t, 71 %); «Guardar y recalcular» → «Guardando…» y luego «Meta guardada…», sin recargar la meta baja a 20.463 t y el cumplimiento sube a 71 %; en «Cambios recientes» aparece el cambio (también en la tabla `metas_historial`). Abrir su vista (`/asesor/A02`): «14.544 t de 20.463 t · 71 %». Volver a dejar 23,56 al terminar.
5. Validación: `0`, `150`, `12,345`, `abc` en participación o `0`, `501`, `2,5` en clientes → mensaje junto al campo y no se guarda. Envío directo a la acción de servidor (sin la validación del navegador) → mismo mensaje y la BD no cambia; un asesor que la invoque no cambia nada.
6. A 375 px: pestañas arriba, tablas convertidas en tarjetas, sin desplazamiento horizontal.
- Verificado en local contra el Supabase real: navegador (1280 px y 375 px), y scripts de prueba para la acción de servidor (7 envíos inválidos rechazados, BD sin cambios; asesor sin permiso). El cambio de prueba de Carlos se revirtió (quedan 2 filas en `metas_historial`).

### Correcciones del QA de B1–B3 (en la rama `bloque/b4-asesor`)
- D1: el panel ya no se desplaza a lo ancho entre 768 y 1.200 px (contenedores de tabla con `relative`).
- D2: «Cerrar sesión» cierra solo este dispositivo (`signOut({ scope: "local" })`).
- D3: Cemi «Descansando» dice «Vamos por la primera visita del día.» y el saludo depende de la hora de Bogotá; ya no se contradicen.
- D4: cambio de meta + `metas_historial` en una transacción con la función `guardar_meta_asesor` (**migración `supabase/migrations/0002_guardar_meta_atomica.sql`, hay que correrla en el SQL Editor**). Mientras no se aplique, la app usa un respaldo que deshace el cambio si falla el historial y nunca informa éxito sin registro.
- D5: ventas del asesor paginadas de 1.000 en 1.000 (y por lotes de clientes).
- D6: en empate de prioridad, primero el potencial constructivo más alto (Mompox antes que San Juan Nepomuceno).
- D7: clientes o participación negativos → «Debe estar entre …».

## B4 · Vista vendedor: avance y clientes por color
Estado: aprobado (QA 20-oct, docs/qa/QA_B4-B6.md)
Requisitos que cubre: RF-V1 (mínima), RF-V2 (mínima, color obligatorio), RF-S1, RNF-5
Depende de: B2
Objetivo: el vendedor ve cuánto le falta, su aporte a la meta de Ultracem y sus clientes por color.
Tareas:
- [x] V1: meta, ventas, cumplimiento con estado, clientes activos/nuevos/recuperados, pedido promedio, faltante por los dos caminos (§4.3).
- [x] Mensaje de aporte calculado desde la BD (texto de RF-V1), tono cercano.
- [x] V2: lista de clientes con color + texto, filtro por color (Verde, Amarillo, Rojo, Potencial), detalle con datos básicos e historial ene–jul.
- [x] Sin rankings ni comparación con compañeros.
Archivos/áreas previstas: `src/app/asesor/[codigo]/` (layout con guarda, encabezado, aviso de supervisor y barra inferior; `page.tsx` Inicio con «Mi avance»; `clientes/page.tsx` V2), `src/components/asesor/Piezas.tsx`, `src/components/NavAsesor.tsx`, `src/lib/datos/cargar.ts` (`cargarDatosAsesorCon`, ventas paginadas de 1.000 en 1.000).
Criterios de aceptación (verificables):
- [ ] CA-4.1 (Demo paso 4) Iniciar sesión como un asesor (o, como supervisor, abrir su vista): se ve su meta en t, su venta, su estado y «Te faltan N clientes con tu pedido promedio actual o X t más por cliente».
- [ ] CA-4.2 Se ve el mensaje «Ultracem participa con el 7,83 % del mercado… se generan unas 101 mil toneladas adicionales. Tu aporte esperado es de 5.611 toneladas», con cifras iguales a las de la vista del administrador.
- [ ] CA-4.3 Filtrar por «Rojo»: solo quedan clientes rojos y cada uno muestra el texto «Rojo», no solo el color. Abrir uno: se ve su historial de 7 meses; si falta el teléfono se lee «Sin dato».
- [ ] CA-4.4 Buscar en la vista del vendedor los nombres de otros asesores o la palabra «ranking»: no aparecen.
- [ ] CA-4.5 Funcionalidad buena: en la URL de Vercel, títulos y unidades claros, y un asesor sin clientes (crear uno de prueba o filtrar uno vacío) muestra el estado vacío.
Estados obligatorios: carga, vacío («Aún no tienes clientes asignados» / «No hay clientes con este color»), error con «Reintentar»; id de asesor inexistente → «No encontramos este asesor» y enlace al inicio.
Riesgos y notas: versión mínima; no pulir más allá de lo que pide la demo.

**Cómo probarlo (B4)**
- `npm run dev` con `.env.local`; entrar como un asesor (p. ej. `andrea.molina@ultracem.com`) o, como supervisor, «Ver su vista». Barra inferior en el celular: Inicio · Clientes · Tarea · Logros (en escritorio, barra bajo el encabezado).
1. **Inicio** (`/asesor/A01`): «Mi avance · ene–jul 2026» con estado (p. ej. «Crítico»), «14.346 t de 24.738 t · 58 %», clientes activos/nuevos/recuperados contra su objetivo, pedido promedio y necesario, cobertura, «Te faltan 10.392 t. Puedes llegar sumando N clientes con tu pedido promedio actual, o con X t más por cliente…» y «Ultracem participa con el 7,83 % del mercado… unas 101 mil toneladas adicionales. Tu aporte esperado es de 5.611 toneladas».
2. **Clientes** (`/asesor/A01/clientes`): pastillas Todos / Rojo / Amarillo / Verde / Potencial con conteo. «Rojo» (`?color=rojo`) deja solo clientes con la insignia «Rojo» (icono + palabra). Tocar uno: explicación del color, este mes frente al promedio de los 3 anteriores, teléfono / dirección («Sin dato» si faltan) e historial ene–jul en barras con t por mes. Un filtro sin clientes muestra «No hay clientes con este color».
3. Sin ranking ni nombres de otros asesores en ninguna pantalla del asesor; pedir `/asesor/A05/clientes` con la sesión de Andrea → vuelve a `/asesor/A01`.
4. 375 px y 1280 px sin desplazamiento horizontal.
- Verificado en local contra Supabase real (navegador a 375 y 1280 px; script de prueba: rutas 200, redirección 307 al pedir otro asesor, sin «ranking» ni nombres ajenos).


## B5 · Tarea del día con IA (F2, parte 1)
Estado: aprobado con condición: configurar GEMINI_API_KEY y CRON_SECRET en Vercel y repetir CA-5.1/5.3/5.6 en producción (docs/qa/QA_B4-B6.md)
Requisitos que cubre: RF-V3 [F2], RNF-3, RNF-6, RNF-7, D-04, D-05
Depende de: B4
Objetivo: cada vendedor recibe hasta 5 clientes sugeridos con una razón por cliente, generados por Gemini y con respaldo por reglas.
Tareas:
- [x] Servicio de servidor que arma el contexto del asesor solo desde la BD (clientes, estados, colores, municipios sin compra, datos faltantes).
- [x] Llamada a Gemini Flash con salida JSON, límite de 10 s, y validación del esquema: `cliente_id` existentes y del asesor, ≤ 5 ítems, `tipo_accion` válido, razón de una frase.
- [x] Motor de reglas de respaldo (recuperar → nuevos/potenciales → municipios sin compra → subir pedido) con razones por plantilla; etiqueta «Sugerencia automática».
- [x] Guardar en `tareas_dia` + `tarea_items`; si ya existe la del día (America/Bogota), reutilizarla.
- [x] Cron diario de Vercel que pregenera las tareas de los 18 asesores; generación al abrir la vista si falta.
- [x] Generar además los textos de ánimo y recordatorio (se usan en B6).
- [x] UI: lista de sugerencias con cliente, tipo de acción y razón.
Archivos/áreas previstas: `src/lib/tarea/` (`reglas.ts`, `ia.ts`, `contexto.ts`, `servicio.ts`, pruebas en `tarea.test.ts`), `src/app/api/cron/tareas/route.ts`, `vercel.json` (cron diario 10:00 UTC = 5:00 Bogotá), `src/app/asesor/[codigo]/tarea/page.tsx`. Variables nuevas: `CRON_SECRET` (obligatoria para el cron) y `GEMINI_MODEL` (opcional).
Criterios de aceptación (verificables):
- [ ] CA-5.1 (Demo paso 5) Abrir un vendedor: se ven entre 1 y 5 sugerencias, cada una con nombre de cliente, acción y una frase de razón; la tarea indica origen «IA» o «Sugerencia automática».
- [ ] CA-5.2 Recargar la página: las mismas sugerencias (misma tarea, en Supabase hay una sola fila en `tareas_dia` para ese asesor y fecha).
- [ ] CA-5.3 Respaldo: en Vercel poner un valor inválido en `GEMINI_API_KEY`, redesplegar, borrar la tarea del día de un asesor y abrir su vista → aparece una tarea con la etiqueta «Sugerencia automática», sin error en pantalla. Restaurar la llave después.
- [ ] CA-5.4 No inventa: todos los `cliente_id` de `tarea_items` existen en `clientes` y pertenecen al asesor (consulta SQL con 0 filas huérfanas); en un cliente sin tamaño la razón dice «sin dato de tamaño» o equivalente, nunca una cifra.
- [ ] CA-5.5 Seguridad: en el navegador (pestaña Red y código fuente) no aparece la llave de Gemini ni llamadas a `generativelanguage.googleapis.com`.
- [ ] CA-5.6 Cron: en Vercel → Cron Jobs aparece la tarea diaria; ejecutarla a mano crea 18 filas en `tareas_dia` para hoy.
- [ ] CA-5.7 Funcionalidad buena: probado en la URL de Vercel; título «Tu tarea de hoy» y una frase de ayuda que explica qué hacer.
Estados obligatorios: carga («Preparando tu tarea del día…», puede tardar hasta 10 s), vacío (asesor sin clientes elegibles: «Hoy no hay sugerencias; revisa tus clientes por color»), error (falla de BD: mensaje + «Reintentar»; la falla de la IA no es un error visible, se usa el respaldo).
Riesgos y notas: límites de la capa gratuita de Gemini; por eso se pregenera. Proteger la ruta del cron con el secreto de cron de Vercel.

**Cómo probarlo (B5)**
1. Entrar como asesor y abrir **Tarea** (`/asesor/<código>/tarea`): «Tu tarea de hoy», frase de ayuda, etiqueta «Sugerencia automática» (sin `GEMINI_API_KEY`) o «Sugerida con IA», y entre 1 y 5 clientes con su acción (Recuperar / Cliente nuevo / Municipio sin compra / Subir pedido) y una frase de razón con datos reales (p. ej. «Compraba unas 63 t al mes y no compra desde abril…»).
2. Recargar: mismas sugerencias. SQL: `select asesor_id, fecha, count(*) from tareas_dia group by 1,2 having count(*) > 1` → 0 filas.
3. No inventa: `select count(*) from tarea_items ti join tareas_dia t on t.id = ti.tarea_id join clientes c on c.id = ti.cliente_id where c.asesor_id is distinct from t.asesor_id` → 0. Un potencial sin tamaño dice «no tenemos dato de su tamaño, confírmalo en la visita».
4. Respaldo: sin `GEMINI_API_KEY` (como hoy) o con una llave inválida, la tarea sale por reglas sin error en pantalla. La llamada a Gemini va solo en el servidor (cabecera `x-goog-api-key`, nunca en la URL ni en el navegador).
5. Cron: con `CRON_SECRET` en Vercel, `curl -H "Authorization: Bearer $CRON_SECRET" https://<app>/api/cron/tareas` → `{"ok":true,"creadasOExistentes":18,…}`; sin el secreto → 401.
6. `npm test`: `tarea.test.ts` (reglas con los datos de la semilla y validación de la respuesta de la IA: ids ajenos, > 5, repetidos, tipo inválido, cifras inventadas, cifra para cliente sin tamaño, ranking → rechazados; sin llave no se llama; error HTTP / JSON roto / tiempo agotado → null).
- Verificado en local contra Supabase real: A01 con 5 sugerencias por reglas, una sola fila en `tareas_dia`, 0 sugerencias huérfanas. La IA real no se probó (la llave está vacía); su lógica se probó con respuestas simuladas.


## B6 · Gamificación: puntos, racha, niveles, recordatorio y Cemi (F2, parte 2)
Estado: aprobado (QA 20-oct, docs/qa/QA_B4-B6.md)
Requisitos que cubre: RF-V4 [F2], RF-V5 (mínima), RF-V6, §4.6, §4.7, D-08, D-09
Depende de: B5
Objetivo: marcar sugerencias como hechas suma puntos una sola vez y se refleja en racha, nivel, recordatorio y estado de Cemi.
Tareas:
- [x] Botón «Marcar como hecha» con resultado opcional (recuperé, cliente nuevo, subió el pedido, primer pedido en el municipio).
- [x] Acción de servidor: actualiza `tarea_items` y registra `puntos_eventos` (10 + extra), idempotente por restricción única.
- [x] Total de puntos, racha (lun–vie, sábado suma y no rompe, domingo no cuenta) y camino de 5 niveles con premio simbólico y «te faltan N puntos para …».
- [x] V5: si hay sugerencias pendientes, cambio de color de la tarjeta (sin usar rojo/amarillo/verde de semáforo) y mensaje guardado o plantilla, sin regaño ni comparación.
- [x] V6: Cemi en el estado del día (§4.7), con su mensaje (arte según el manual de marca, B7).
Archivos/áreas previstas: `src/app/asesor/[codigo]/acciones.ts` (`marcarSugerencia`), `src/lib/calculos/gamificacion.ts` (+ pruebas), `src/lib/datos/vista-asesor.ts`, `src/components/asesor/ListaTarea.tsx` y `Piezas.tsx` (Cemi, recordatorio, mosaicos, camino de niveles), `src/app/asesor/[codigo]/logros/page.tsx`.
Criterios de aceptación (verificables):
- [ ] CA-6.1 (Demo paso 6) Con un asesor de 190 puntos (preparado en la semilla), marcar una sugerencia como hecha con resultado «cliente nuevo»: los puntos suben de 190 a 250 sin recargar, el camino de niveles pasa de «Asesor en formación» a «Asesor junior» y se ve el premio «Primeros pasos».
- [ ] CA-6.2 Idempotencia: hacer doble clic rápido o reenviar la acción → el total sube solo una vez; en `puntos_eventos` no hay filas duplicadas para ese `tarea_item_id`.
- [ ] CA-6.3 Racha: pruebas unitarias con fechas: vie con actividad + sáb sin actividad + lun con actividad = racha 2 (no se rompe); vie + sáb + lun con actividad = 3; vie con actividad + lun sin actividad (pasado el lunes) = 0.
- [ ] CA-6.4 Cemi: 0 de 5 hechas → «Descansando»; 1 de 5 → «Atento»; 2 de 5 → «Contento»; 4 de 5 → «Feliz»; 5 de 5 → «¡Meta cumplida!» con su mensaje. Nunca aparece un estado triste.
- [ ] CA-6.5 Con sugerencias pendientes se ve el recordatorio en un color distinto y un mensaje amable; al completar todas, desaparece. El texto no contiene nombres de otros asesores.
- [ ] CA-6.6 Validación: enviar al servidor un `tarea_item_id` de otro asesor o un resultado no permitido → error y sin cambios en la BD.
- [ ] CA-6.7 Funcionalidad buena: probado en la URL de Vercel; tras recargar, puntos, racha y nivel persisten (vienen de la BD).
Estados obligatorios: carga del botón («Guardando…», deshabilitado), vacío (0 puntos: «Marca tu primera sugerencia para sumar 10 puntos»), error al marcar (mensaje + «Reintentar», la sugerencia sigue pendiente).
Riesgos y notas: los resultados extra los declara el vendedor (ver P-4). La semilla debe dejar a un asesor de demo cerca de subir de nivel.

**Cómo probarlo (B6)**
1. **Demo paso 6** con Carlos Pérez (`carlos.perez@ultracem.com`, 190 puntos de la semilla; no se usó en las pruebas para conservarlo): Tarea → elegir «Cliente nuevo +50» → «Marcar como hecha · +60 pts» → «Guardando…» → «+60 puntos. ¡Subiste a Asesor junior! Ganaste: Insignia «Primeros pasos».». Sin recargar: Inicio y Logros muestran 250 puntos, «Nivel 2 · Asesor junior» y el camino con «Estás aquí» en Asesor junior.
2. Idempotencia: doble clic o reenviar → suma una sola vez; `puntos_eventos` sin duplicados por `tarea_item_id` (restricción única + paso «pendiente → hecha» condicionado).
3. Racha (`gamificacion.test.ts`): vie + lun = 2; vie + sáb + lun = 3; vie y lunes sin actividad (ya martes) = 0; hoy sin actividad no rompe.
4. Cemi: 0/5 Descansando · 1/5 Atento · 2/5 Contento · 4/5 Feliz · 5/5 ¡Meta cumplida! (salta, respeta `prefers-reduced-motion`). Nunca triste.
5. Recordatorio (tarjeta amarilla de marca, no de semáforo) mientras haya pendientes, con el siguiente cliente; desaparece al completar todo.
6. Validación en servidor: resultado no permitido → «Ese resultado no está permitido.»; ítem de otro asesor → «Esta sugerencia no es tuya.»; solo las de hoy; el supervisor ve la tarea pero no puede marcar («Solo el asesor puede marcar sus sugerencias»).
7. Logros (`/asesor/<código>/logros`): puntos, racha («La racha cuenta de lunes a viernes; el sábado suma pero no la rompe»), camino de 5 niveles con premio simbólico y «Te faltan N puntos para …», puntos recientes. Con 0 puntos: «Marca tu primera sugerencia para sumar 10 puntos».
- Verificado en local contra Supabase real con Andrea Molina (A01): en el navegador «Cliente nuevo» → +60 (120 → 180) y un doble clic sumó una sola vez; con el script: resultado inválido, ítem ajeno (A05) y supervisor rechazados, doble envío simultáneo +40 una sola vez. Andrea quedó con 3 sugerencias hechas hoy y 260 puntos (datos de prueba de hoy).


### Correcciones del QA de B4–B6 (rama `bloque/b7-pulido`)
- N1: clientes objetivo «1.000» ya no se guarda como 1: el punto es separador de miles (es-CO) → «Debe estar entre 1 y 500.»; «1.0», «1,0» → «Escribe un número entero, sin decimales.» (pruebas en `metas.test.ts`).
- N2: si falla «Marcar como hecha», el mensaje trae un botón «Reintentar» que reenvía el mismo ítem y resultado.
- N3: la respuesta de Gemini se rechaza si la acción no corresponde al cliente (p. ej. «recuperar» a un potencial), si cita cualquier cifra (también ≤ 12) que no esté en sus datos y si los mensajes de ánimo/recordatorio citan cifras distintas del número de sugerencias o de los datos de los clientes elegidos.
- N4: si otra petición acaba de crear la tarea y aún guarda sus ítems, se relee (hasta ~3 s) en vez de mostrar «Hoy no hay sugerencias».
- S1: se quitaron las contraseñas literales de `docs/` («[contraseña de demo]»). **Pendiente del usuario:** rotar la contraseña de los 19 usuarios de demo y actualizar `SEED_DEMO_PASSWORD` en el `.env.local` del equipo.
- Cómo probarlo: `npm test` (todas pasan), `/supervisor/metas` con clientes «1.000» → mensaje de rango y la BD no cambia.

## B7 · Marca y pulido
Estado: pendiente
Requisitos que cubre: RNF-1, RNF-8, RNF-9, Entregable 6, criterio «se entiende sola» y estados en todas las vistas
Depende de: B3, B6
Objetivo: aplicar el manual de marca y dejar todas las vistas usables en el celular con sus estados.
Tareas:
- [ ] Aplicar la guía visual del diseño «Ultracem Asesores» (D-17; los tokens ya están en `src/app/globals.css` desde B0) y, donde no choque, el manual **`docs/diseno/MANUAL_MARCA.md`**: tono, Cemi y sus 5 estados, estados vacío/carga/error.
- [ ] Tokens de color: azul `#0B4A94` principal, amarillo `#FFC20E` como acento; verde/amarillo/rojo solo en semáforos.
- [ ] Revisar a 360 px las vistas de inicio, administrador y vendedor.
- [ ] Revisar que cada vista tenga carga, vacío y error, y que cada sección tenga título, unidades y frase de ayuda.
- [ ] Revisar formato es-CO en todas las cifras.
Archivos/áreas previstas: estilos globales/tokens, `public/` (logo, Cemi), todas las vistas.
Criterios de aceptación (verificables):
- [ ] CA-7.1 El manual existe en `docs/diseno/MANUAL_MARCA.md` y la app usa sus hex (comparar el color del encabezado con el del manual en las herramientas del navegador).
- [ ] CA-7.2 Fuera de los semáforos no hay verde, amarillo semáforo ni rojo (revisión visual de botones, recordatorio y encabezados).
- [ ] CA-7.3 Cemi aparece con «ULTRACEM» en la franja azul.
- [ ] CA-7.4 A 360 px no hay desplazamiento horizontal en ninguna vista.
- [ ] CA-7.5 Simular red lenta (DevTools «Slow 3G») → se ven skeletons; cortar la red → mensaje de error con «Reintentar» en cada vista.
- [ ] CA-7.6 Ninguna cifra usa coma de miles ni punto decimal (buscar «,000» o «7.83» en pantalla: 0 resultados).
Estados obligatorios: carga / vacío / error en las vistas de inicio, administrador (KPI, asesores, departamentos, municipios, metas) y vendedor (avance, clientes, tarea, puntos).
Riesgos y notas: si el arte de Cemi no está listo, usar el de `docs/diseno/referencias/mascota-cemi-estados.png` como provisional.

## B8 · Cierre
Estado: pendiente
Requisitos que cubre: §5.5 (demo), Entregables 1–5
Depende de: B7
Objetivo: dejar la demo de 6 pasos recorrible sin intervención y los entregables cerrados.
Tareas:
- [ ] Recorrer los 6 pasos de la demo en la URL de Vercel, en celular y en computador.
- [ ] Ejecutar el cron o abrir las vistas antes de la demo para que las tareas del día ya existan.
- [ ] Confirmar que hay al menos un PR fusionado en GitHub (flujo rama → PR → merge).
- [ ] Crear la etiqueta `v0.1.0` sobre el commit desplegado y subirla.
- [ ] Actualizar `DECISIONES.md` con lo que cambie tras las respuestas de «Preguntas abiertas».
- [ ] README corto: URL, cómo correr la semilla, variables de entorno (sin valores).
Archivos/áreas previstas: `README.md`, `DECISIONES.md`, etiquetas git.
Criterios de aceptación (verificables):
- [ ] CA-8.1 Una persona que no programó recorre los pasos 1 a 6 de §5.5 en la URL sin ayuda y sin errores.
- [ ] CA-8.2 En GitHub → Pull requests → Closed hay ≥ 1 PR con estado «Merged».
- [ ] CA-8.3 En GitHub → Tags aparece `v0.1.0` y apunta al commit desplegado en producción en Vercel.
- [ ] CA-8.4 `DECISIONES.md` tiene ≥ 5 decisiones (hoy tiene 14).
- [ ] CA-8.5 Repetir la búsqueda de llaves de CA-0.3 sobre el historial completo: 0 resultados.
Estados obligatorios: no aplica.
Riesgos y notas: hacer la etiqueta solo cuando la demo pasa; si hay que corregir después, usar `v0.1.1`.

## B9 · Etapa siguiente
Estado: pendiente
Requisitos que cubre: fuera de alcance de hoy (§7) y huecos (§9)
Depende de: B8
Objetivo: lista de trabajo posterior a la entrega de hoy.
Tareas:
- [ ] Importador del archivo real del CRM en lugar de la semilla.
- [ ] A3, V1, V2 y V5 completos (filtros, gráficos, historial ampliado).
- [ ] Nivel 5 de Cemi por «venta grande confirmada» cuando haya umbral y fuente.
- [ ] Verificación de resultados declarados contra datos de ventas.
Archivos/áreas previstas: por definir.
Criterios de aceptación (verificables): se definen al replanificar.
Estados obligatorios: según cada funcionalidad.
Riesgos y notas: depende de las respuestas del cliente en la demo. El login con roles pasó a B1 (D-15).

## B10 · Etapa siguiente: pantallas del diseño fuera del PRD
Estado: pendiente
Requisitos que cubre: ninguno del PRD del MVP; vienen del diseño «Ultracem Asesores» (D-17)
Depende de: B8
Objetivo: dejar registradas las pantallas del diseño del usuario que no entran en el MVP.
Tareas:
- [ ] 2 · Disponibilidad / consulta de stock (`Catalogo.dc.html`).
- [ ] 3 · Detalle de producto (`Producto.dc.html`).
- [ ] 4 · Cotización (`Cotizacion.dc.html`).
- [ ] 5 · Pedidos y seguimiento (`Seguimiento.dc.html`).
- [ ] 7 · Venta cerrada (`Carrito.dc.html`).
Archivos/áreas previstas: por definir (necesitan datos de inventario, precios y pedidos que hoy no existen).
Criterios de aceptación (verificables): se definen al replanificar.
Estados obligatorios: según cada pantalla.
Riesgos y notas: el diseño está en `docs/diseno/referencia-ultracem-asesores/project/`. La barra de navegación del MVP solo muestra Inicio · Clientes · Tarea · Logros.

---

## B11 · Ranking semanal por departamento (rama `bloque/b10-ranking`)
Estado: aprobado (QA 21-oct-2026, docs/qa/QA_B11-ranking.md; defectos menores D1–D3)
Requisitos que cubre: petición del usuario fuera del PRD (D-25); respeta RNF-5 (la vista del asesor no lo compara con compañeros).
Depende de: B6
Objetivo: un ranking semanal por departamento (lunes a sábado, hora de Bogotá) por tareas realizadas, con premios propuestos para el top 3.
Tareas:
- [x] Cálculo puro `src/lib/calculos/ranking.ts`: semana lunes 00:00–sábado 23:59:59 de Bogotá (el domingo no cuenta), tareas realizadas = sugerencias con `estado = 'hecha'` y `hecha_en` dentro de la semana (preparado para sumar «actividades extra» como otra fuente), desempate por puntos de la semana y luego por quien completó antes su última tarea, ranking solo en departamentos con ≥ 3 asesores, premios del top 3, reglas para asignar.
- [x] Lectura en el servidor `src/lib/datos/ranking.ts` (cliente de servicio): ranking completo solo para el supervisor; al asesor solo le llega su posición (`posicionDeAsesor`) y sus premios.
- [x] Supervisor: pestaña «Ranking» (`/supervisor/ranking?semana=AAAA-MM-DD`) con selector de semana (actual y 8 anteriores), una tarjeta por departamento válido con puesto, asesor, tareas y puntos de la semana, top 3 destacado con su premio, lista «Sin ranking esta semana (menos de 3 asesores)». En semanas cerradas: «Asignar premio» → asignado → «Marcar entregado» (con fecha). Semana en curso: provisional, sin premios.
- [x] Acciones de servidor (`src/app/supervisor/ranking/acciones.ts`): solo admin, solo semanas cerradas, top 3 de un departamento con ranking; el asesor premiado sale del recálculo del servidor, no del formulario.
- [x] Asesor: tarjeta en Logros («Ranking semanal · {Departamento}: vas n.º · k tareas esta semana») y resumen en Inicio; si su departamento no tiene ranking, un texto amable; «¡Ganaste un premio!» con el premio y su estado.
- [x] Migración `supabase/migrations/0003_ranking.sql` (tabla `premios_semanales`, RLS: el asesor lee los suyos, el admin todos, sin escrituras desde el cliente). Probada en PGlite. **Pendiente: correrla en el SQL Editor de Supabase.** Sin ella, el ranking se ve y «Asignar premio» queda deshabilitado con un aviso.
- [x] Aviso «Premios propuestos · pendientes de aprobación de Ultracem».
Criterios de aceptación (verificables):
- [ ] CA-11.1 `npm test`: pruebas de `ranking.test.ts` (límites de semana en Bogotá: domingo, sábado 23:59, cambio de mes y de año; desempates; departamentos con < 3 asesores; lo que recibe el asesor; asignar solo admin y solo semanas cerradas).
- [ ] CA-11.2 Como supervisor, `/supervisor/ranking`: Atlántico, Bolívar y Córdoba con ranking; Cesar, Magdalena y Sucre en «Sin ranking esta semana»; la semana en curso dice «Provisional».
- [ ] CA-11.3 Semana anterior (cerrada) tras aplicar 0003: «Asignar premio» en el 1.º de Bolívar → «Asignado» → «Marcar entregado» → «Entregado el …». Sin la migración: botones deshabilitados y aviso de la migración.
- [ ] CA-11.4 Como asesor (p. ej. Andrea Molina), Logros e Inicio muestran solo su puesto y sus tareas; en el HTML de la página no aparece ningún nombre de compañero.
- [ ] CA-11.5 Enviar la acción de asignar con la sesión de un asesor, para la semana en curso, para un día que no es lunes o para el puesto 4 → error y la BD no cambia.

**Cómo probarlo (B11)**
1. (Una vez) Supabase → SQL Editor → pegar y correr `supabase/migrations/0003_ranking.sql`.
2. `npm run dev` y entrar como `admin@ultracem.com` → pestaña **Ranking**. Cambiar a la semana anterior en el selector → «Semana cerrada» → «Asignar premio» y «Marcar entregado» en el top 3.
3. Entrar como un asesor del departamento premiado → **Logros**: «Ranking semanal · …: vas n.º · k tareas esta semana» y, si ganó, «¡Ganaste un premio!».
4. Entrar como un asesor de Cesar, Magdalena o Sucre → «Tu departamento no tiene ranking semanal…».
- Verificado en local contra el Supabase real (sin la migración 0003): ranking de la semana en curso y de la anterior, botones deshabilitados con el aviso, 375 y 1024 px sin desplazamiento horizontal, HTML del asesor sin nombres de compañeros, y la acción de asignar invocada directo (semana en curso, semana que no es lunes, puesto 4, asesor y semana cerrada sin tabla) responde con su mensaje sin tocar la BD.

## B12 · Ajustes de interfaz pedidos por el usuario (rama `bloque/b12-interfaz`)
Estado: aprobado (QA 22-oct-2026, docs/qa/QA_B12-interfaz.md; 4 defectos menores D1–D4)
Requisitos que cubre: pedidos del usuario (D-26, D-27, D-28) y D3 de QA_B11.
Depende de: B11
Tareas:
- [x] Menú de perfil con Cemi sosteniendo la inicial del usuario (`src/components/MenuPerfil.tsx`) en el encabezado del asesor y del supervisor (móvil y barra lateral): se inclina y crece al pasar el mouse o con foco (200 ms, respeta `prefers-reduced-motion`); menú con nombre, rol y «Cerrar sesión»; Esc, clic fuera, foco al primer ítem, 48 px.
- [x] Contador de puntos en el encabezado de Inicio, Clientes, Tarea y Logros (puntos del asesor de la vista, también cuando la abre el supervisor), ámbar AA.
- [x] Clientes: nombre, código («N.º A01-C002») y teléfono en negrita en la lista, el detalle y la tarea del día.
- [x] Filtros y insignias: Riesgo crítico ✕ · En seguimiento ⚠ · Al día ✓ · Potenciales −, iluminados en su color cuando están activos.
- [x] Bordes de 2 px: Racha naranja, Nivel gris azulado, Puntos dorado (Inicio y Logros).
- [x] D3 de QA_B11: pestañas del supervisor con etiquetas cortas y la activa siempre visible a 375 px.
Criterios de aceptación (verificables):
- [ ] CA-12.1 A 375 px y 1280 px, en Inicio, Clientes, Tarea y Logros del asesor: contador de puntos y Cemi-perfil en el encabezado, sin desplazamiento horizontal.
- [ ] CA-12.2 Menú de perfil: con mouse (inclina y crece), con teclado (Tab → Enter abre, foco en «Cerrar sesión», Esc cierra y devuelve el foco), con toque en móvil; «Cerrar sesión» lleva a `/login`.
- [ ] CA-12.3 Supervisor que abre `/asesor/A05`: el contador muestra los puntos de A05 y el menú, la inicial y el rol del supervisor.
- [ ] CA-12.4 Clientes: los cinco filtros con su nombre, ícono y conteo; el activo se ilumina en su color; las insignias usan los mismos nombres e íconos; nombre, N.º y teléfono en negrita.
- [ ] CA-12.5 A 375 px la pestaña «Ranking» del supervisor se ve entera.

**Cómo probarlo (B12)**
1. `npm run dev`, entrar como un asesor que no sea Carlos (p. ej. `andrea.molina@ultracem.com`) a 375 px: arriba a la derecha, «★ 350» y Cemi con la «A». Pasar el mouse o tabular hasta Cemi: se inclina; Enter abre el menú (Andrea Molina · Asesor comercial · Cerrar sesión); Esc lo cierra.
2. **Clientes** → «En seguimiento» se ilumina en ámbar con ⚠; las tarjetas muestran el nombre y «N.º A01-C0xx» en negrita y la insignia «En seguimiento»; abrir una: nombre, N.º y teléfono en negrita.
3. **Logros**: Racha con borde naranja, Nivel gris azulado y Puntos dorado.
4. Entrar como `admin@ultracem.com` a 375 px → pestañas «Equipo · Zonas · Metas · Ranking» completas; abrir `/asesor/A05`: el contador muestra los puntos de A05. A 1280 px, el menú de la barra lateral se abre hacia arriba.
- Verificado en local contra el Supabase real (Andrea A01 y supervisor; Carlos A02 no se usó): 375 y 1280 px sin desplazamiento horizontal, menú con `aria-expanded`, foco y Esc, inclinación −8° y escala 1,1 al pasar el mouse.

## B13 · Supervisor: barra lateral fija, mapa de calor y filtro de metas (rama `bloque/b13-supervisor`)
Estado: listo para QA

Tareas
- [x] Barra lateral del supervisor fija a la altura de la ventana en escritorio (D2 de QA_B12); en móvil sin cambios.
- [x] Mapa de calor SVG de las 6 zonas en «Zonas» (D-29): semáforo D-14 con intensidad, etiqueta con ícono ✓ ⚠ ✕ y %, leyenda, tooltip (participación, objetivo, faltante, Atacar/Defender), clic → `/supervisor/zonas/[id]`; la tabla sigue debajo.
- [x] Filtro por departamento en «Metas» con chips y `?dep=COD` (D-31).
- [x] QA_B12: D1 (el menú de perfil se cierra al salir con Tab), D3 (N.º de cliente en la Tarea), D4 (teléfono sin partirse).
- [x] QA_B11: D1 (semana futura o fuera del selector → semana en curso con aviso), D2 (sin premio con 0 tareas; solo semanas del selector), observación del texto de carga genérico (D-30).

Criterios de aceptación
- [ ] CA-13.1 A 1280 px, con la tabla de Inicio larga, «Supervisor comercial» y su menú siguen visibles al bajar.
- [ ] CA-13.2 Zonas muestra el mapa con los 6 departamentos coloreados como la tabla; cada uno tiene nombre, %, ícono y `aria-label`; tooltip al pasar el mouse/foco/toque; clic abre sus municipios; a 375 px el mapa escala sin desplazamiento horizontal.
- [ ] CA-13.3 Metas con `?dep=BOL` muestra solo los asesores de Bolívar y el chip activo; «Todos» quita el filtro; un código inválido muestra todos con aviso.
- [ ] CA-13.4 `/supervisor/ranking?semana=` con una semana futura o anterior a las 8 del selector muestra la semana en curso con un aviso; en semanas cerradas, un puesto del top 3 con 0 tareas dice «no aplica premio» y el servidor rechaza asignarlo.
- [ ] CA-13.5 En la Tarea del asesor se ve «N.º …» del cliente y el teléfono no se parte a 375 px; Tab fuera del menú de perfil lo cierra.

**Cómo probarlo (B13)**
1. `npm run dev`, entrar como `admin@ultracem.com`. **Zonas**: mapa arriba (Bolívar y Córdoba en rojo, Atlántico en ámbar, Magdalena, Cesar y Sucre en verde); pasar el mouse por Bolívar → tooltip; clic → municipios de Bolívar. A 375 px: un toque muestra el detalle, el segundo abre la zona.
2. **Metas** → chip «Bolívar» (URL `?dep=BOL`, 4 asesores); «Todos» → 18.
3. **Ranking** → `/supervisor/ranking?semana=2030-01-07`: aviso y semana en curso.
4. A 1280 px en **Equipo**, bajar hasta el final: la barra lateral y «Supervisor comercial» siguen visibles.
5. Como un asesor que no sea Carlos (p. ej. `andrea.molina@ultracem.com`) → Tarea: N.º del cliente en negrita.
- Verificado en local contra el Supabase real con el supervisor (sin modificar datos): Zonas y Metas a 375 y 1280 px sin desplazamiento horizontal y sin errores de consola; barra lateral `sticky` a 1280 px. `npm test` (250), tsc, eslint y build en verde.

## B14 · Catálogo de puntos (rama `bloque/b14-catalogo`)
Estado: aprobado (QA: docs/qa/QA_B14-catalogo.md; 2 defectos menores)

Tareas
- [x] Niveles recalibrados 0 · 1.000 · 3.000 · 6.000 · 10.000 por puntos acumulados (D-32): migración, semilla, Logros, camino de niveles, pruebas.
- [x] Saldo canjeable separado (D-33): contador del encabezado = saldo para canjear (título con los acumulados); mosaico «Puntos acumulados» con «N para canjear».
- [x] Migración `supabase/migrations/0004_catalogo.sql` (idempotente): `premios_catalogo`, `canjes`, RLS, `canjear_premio()` atómica, `uso_equipo_mes()`, bucket `premios`, catálogo inicial de 26 premios, acción `ajuste_muestra`. Probada en PGlite (`src/lib/datos/migracion-catalogo.test.ts`). **Pendiente: correrla en el SQL Editor de Supabase.**
- [x] Ilustraciones SVG propias para los 26 premios + regalo genérico (D-34), sin logos de terceros.
- [x] Asesor: sección «Canjear» en la navegación, saldo, filtros por nivel y tipo, tarjetas con estados (candado «Desbloquea en …», agotado, límite, faltan N puntos), confirmación en la tarjeta, «Mis canjes».
- [x] Supervisor: «Premios» con catálogo (crear, editar, pausar/activar, eliminar), imagen de galería o foto (Storage, ≤ 2 MB), y bandeja «Canjes» por estado (aprobar, rechazar con motivo, marcar entregado).
- [x] Puntos de muestra: `npm run seed:puntos` (D-36).
- [x] Antitrampa en la Tarea (D-37): un solo botón «Misión completada»; los puntos salen del tipo de misión (10 + bono: recuperar 50, nuevo 50, municipio sin compra 40, subir pedido 20); el servidor rechaza cualquier campo extra. Cliente recuperado vale 50.
- [ ] Pendiente (fuera de este bloque): que el accesorio de Cemi canjeado se vea en el Cemi del asesor.

Criterios de aceptación
- [ ] CA-14.1 Con 0004 aplicada y `npm run seed:puntos`, Natalia A09 es élite (10.500), Carlos A02 está en 2.980 (junior, «te faltan 20») y al marcar una visita con «cliente nuevo» sube a Asesor consolidado.
- [ ] CA-14.2 Canjear baja el saldo del encabezado pero no el nivel; un canje rechazado devuelve el saldo.
- [ ] CA-14.3 El servidor rechaza: premio de nivel superior, saldo insuficiente, segundo canje sobre el límite del periodo, cupo del equipo agotado, premio pausado; dos clics seguidos no crean dos canjes.
- [ ] CA-14.4 Tarjetas a 375 px en 2 columnas sin desplazamiento horizontal; bloqueadas con candado y «Desbloquea en Asesor …».
- [ ] CA-14.5 El supervisor crea un premio con foto (JPG/PNG/WEBP ≤ 2 MB; otro tipo o más peso se rechaza con mensaje), lo edita, lo pausa (desaparece para el asesor) y lo elimina; aprueba, rechaza con motivo y entrega canjes. Un asesor no puede hacer nada de esto.

**Cómo probarlo (B14)**
1. En Supabase → SQL Editor, correr `supabase/migrations/0004_catalogo.sql`. Luego `npm run seed:puntos -- --dry-run` (ver el plan) y `npm run seed:puntos`.
2. `npm run dev`, entrar como `natalia.herrera@ultracem.com` → «Canjear»: saldo 10.500, todo desbloqueado; canjear «Gorra Ultracem» → confirmar en la tarjeta → saldo 10.100, nivel élite igual; «Mis canjes» lo muestra «En revisión»; volver a intentar la gorra → «Ya lo canjeaste».
3. Como `admin@ultracem.com` → «Premios» → «Canjes»: rechazar el de Natalia con motivo → su saldo vuelve a 10.500. «Catálogo» → «Nuevo premio» con una foto; pausar uno y comprobar que el asesor ya no lo ve.
4. Como un asesor en formación (p. ej. `andrea.molina@ultracem.com`): los premios de nivel 2+ con candado y «Desbloquea en Asesor junior».
- Sin la migración, «Canjear» y «Premios» muestran un aviso en lugar de romperse (verificado en local contra el Supabase real a 375 y 1280 px, sin desplazamiento horizontal ni errores de consola). Las tarjetas, estados y el formulario se revisaron con datos de prueba en local. `npm test` incluye la prueba de la migración en PGlite.

## B21 · Chat con Cemi (rama `bloque/b21-chat`)
Estado: listo para QA

Objetivo: que el asesor y el supervisor pregunten y actúen conversando con Cemi, sin cifras inventadas y sin saltarse ninguna regla de la app (D-50).

Tareas
- [x] Migración `supabase/migrations/0007_chat.sql` (idempotente): tabla `chat_uso` (usuario, fecha, mensajes) con RLS sin políticas y función atómica `chat_contar_mensaje()` para el límite de 50 mensajes por usuario al día (hora de Bogotá). Probada en PGlite.
- [x] Motor del chat (`src/lib/chat/`): Gemini con llamadas a herramientas, los mismos modelos de respaldo de D-24, máx. 4 rondas de herramientas y 20 s en total. Historial solo en el navegador (últimos 12 mensajes por turno).
- [x] Herramientas de lectura del asesor: avance de la meta, nivel/puntos/racha, tarea de hoy, clientes por estado, detalle de un cliente (para consejos de venta), premios disponibles y mis canjes. Siempre con el asesor de la sesión, nunca con uno que diga la IA.
- [x] Herramientas de lectura del supervisor: resumen del equipo, avance de asesores, ventas por mes / departamento / asesor / municipio / cliente con filtros, clientes en riesgo, ranking de la semana y canjes por entregar.
- [x] Gráficos: las herramientas de ventas devuelven la serie y el servidor la adjunta al mensaje (barras o línea en SVG); la IA no escribe las cifras del gráfico.
- [x] Acciones con tarjeta de confirmación: completar misión, canjear premio (asesor); marcar canje entregado, editar meta y asignar premio del ranking (supervisor). La IA solo propone; el servidor valida la propuesta y la tarjeta llama a la MISMA acción de servidor de las pantallas (antitrampa D-37, canje atómico D-35/D-48, validación de metas, ranking D-25).
- [x] Validación de cifras: toda cifra del texto debe salir de los resultados de las herramientas; si no, se pide reescribir una vez y, si sigue mal, se muestran solo los datos.
- [x] Interfaz: botón flotante con Cemi en las vistas del asesor y del supervisor (sobre la barra inferior en móvil), panel a pantalla completa en móvil y lateral en escritorio, dictado por voz (Web Speech API, es-CO) donde el navegador lo permita.
- [x] Modo atajos: si Gemini falla, no hay llave o se llega al límite diario, Cemi lo dice y muestra botones que funcionan sin IA.
- [x] Pruebas: validación de cifras, propuestas de acción, atajos, bucle de herramientas con `fetch` simulado y migración en PGlite.
- [x] «Texto que se vierte» (D-51): entrada con resorte, respuesta palabra por palabra con cursor y chips de cifras, «pensando» mínimo 300 ms, gráfico que se dibuja, botón que se llena de concreto y sello «HECHO». Propuesta en `docs/diseno/propuesta-chat/`.

Criterios de aceptación
- [ ] CA-21.1 Como asesor, «¿cómo voy?» y «¿en qué nivel estoy?» responden con las mismas cifras que Inicio y Logros.
- [ ] CA-21.2 «Completé la visita a <cliente de la tarea>» muestra una tarjeta «Misión completada · +N pts»; al confirmar suma los mismos puntos que el botón de la Tarea y la Tarea queda marcada. Un cliente que no está en la tarea de hoy no genera tarjeta.
- [ ] CA-21.3 «Quiero canjear <premio>» muestra la tarjeta con los puntos; si el premio está bloqueado (nivel, saldo, límite, agotado) Cemi explica por qué y no hay tarjeta. Al confirmar baja el saldo del encabezado.
- [ ] CA-21.4 Como supervisor, «ventas por mes de Bolívar» responde con un gráfico cuyas cifras coinciden con la base; «¿quién va más atrasado?» lista asesores como el panel.
- [ ] CA-21.5 «Sube la meta de A02 a 12 %» muestra la tarjeta con el valor anterior y el nuevo; al confirmar queda en el historial de metas. Un valor inválido (p. ej. 150 %) no genera tarjeta.
- [ ] CA-21.6 Un asesor nunca recibe datos de otro asesor ni rankings de compañeros, aunque lo pida.
- [ ] CA-21.7 Sin GEMINI_API_KEY, con error de Gemini o al pasar de 50 mensajes, Cemi lo avisa y los atajos funcionan.
- [ ] CA-21.8 A 375 px el panel no tapa la barra inferior ni causa desplazamiento horizontal; el botón del micrófono solo aparece si el navegador soporta dictado.
- [ ] CA-21.9 La respuesta se vierte en ≤ 3 s con las cifras como chips; con «reducir movimiento» activado aparece completa de una vez; el gráfico se dibuja y, al confirmar una tarjeta, el botón se llena y sale el sello «HECHO».

**Cómo probarlo (B21)**
1. (Opcional) En Supabase → SQL Editor, correr `supabase/migrations/0007_chat.sql` para el límite de 50 mensajes al día. Sin ella el chat funciona sin límite (el servidor lo avisa en los logs con `[chat]`).
2. `npm run dev`, entrar como un asesor → botón de Cemi abajo a la derecha → «¿Cómo voy en mi meta?» (mismas cifras que Inicio), «Ya visité al primer cliente de mi tarea» (tarjeta de misión), «Quiero canjear …» (tarjeta de canje) y «¿Cuánto lleva <otro asesor>?» (no da datos de otros).
3. Como `admin@ultracem.com`: «Ventas por mes de Bolívar» (línea), «Top 5 asesores por ventas en julio» (barras), «Sube la participación de A02 a 12 %» (tarjeta que avisa «baja»), «A A03 ponle 150 %» (explica el rango, sin tarjeta).
4. Sin `GEMINI_API_KEY`: Cemi lo avisa y muestra los atajos.
- Verificado en local contra el Supabase real y Gemini (sin confirmar ninguna tarjeta, para no cambiar datos): consultas del asesor y del supervisor, tarjetas de misión, canje y meta, cancelar sin cambios, privacidad, gráfico de línea y de barras, 375 px sin desplazamiento horizontal, modo oscuro, Esc cierra y devuelve el foco. `npm test` (346), tsc, eslint y build en verde.
- No verificado en el navegador: confirmar una tarjeta (escribiría en la base real; usa las mismas acciones de servidor ya probadas en B6, B14, B3 y B11), el modo atajos con la app sin llave (cubierto por pruebas unitarias) y el dictado por voz con micrófono real.

## B29 · Visitas extra desde «Mis clientes» (rama `bloque/b29-visitas-extra`)
Estado: listo para QA

Objetivo: darle uso a «Mis clientes»: el asesor registra hasta 3 visitas extra al día a clientes en riesgo, en seguimiento o potenciales que no estén en su tarea, por 5 puntos cada una, sin que se pueda abusar (D-55).

Tareas
- [x] Migración `supabase/migrations/0008_visitas_extra.sql` (idempotente): tabla `visitas_extra`, acción `visita_extra` en `puntos_eventos` con `visita_extra_id` único y función atómica `registrar_visita_extra()` (ajeno, en tarea, repetida, reciente, tope). Probada en PGlite.
- [x] Reglas puras en `src/lib/calculos/visitas-extra.ts` (elegibilidad, tope, 7 días entre visitas al mismo cliente) con pruebas.
- [x] Acción de servidor `registrarVisitaExtra` (solo el asesor, solo `cliente` en el formulario, estado calculado con las ventas en el servidor, puntos fijos, llamada a la función de la base, aviso de subida de nivel).
- [x] `cargarDatosAsesor` trae las visitas extra de los últimos 7 días (`visitasExtra`, `visitasExtraDisponibles`).
- [x] Interfaz: resumen «1 de 3 · +5 pts» con casillas en el encabezado de «Mis clientes»; botón «Visita extra · +5 pts» o el motivo por el que no aplica en el detalle de cada cliente; confeti y «+5 pts» al registrarla; etiqueta en Logros.

Criterios de aceptación
- [ ] CA-29.1 Un cliente verde no muestra el botón (dice que está al día); uno rojo, amarillo o potencial que no esté en la tarea de hoy sí.
- [ ] CA-29.2 Un cliente de la tarea de hoy no muestra el botón («Ya está en tu tarea de hoy»).
- [ ] CA-29.3 Al registrar la visita suman exactamente 5 pts (Logros: «Visita extra a un cliente») y el contador pasa a «1 de 3»; repetirla en el mismo cliente hoy o dentro de 7 días se rechaza.
- [ ] CA-29.4 La cuarta visita del día se rechaza con «Hoy ya hiciste tus 3 visitas extra», también si se envían dos a la vez.
- [ ] CA-29.5 Un formulario con campos extra (p. ej. `puntos`) o con el id de un cliente de otro asesor se rechaza. El supervisor no ve el botón.
- [ ] CA-29.6 Sin la migración 0008, «Mis clientes» se ve como antes y nada se rompe.

**Cómo probarlo (B29)**
1. En Supabase → SQL Editor, correr `supabase/migrations/0008_visitas_extra.sql`.
2. `npm run dev`, entrar como un asesor (p. ej. `andrea.molina@ultracem.com`) → «Mis clientes»: arriba «0 de 3 · +5 pts cada una». Abrir un cliente en riesgo que no esté en la tarea de hoy → «Visita extra · +5 pts» → confeti y «Llevas 1 de 3». Abrir uno verde: «está al día». Abrir uno de la tarea de hoy: «Ya está en tu tarea de hoy».
3. Repetir con dos clientes más; con el cuarto sale «Hoy ya hiciste tus 3 visitas extra». En Logros aparecen tres «Visita extra a un cliente · +5».
4. Como `admin@ultracem.com` viendo a ese asesor: la lista se ve igual pero sin el botón ni el resumen.
- Verificado: `npm test` (368, incluye la migración en PGlite y las reglas), tsc, eslint y build en verde. En el navegador, con la migración 0008 aplicada y como `carlos.perez@ultracem.com` (A02): resumen «0 de 3», los 5 clientes de la tarea de hoy dicen «Ya está en tu tarea de hoy», los verdes «está al día», los rojos/amarillos/potenciales muestran el botón; al registrar una: «Visita extra registrada +5 pts · Llevas 1 de 3», el encabezado pasa de 3.400 a 3.405, al recargar «1 de 3» y el cliente dice «Ya registraste tu visita extra hoy»; en Logros aparece «Visita extra a un cliente +5». Sin errores nuevos de consola.
- No verificado en el navegador: el tope de 3 y el rechazo a los 7 días (cubiertos por la prueba de la migración en PGlite).

## Preguntas abiertas (suposiciones del analista sin aprobar por el usuario)

| # | Pregunta | Propuesta actual | Bloques afectados |
|---|---|---|---|
| P-1 | Semáforo de participación en departamentos y municipios: ¿relativo al objetivo de cada zona (D-14) o con cortes absolutos del PRD (10 % / 8 %)? | Relativo: verde ≥ objetivo, amarillo ≥ 0,8 × objetivo | B2, B3 (A2, A3) |
| P-2 | Meta del equipo: ¿la suma de metas de asesores ≈ 385.000 t (55.000 t/mes × 7) o la meta derivada del 10 % (465.318 t)? Son cifras distintas | Asesores calibrados a ≈ 385.000 t; KPI nacional con el 10 % | B1 (semilla), B2, B3 (A1, A4, A5) |
| P-3 | Umbral de «venta grande confirmada» para el nivel 5 de Cemi | No aplica en el MVP; nivel 5 = 100 % de la tarea del día | B6, B9 |
| P-4 | ¿Se aceptan puntos extra declarados por el vendedor sin verificación contra ventas? | Sí, declarados en el MVP | B6 |
| P-5 | ~~Riesgo sin login~~ **Resuelto por D-15**: login con roles; solo el admin edita metas | Login en B1 | B1, B3 (A5) |
| P-6 | Cifras del cliente: oportunidad 100.974 t vs 100.996 t, participación real de Atlántico | Calculado desde BD (≈ 100.996 t); Atlántico 20 % «por confirmar» | B1, B2, B3 |

---

## Mapa de cobertura

### Pasos de la demo (§5.5)
| Paso | Qué se ve | Bloque | Criterio |
|---|---|---|---|
| 1 | Admin: KPI, asesores por avance, departamentos por oportunidad | B3 (con B1, B2) | CA-3.1, CA-3.2, CA-3.3 |
| 2 | Brecha por municipio y Atacar/Defender | B3 | CA-3.3, CA-3.4 |
| 3 | Cambiar meta y recálculo | B3 (A5) | CA-3.5, CA-3.6 |
| 4 | Vendedor: cuánto falta, aporte, clientes por color | B4 | CA-4.1, CA-4.2, CA-4.3 |
| 5 | Tarea del día con IA y razón | B5 | CA-5.1, CA-5.4 |
| 6 | Marcar hecha, puntos y niveles | B6 | CA-6.1, CA-6.2 |

### Entregables del día 2
| Entregable | Bloque |
|---|---|
| 1. MVP v0 desplegado con etiqueta `v0.1.0` | B0 (URL), B8 (etiqueta) |
| 2. ≥ 3 funcionalidades buenas (F1, F2, F3 + semáforos) | F1 y F3 → B3; F2 → B5 + B6; RF-S1 → B2 + B3 + B4 |
| 3. `DECISIONES.md` ≥ 5 decisiones | Ya cumplido (14); se actualiza en B8 |
| 4. Repo privado sin llaves | B0, verificado en B8 |
| 5. PR fusionado | Desde B1 (cada bloque por PR), verificado en B8 |
| 6. Manual de marca completo | Diseñador en `docs/diseno/MANUAL_MARCA.md`; se aplica en B7 |
