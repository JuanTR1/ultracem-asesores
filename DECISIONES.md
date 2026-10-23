# Decisiones · Reto Ultracem (MVP v0)

Equipo de desarrollo: Luis Arellana y Juan Trujillo. Autores del PRD: Sebastian Ordoñez y Sebastian Gonzalez.
Formato: *Decisión · Contexto · Opciones consideradas · Elección y porqué · Fecha*.
Detalle de cada pregunta en `docs/PREGUNTAS.md` y requisitos en `docs/REQUISITOS.md`.

---

## D-01 · Datos de muestra generados por script de semilla
- **Contexto:** El PRD §06 pide trabajar con un archivo de muestra del cliente, pero hoy no lo tenemos. La URL debe usar la BD real.
- **Opciones consideradas:** (a) usar el archivo real; (b) generar datos de muestra coherentes con el PRD; (c) mezclar datos reales y generados.
- **Elección y porqué:** **(b)**. Un script de semilla carga en Supabase 18 asesores, 6 zonas del Caribe y el resto del mercado nacional. Los totales cuadran con el PRD: 4.653.177 t de mercado y 364.322 t de ventas. También genera **clientes potenciales no atendidos**, para que la IA pueda recomendar clientes nuevos y municipios sin compra. Todo queda marcado con `es_muestra = true`. Así no se frena el despliegue, y cuando llegue el archivo real el script se cambia por un importador sin tocar el modelo.
- **Fecha:** 2026-10-20

## D-02 · Cifras calculadas desde la BD y Atlántico «por confirmar»
- **Contexto:** El PRD da una oportunidad de 100.974 t o de 100.996 t según la sección (§01, §06), y la participación de Atlántico está «por confirmar» (§03).
- **Opciones consideradas:** (a) calcular todo desde la BD; (b) mostrar fijo 100.996 t; (c) mostrar fijo 100.974 t.
- **Elección y porqué:** **(a)**. La oportunidad es objetivo en t − ventas, que da ≈ 100.996 t. Cumple «usa la BD real» y la diferencia entre las dos cifras es solo redondeo de 7,83 %. Atlántico usa una participación de muestra (20 %) etiquetada «por confirmar» en pantalla.
- **Fecha:** 2026-10-20

## D-03 · Stack: Next.js + Supabase + Vercel
- **Contexto:** Hay que desplegar hoy, gratis, en una URL pública, con BD real y que funcione en celular.
- **Opciones consideradas:** (a) Next.js + Supabase + Vercel; (b) Next.js + Neon + Vercel; (c) SvelteKit + Supabase; (d) Streamlit + Supabase.
- **Elección y porqué:** **(a)**. Todo tiene capa gratuita y se despliega en minutos desde GitHub. Supabase da un Postgres real con panel de administración. Next.js permite rutas de servidor para la IA y un diseño responsive. Streamlit se descartó porque se ve mal en el celular.
- **Fecha:** 2026-10-20

## D-04 · IA: Google Gemini Flash, solo desde el servidor
- **Contexto:** El PRD §06 asigna a la IA escoger clientes, armar la tarea del día y redactar los mensajes. El usuario delegó la elección del proveedor.
- **Opciones consideradas:** (a) Gemini Flash con capa gratuita; (b) Claude Haiku; (c) un modelo «mini» de OpenAI.
- **Elección y porqué:** **(a) Gemini Flash, versión vigente**. Es gratis para el volumen de una demo y basta para priorizar clientes y escribir una frase. Se llama **solo desde el servidor** y la llave `GEMINI_API_KEY` vive únicamente en las variables de entorno de Vercel. La IA solo recibe datos de la BD y debe devolver `cliente_id` existentes; si falta un dato, lo dice en vez de inventarlo.
- **Fecha:** 2026-10-20

## D-05 · Tarea del día pregenerada con respaldo por reglas
- **Contexto:** La demo (§07) debe correr sin intervención manual. Una IA en vivo puede fallar o tardar.
- **Opciones consideradas:** (a) solo respaldo por reglas; (b) error con botón de reintentar; (c) tarea pregenerada y guardada en la BD, con respaldo por reglas.
- **Elección y porqué:** **(c)**. La tarea se genera con un cron diario de Vercel o, si falta, al abrir la vista, y se guarda en `tareas_dia`. Si Gemini falla, tarda o devuelve algo inválido, un motor de reglas la arma en este orden: recuperar, nuevos y potenciales, municipios sin compra, subir pedido. En ese caso la tarea se etiqueta «sugerencia automática». Así nunca hay pantalla vacía.
- **Fecha:** 2026-10-20

## D-06 · Acceso con selector de usuario sin contraseña
- **Contexto:** Hay dos roles (administrador y vendedor) y poco tiempo.
- **Opciones consideradas:** (a) selector sin contraseña; (b) Supabase Auth con correo y contraseña; (c) enlace mágico por correo.
- **Elección y porqué:** **(a), por ahora**. Es lo más rápido y deja recorrer los 6 pasos de la demo. Los datos son de muestra. Riesgo aceptado: cualquiera con la URL puede editar metas. Las escrituras pasan por el servidor y RLS queda activado. El login real queda para la etapa 2.
- **Fecha:** 2026-10-20

## D-07 · Las 3 funcionalidades buenas de hoy, más los semáforos
- **Contexto:** El entregable 2 pide al menos 3 funcionalidades buenas: de punta a punta, con BD real, validación, estados y que se entiendan solas.
- **Opciones consideradas:** (a) panel del administrador, tarea con IA y puntos, y edición de metas; (b) panel del administrador, mi avance con clientes por color, y tarea con IA; (c) solo la vista del vendedor.
- **Elección y porqué:** **(a)**. F1 es el panel del administrador (A4 + A1 + A2). F2 es la tarea del día con IA, marcarla como hecha y sumar puntos (V3 + V4). F3 es editar metas con recálculo (A5). **Además, los semáforos son obligatorios hoy**: participación, asesor y color de cliente. Esta combinación cubre los dos roles, incluye un formulario validado y una escritura en la BD, y recorre los pasos clave de la demo. A3, V1, V2 y V5 se entregan en versión mínima.
- **Fecha:** 2026-10-20

## D-08 · Puntos y niveles de carrera comercial
- **Contexto:** El PRD §05 V4 pide puntos, racha y niveles. Los valores, las acciones extra y los premios quedan abiertos (§07).
- **Opciones consideradas:** (a) puntos por acción, con la acción extra «municipio nuevo» y niveles cada 200 puntos; (b) lo mismo sin la acción extra; (c) puntos proporcionales a las toneladas.
- **Elección y porqué:** **(a)**. Los puntos son: sugerencia hecha 10, cliente recuperado 30, cliente nuevo 50, subir el pedido promedio 20 y municipio nuevo con compra 40. Hay un nivel cada 200 puntos. A pedido del usuario, los nombres de nivel son **de carrera de asesor comercial**: Asesor en formación → Asesor junior → Asesor consolidado → Asesor senior → Asesor élite. Se usa «consolidado» en lugar de solo «Asesor», para que el nivel 3 también se lea como un logro. Los premios son simbólicos (insignias y una mención en el panel del administrador). Este reparto da más puntos a lo que más mueve la participación, y nada se convierte en dinero.
- **Fecha:** 2026-10-20
- **Actualización:** los niveles se recalibraron en D-32; el resultado ya no lo elige el asesor y «cliente recuperado» vale 50 desde D-37.

## D-09 · Racha de lunes a viernes; el sábado suma pero no rompe
- **Contexto:** El PRD §07 deja abierta la racha: de lunes a viernes o de lunes a sábado.
- **Opciones consideradas:** (a) de lunes a viernes; (b) de lunes a sábado; (c) de lunes a viernes, con el sábado opcional.
- **Elección y porqué:** **(c)**. Muchos distribuidores atienden el sábado, pero no se castiga a quien descansa. Esto mantiene el tono amable del §05.
- **Fecha:** 2026-10-20

## D-10 · Color de cada cliente
- **Contexto:** El PRD §05 V2 pide el color «según su compra frente a lo esperado». El umbral queda abierto (§07).
- **Opciones consideradas:** (a) último periodo frente al promedio de los 3 anteriores; (b) frente al pedido promedio objetivo; (c) por días sin compra.
- **Elección y porqué:** **(a)**. Verde ≥ 100 %, amarillo 80–99 %, rojo < 80 % o sin compra. Usa los datos disponibles, repite los cortes que el cliente ya conoce del semáforo del asesor y se explica en una frase.
- **Fecha:** 2026-10-20

## D-11 · Identidad: azul Ultracem y mascota Cemi
- **Contexto:** El entregable 6 pide un manual de marca. El usuario envió el logo y la mascota (`docs/diseno/referencias/`).
- **Opciones consideradas:** (a) la identidad propia del usuario; (b) «Ruta 10» con un casco; (c) «Obra Diaria» con una mezcladora.
- **Elección y porqué:** **(a)**. El color principal es el azul Ultracem (~#1F4E9C, a confirmar por el diseñador) y el acento es el amarillo del casco. El verde, el amarillo y el rojo se reservan para los semáforos. La mascota es **Cemi**, un bulto de cemento blanco con casco amarillo y una franja azul con la palabra «ULTRACEM». Tiene 5 estados según el avance del día: Descansando, Atento, Contento, Feliz y ¡Meta cumplida!. Nunca está triste ni enojado, porque la plataforma acompaña y celebra, no supervisa. El nombre y el diseño de Cemi son una propuesta que Ultracem debe aprobar.
- **Fecha:** 2026-10-20

## D-12 · Nombre provisional del producto: «Ruta 10»
- **Contexto:** El usuario no dio un nombre de producto.
- **Opciones consideradas:** (a) esperar un nombre; (b) usar «Ruta 10» como provisional; (c) «Obra Diaria».
- **Elección y porqué:** **(b), provisional y pendiente de confirmar**. Comunica el KPI (llegar al 10 %) y no bloquea el manual ni la interfaz. Se puede cambiar en un solo lugar de configuración.
- **Fecha:** 2026-10-20

## D-13 · Repositorio, PR y secretos
- **Contexto:** Los entregables 4 y 5 piden un repo privado sin llaves y un PR fusionado.
- **Opciones consideradas:** (a) GitHub privado con ramas por funcionalidad, PR con revisión obligatoria y llaves en variables de entorno; (b) trabajar directo en `main` con un PR al final; (c) GitLab.
- **Elección y porqué:** **(a), pero sin exigir revisión obligatoria por otro integrante**, por decisión del usuario. Se mantiene el flujo rama → PR → merge, porque el entregable pide al menos un PR fusionado, sin regla de protección de revisión. Las llaves van solo en las variables de entorno de Vercel y Supabase. Los archivos `.env*` están en `.gitignore` y hay un `.env.example` sin valores. Equipo: Luis Arellana y Juan Trujillo.
- **Fecha:** 2026-10-20

## D-14 · Semáforo de participación relativo al objetivo de cada zona (propuesta del analista)
- **Contexto:** El PRD §03 da cortes absolutos (≥ 10 % verde, 8–9,99 % amarillo, < 8 % rojo), pensados para el objetivo nacional del 10 %. Las zonas tienen objetivo del 25 %. Con cortes absolutos, Bolívar (15 %) saldría en verde estando en «Atacar».
- **Opciones consideradas:** (a) cortes absolutos en todas partes; (b) cortes relativos: verde ≥ objetivo, amarillo ≥ 0,8 × objetivo, rojo por debajo.
- **Elección y porqué:** **(b)**. Para el KPI nacional reproduce exactamente los cortes del PRD (8 % = 0,8 × 10 %), y en las zonas es coherente con «Atacar» y «Defender». Es una suposición que el cliente valida en la demo.
- **Fecha:** 2026-10-20

## D-15 · Inicio de sesión con roles (reemplaza a D-06)
- **Contexto:** el usuario pidió quitar el selector de usuario y usar un inicio de sesión.
- **Opciones consideradas:** selector sin contraseña (D-06); login con roles.
- **Elección y porqué:** login con roles. El asesor solo ve su propia vista. El administrador (supervisor) ve la vista de supervisor y puede abrir la vista de cualquier asesor, para acompañarlo. En el prototipo de la presentación el login es de demo (usuarios de muestra, contraseña común, sin servidor). En el MVP se implementa con Supabase Auth, el rol guardado en `perfiles` y RLS para que cada asesor solo lea sus datos.
- **Fecha:** 2026-10-20

## D-16 · Nombre del producto: «Ultracem | Asesores» (reemplaza a D-12)
- **Contexto:** «Ruta 10» era un nombre provisional. El usuario pidió un nombre que use la marca del cliente.
- **Opciones consideradas:** «Ruta 10»; «Ultracem | Asesores».
- **Elección y porqué:** «Ultracem | Asesores». Dice para quién es la herramienta y refuerza la marca del cliente. La mascota sigue siendo Cemi. El cliente lo valida en la demo.
- **Fecha:** 2026-10-20

## D-17 · Guía visual: diseño «Ultracem Asesores»; stock, cotización y pedidos para la etapa siguiente
- **Contexto:** el usuario hizo un diseño propio («Ultracem Asesores», `docs/diseno/referencia-ultracem-asesores/`) con 9 pantallas. Algunas (disponibilidad/stock, detalle de producto, cotización, pedidos y venta cerrada) no están en el PRD del MVP.
- **Opciones consideradas:** (a) seguir solo `MANUAL_MARCA.md`; (b) tomar el sistema visual del diseño del usuario y limitar las pantallas al alcance del PRD; (c) implementar las 9 pantallas.
- **Elección y porqué:** **(b)**. El sistema visual del diseño tiene prioridad sobre el manual donde choquen: fuentes **Barlow** (texto) y **Barlow Condensed** (títulos y cifras) en lugar de Montserrat/Inter; azul `#0B4A94` (hover `#083A75`), amarillo `#FFC20E` (borde `#E5A800`), texto `#17202B`, secundario `#556070`, fondo `#F4F6F9`, bordes `#DDE3EA`/`#C4CED9`, tarjetas blancas de radio 16 px, botones ≥ 44 px, encabezado blanco con logo + «ASESORES», barra inferior en móvil con indicador amarillo y Cemi en SVG tal como está dibujado ahí (se le añade «ULTRACEM» en la franja, RNF-8). Las pantallas Inicio, Logros, Panel del equipo y Retos y metas guían las vistas V1–V6 y A1–A5. La navegación del asesor solo lleva lo del alcance (Inicio · Clientes · Tarea · Logros). Stock, producto, cotización, pedidos y venta cerrada quedan para la etapa siguiente (B10 en `docs/PLAN.md`).
- **Fecha:** 2026-10-20

## D-18 · Ajustes del modelo de datos al implementar el esquema
- **Contexto:** al escribir `supabase/migrations/0001_esquema.sql` y la semilla aparecieron casos que el modelo de REQUISITOS §3 no resolvía: capitales con más del 65 % del mercado que atienden varios asesores, la definición de «cliente nuevo» (primera compra en 2026) sin datos de años anteriores, y metas que deben sumar ≈ 385.000 t mientras las zonas venden entre el 15 % y el 28 %.
- **Opciones consideradas:** (a) mantener `municipios.asesor_id` y aceptar territorios muy desiguales; (b) tabla de asignación con fracción de mercado; (c) guardar el mercado del asesor a mano.
- **Elección y porqué:** **(b)** y ajustes menores:
  - `asesor_municipios(asesor_id, municipio_id, fraccion_mercado)` reemplaza a `municipios.asesor_id`: la capital se reparte por sectores. `mercado_asesor = Σ mercado_t × fraccion_mercado`; un disparador impide que las fracciones de un municipio sumen más de 1.
  - `clientes.fecha_primera_compra` define «nuevo» (§4.4). `clientes.asesor_id` admite nulo para las **cuentas nacionales** del resto del país (Antioquia, Bogotá, Valle, Santander), que completan el mercado nacional con venta baja (suposición 2).
  - `departamentos` no guarda `mercado_t` (sería una copia de la suma de municipios) y tiene `zona_comercial` para separar las 6 zonas del equipo del resto del país.
  - `perfiles.rol` usa `'admin'` y `'asesor'` (D-15), con `asesor_id` obligatorio para el asesor.
  - Metas (revisado a pedido del usuario: metas creíbles y parejas): el número de asesores por zona es **proporcional a su mercado** (≈ 92.000 t por asesor): Bolívar 4, Córdoba 3, Atlántico 6, Magdalena 2, Cesar 2 y Sucre 1. Dentro de cada zona la meta de cada asesor es un peso cercano a 1 × una constante que hace cuadrar la venta de la zona del §03. Resultado (`npm run seed:check`): suma de metas 383.679 t (≈ 54.811 t/mes, −0,3 % frente a 385.000 t), meta media 21.316 t, todas dentro de ±28 % de la media; participación objetivo por asesor entre 20,2 % y 27,6 % (cerca del 25 % de las zonas). Quedan 7 asesores bajo el 100 %: 4 críticos (3 en Bolívar y 1 en Córdoba, 56–60 %) y 3 en riesgo (Bolívar, Córdoba y Atlántico, 82–83 %), justo donde la participación de la zona es más baja (15 %, 19 % y 20 %). No se movieron ventas: las cifras nacionales y de zona del PRD se mantienen. Cambiaron la zona de algunos asesores de muestra (p. ej. Zulma Arias y Sandra López pasan a Atlántico) y sus cumplimientos.
  - RLS: lectura con sesión; el asesor solo ve lo suyo y el admin todo. Sin políticas de escritura: escribe solo el servidor con `service_role` tras validar sesión, rol y datos. El KPI nacional para el asesor sale de la función `resumen_nacional()` (agregado, sin exponer ventas de otros).
- **Fecha:** 2026-10-20

## D-19 · Detalles técnicos de la base (B0)
- **Contexto:** `create-next-app` instaló Next.js 16.4, que trae cambios frente a versiones anteriores.
- **Opciones consideradas:** fijar una versión anterior de Next; usar la vigente y adaptarse.
- **Elección y porqué:** **Next.js 16.4 (App Router, TypeScript, Tailwind 4, `src/`)**. El antiguo «middleware» se llama ahora `src/proxy.ts`: solo refresca la sesión de Supabase (`@supabase/ssr`); la autorización real se hace en el servidor y con RLS. Se desactiva `cacheComponents` porque todas las vistas dependen de la sesión y de datos que cambian. El cliente con `service_role` vive en `src/lib/supabase/admin.ts` con `server-only`, así que no puede llegar al navegador. Sin variables de entorno la app compila y muestra «Falta configurar Supabase». La semilla es un script de Node (`scripts/seed.mjs`) porque además crea los usuarios de Auth; los correos de demo usan el dominio del cliente (`admin@ultracem.com`, `nombre.apellido@ultracem.com`, a pedido del usuario); por eso los usuarios se crean solo con `auth.admin.createUser` y `email_confirm: true`, sin invitaciones ni correos de confirmación, y la app no tiene flujos que envíen correos. La contraseña común sale de `SEED_DEMO_PASSWORD` (nunca en git). La versión de la app se lee de `package.json` y se muestra en el pie y en `/api/health`.
- **Fecha:** 2026-10-20

## D-20 · Pruebas del motor de cálculo con Vitest y los mismos datos de la semilla
- **Contexto:** B2 pide pruebas unitarias con las cifras del PRD y con «datos de la BD de muestra». Vitest no se instalaba por un conflicto de versiones con `@types/node@20`.
- **Opciones consideradas:** (a) `node:test` con TypeScript nativo; (b) Vitest subiendo `@types/node` a 24 (la versión de Node del equipo); (c) probar contra Supabase en vivo.
- **Elección y porqué:** **(b) Vitest** (`npm test`), con `@types/node@^24`. Las fórmulas viven en `src/lib/calculos/` como funciones puras, sin cifras fijas. Para probar «con los datos de la BD» sin depender de la red, la semilla se separó en `scripts/semilla/generar.mjs` (genera los datos, determinista) y `scripts/seed.mjs` (los carga): la prueba `datos-muestra.test.ts` usa exactamente las filas que están en Supabase y calcula con `agregados.ts`, el mismo código que usan las vistas. Las comparaciones de cortes (100 %, 80 %) usan una tolerancia de 1e-9 para que 8,00 % sea amarillo y no rojo por coma flotante.
- **Fecha:** 2026-10-20

## D-21 · Vista supervisor: rutas, lectura de datos y escritura de metas
- **Contexto:** B3 implementa A1–A5. Hay que decidir cómo se organiza la vista, cómo se leen ≈ 6.000 filas con RLS y cómo se escriben las metas sin políticas de escritura.
- **Opciones consideradas:** (a) una sola página con pestañas en el cliente; (b) rutas por sección con datos calculados en el servidor; (c) vistas SQL agregadas en Supabase.
- **Elección y porqué:** **(b)**, siguiendo el diseño «Panel del equipo / Retos y metas»: `/supervisor` (A4 + A1), `/supervisor/zonas` (A2), `/supervisor/zonas/[codigo]` (A3) y `/supervisor/metas` (A5), con barra lateral en escritorio y pestañas en móvil. Los datos se leen con la sesión del supervisor (RLS) en páginas de 1.000 filas en paralelo y se calculan con `src/lib/calculos/agregados.ts`, el mismo código probado en B2 (sin vistas SQL que duplicarían fórmulas). A5 valida con `validarMeta` en el navegador y otra vez en la acción de servidor, que además comprueba el rol admin; escribe con `service_role` (D-18), registra cada campo cambiado en `metas_historial` con `cambiado_por` y revalida las vistas para que el recálculo se vea sin recargar. La vista del asesor ya muestra su meta y su avance (base de V1) para comprobar el recálculo de A5.
- **Fecha:** 2026-10-20

## D-22 · Vista del asesor, tarea del día y puntos
- **Contexto:** B4–B6 completan la vista del asesor (V1–V6). Hay que decidir su navegación, cuándo se genera la tarea, cómo se valida la IA y cómo se evita sumar puntos dos veces sin políticas de escritura en RLS.
- **Opciones consideradas:** (a) una sola página larga; (b) secciones con barra inferior (diseño «Inicio»); (c) generar la tarea solo con el cron; (d) generarla al abrir la vista si falta, además del cron.
- **Elección y porqué:** **(b) + (d)**. Rutas `/asesor/[codigo]` (Inicio: Cemi, tarea, recordatorio, mosaicos, siguiente paso y «Mi avance»), `/clientes` (V2), `/tarea` (V3/V4) y `/logros` (V4), con barra inferior en el celular. La tarea se guarda en `tareas_dia` (única por asesor y fecha) la primera vez que se abre la vista o con el cron diario (`/api/cron/tareas`, protegido con `CRON_SECRET`). La IA (Gemini) solo corre si hay `GEMINI_API_KEY`; elige entre candidatos que salen de la BD y su respuesta se rechaza si trae ids ajenos, más de 5, cifras que no están en los datos, una cifra para un cliente sin tamaño o frases de ranking/regaño; entonces se usa el motor de reglas («Sugerencia automática»). Marcar como hecha valida en el servidor que el ítem sea del asesor y de hoy, cambia «pendiente → hecha» de forma condicionada y registra los puntos con la restricción única (`tarea_item_id`, `accion`); si fallan los puntos, la sugerencia vuelve a pendiente. El supervisor puede ver la tarea pero no marcarla. Cemi «Descansando» deja el saludo al encabezado (D3 del QA). Los resultados extra los declara el asesor (P-4).
- **Fecha:** 2026-10-20

## D-23 · Cemi variante B: logo de Ultracem vectorizado en la franja
- **Contexto:** la evaluación del diseñador (`docs/diseno/propuesta-cemi/EVALUACION.md`) mostró que Cemi se desarmaba sobre la tarjeta azul (contorno y brazos azules con contraste 1:1), que «ULTRACEM» en Barlow Condensed no se parecía al logo ni se leía a menos de ~110 px y que el festejo rebotaba sin parar.
- **Opciones consideradas:** (a) mantener el dibujo actual; (b) variante A: contorno blanco, poses por estado y la palabra trazada como letras; (c) variante B: lo mismo que A, pero con el logo de Ultracem (isotipo + palabra) vectorizado en blanco en la franja azul.
- **Elección y porqué:** **(c) variante B**, aprobada por el usuario. Es la marca real sobre el personaje y el isotipo lo hace reconocible incluso a 48 px. El componente `src/components/Cemi.tsx` mantiene su API (`estado`, `tamano`, `className`, `decorativo`) y suma `marca` opcional: desde 96 px muestra el logo completo y por debajo solo el isotipo; en las tarjetas azules (112–136 px) se fuerza `marca`. Contorno blanco tipo calcomanía para leerse sobre azul, una pose distinta por estado (Atento saluda; ¡Meta cumplida! con brazos en V, estrella y confeti) y festejo de 1,2 s una sola vez dentro del SVG, que se apaga con `prefers-reduced-motion`; se quitó el `animate-bounce` infinito. La lógica `estadoCemi()` y sus pruebas no cambian. El logo se vectorizó de `public/logo-ultracem.png` sin redibujarlo; sin `<image>` ni filtros, así que no hay ids repetidos.
- **Pendiente:** aprobación de Ultracem para usar su logo sobre la mascota (D-11) y reemplazar las constantes `LOGO_ISOTIPO` y `LOGO_PALABRA` por el SVG oficial cuando lo entreguen.
- **Fecha:** 2026-10-21

## D-24 · IA de la tarea del día: modelos de respaldo, validación por ítem y registro de fallos
- **Contexto:** en producción la tarea siempre salía como «Sugerencia automática» aunque había `GEMINI_API_KEY`. Causas: `gemini-2.5-flash` responde 404 a cuentas nuevas; con un modelo disponible, la validación rechazaba la respuesta entera por un «3» de «los 3 meses anteriores»; y `sugerirConIA` devolvía null sin decir por qué. Además, un solo modelo lento se comía todo el tiempo.
- **Opciones consideradas:** (a) cambiar solo el nombre del modelo; (b) lista de modelos de respaldo, validación ítem por ítem y registro de cada fallo; (c) quitar la validación de cifras.
- **Elección y porqué:** **(b)**, sin aflojar la regla de «no inventar» (RNF-6).
  - **Modelos:** `GEMINI_MODEL` (si está) va primero y después la lista por defecto `gemini-3.5-flash-lite` → `gemini-flash-lite-latest` → `gemini-3.8-flash` (disponibles para la llave del proyecto en octubre de 2026). Con 404, 429 o 5xx, JSON ilegible, una respuesta sin ítems válidos o un modelo que tarda más de 7 s, se prueba el siguiente; el límite total es 15 s. Con 400/401/403 (llave o petición inválida) no se prueban más. En `tareas_dia.modelo` queda el modelo que respondió.
  - **Validación:** se descartan solo los ítems inválidos (id inexistente o repetido, tipo que no corresponde al cliente, frases prohibidas, cifras que no están en sus datos, cifra de tamaño para un cliente sin ese dato) y se usa la respuesta si queda al menos uno. Única cifra de contexto permitida: el «3» de «3 meses» (la ventana del promedio que el propio prompt entrega). Los mensajes de ánimo y recordatorio pueden citar el número de sugerencias, el máximo pedido o cifras de los clientes elegidos; si no cumplen, se usan los de plantilla. El prompt pide no citar cifras innecesarias ni nombres de campos.
  - **Registro:** cada fallo sale con `console.warn("[tarea-ia] …")` (modelo, estado HTTP, tiempo agotado, JSON inválido, ítem descartado y la regla), nunca la llave ni nombres de clientes, y se ve en los logs de Vercel.
  - Se corrigió de paso un carácter de control que se había colado en la expresión que lee las cifras con punto de miles («98.765»): la validación no reconocía esas cifras.
  - **Verificado con la API real** (llave de `.env.local`): A12 y A14 obtuvieron su tarea del día con origen «ia» y modelo `gemini-3.5-flash-lite` (5 sugerencias cada una, en ~5–7 s). En otra llamada el primer modelo se colgó y, antes del límite por intento, la tarea cayó a reglas, lo que motivó el límite de 7 s por modelo.
- **Fecha:** 2026-10-21

## D-25 · Ranking semanal por departamento con premios propuestos (fuera del PRD)
- **Contexto:** el usuario pidió un ranking semanal con premios. El PRD (§05, RNF-5) prohíbe comparar al vendedor con sus compañeros en su vista; no menciona rankings con premios. **Se aparta del PRD y queda pendiente de aprobación de Ultracem.**
- **Opciones consideradas:** (a) no hacerlo; (b) ranking nacional visible para todos; (c) ranking por departamento, completo solo para el supervisor, y al asesor solo su propia posición.
- **Elección y porqué:** **(c)**, aprobado por el usuario.
  - **Semana:** lunes 00:00 a sábado 23:59:59, hora de America/Bogota (UTC−5). El domingo no cuenta.
  - **Métrica:** tareas realizadas = sugerencias de la tarea del día con `estado = 'hecha'` y `hecha_en` dentro de la semana. El cálculo recibe una lista de «realizadas», así que las futuras «actividades extra» se sumarán como otra fuente.
  - **Desempate:** puntos ganados en la semana (`puntos_eventos.fecha` de lunes a sábado); luego, quien completó antes su última tarea; por último, el nombre (orden estable).
  - **Validez:** solo hay ranking en departamentos con 3 o más asesores (`asesores.departamento_id`). Con la semilla: Atlántico (6), Bolívar (4) y Córdoba (3). Cesar, Magdalena y Sucre no tienen ranking; sus asesores siguen ganando puntos. No hay mínimo de tareas por asesor.
  - **Premios propuestos del top 3:** 1.º tarjeta de regalo Dollarcity de $60.000; 2.º bono de 50 % de descuento en gasolina (tope $80.000, válido 30 días); 3.º bono de 20 % de descuento en una boleta de cine. **La tarjeta Dollarcity es un premio monetario**, en tensión con el PRD §02 (los puntos no se convierten en dinero): por eso todo queda como propuesta, con el aviso «Premios propuestos · pendientes de aprobación de Ultracem» y sin pagos reales.
  - **Privacidad (RNF-5):** el ranking se calcula al vuelo en el servidor con el cliente de servicio. El supervisor ve la tabla completa. Al asesor solo le llega su departamento, si hay ranking, su puesto y su número de tareas, más sus propios premios; ningún nombre ni cifra de compañeros (probado en la función y en el HTML de la página).
  - **Premios:** solo el supervisor los asigna y entrega, y solo en semanas cerradas; el asesor premiado sale del recálculo del servidor, no del formulario. Se guardan en `premios_semanales` (migración 0003, únicos por semana, departamento y puesto, y por semana, departamento y asesor). Sin la tabla, el ranking se ve y «Asignar premio» queda deshabilitado con un aviso.
- **Fecha:** 2026-10-21

## D-26 · Menú de perfil con Cemi y contador de puntos en el encabezado
- **Contexto:** el usuario pidió quitar el botón «Cerrar sesión» del encabezado y mostrar los puntos del asesor en todas sus pantallas.
- **Opciones consideradas:** (a) dejar el botón de texto; (b) un ícono de usuario genérico; (c) Cemi sosteniendo el ícono de perfil, con menú desplegable.
- **Elección y porqué:** **(c)**. Cemi compacto (40 px, solo isotipo) sostiene un círculo azul con la inicial del usuario. Al pasar el mouse o con foco de teclado se inclina −8° y crece a 1,1 en 200 ms; con `prefers-reduced-motion` no se mueve. Al tocarlo se abre un menú con el nombre, el rol y «Cerrar sesión» (misma acción, solo este dispositivo). Es un botón de 48 px con `aria-label` «Abrir menú de perfil», `aria-expanded` y `aria-haspopup`; el foco va al primer ítem; se cierra con Esc (devuelve el foco), con clic fuera o al tocar fuera. En el supervisor reemplaza «Salir» (móvil) y el botón de la barra lateral (escritorio, el menú se abre hacia arriba). El **contador de puntos** va en el encabezado de todas las pantallas del asesor: estrella + puntos acumulados, texto `#A65200` sobre `#FFF0D6` (contraste 4,9:1, AA; se descartó `#B35900` porque daba 4,3:1). Cuando el supervisor abre la vista de un asesor, muestra los puntos de ese asesor. En móvil el logo baja a 84 px para que quepan contador y menú a 375 px. De paso, las pestañas del supervisor en móvil usan etiquetas cortas («Equipo», «Zonas», «Metas», «Ranking») y la activa se desplaza a la vista (D3 de QA_B11).
- **Fecha:** 2026-10-21

## D-27 · Nombres e íconos de los estados del cliente
- **Contexto:** los filtros y las insignias decían Rojo, Amarillo y Verde; el usuario pidió nombres que digan qué hacer y que los filtros se iluminen en su color.
- **Elección y porqué:** **Riesgo crítico** (rojo, ✕), **En seguimiento** (ámbar, ⚠), **Al día** (verde, ✓) y **Potenciales** (azul, −); «Todos» se queda. Los mismos nombres e íconos van en los filtros y en la insignia de cada cliente (`ESTADO_CLIENTE` en `Semaforo.tsx`), así que el estado nunca depende solo del color. El filtro activo se ilumina con fondo suave, borde de 1,5 px y texto del mismo color (pares de texto/fondo AA del manual). Los cortes no cambian (D-10). El semáforo de participación de zonas sigue diciendo Verde/Amarillo/Rojo (es otra cosa). En la lista y en el detalle van en negrita el nombre del cliente, su código («N.º A01-C002») y su teléfono.
- **Fecha:** 2026-10-21

## D-28 · Bordes de color en los mosaicos de Racha, Nivel y Puntos
- **Contexto:** en Inicio y Logros los tres mosaicos se veían iguales.
- **Elección y porqué:** borde de 2 px con los mismos radios: **Racha** naranja `#E07B00` (como la llama), **Nivel** gris azulado `#8A9BB3` y **Puntos** dorado `#E5A800` (borde del amarillo Cemi). Son colores decorativos de borde, no de semáforo, y el texto sigue siendo tinta sobre blanco.
- **Fecha:** 2026-10-21

## D-29 · Mapa de calor de zonas en SVG propio
- **Contexto:** el supervisor pidió ver de un vistazo dónde va mejor y peor cada departamento.
- **Elección y porqué:** SVG en línea con siluetas simplificadas de los 6 departamentos con datos (posición relativa real, sin librería de mapas ni GeoJSON, que pesarían y pedirían otra dependencia). Color = semáforo D-14 de la tabla; la intensidad (opacidad 0,45–1, `src/lib/calculos/mapa.ts`, con pruebas) crece con la distancia al objetivo: verde de 100 % a 130 % del objetivo, ámbar de 100 % a 80 %, rojo de 80 % a 40 %. No se dibuja el resto del país. Cada departamento lleva ícono ✓ ⚠ ✕, nombre, %, `aria-label` completo y es enfocable; la tabla debajo es la alternativa en texto. En táctil el primer toque muestra el detalle y el segundo abre la zona.
- **Fecha:** 2026-10-22

## D-30 · Ranking: solo semanas del selector y sin premio con 0 tareas
- **Contexto:** QA_B11 D1 y D2: una semana futura salía como «Provisional · semana en curso» y se podía premiar a quien no hizo tareas o cualquier semana antigua.
- **Elección y porqué:** `SEMANAS_SELECCIONABLES = 8`: solo se consultan y premian la semana actual y las 8 anteriores; otra semana en la URL muestra la actual con un aviso. `validarAsignacion` rechaza el premio si el asesor del puesto tiene 0 tareas («no aplica premio» en la tabla); la regla se valida en el servidor.
- **Fecha:** 2026-10-22

## D-31 · Filtro por departamento en Metas y barra lateral fija
- **Contexto:** en Metas había que bajar mucho entre 18 asesores, y en Inicio el menú de perfil quedaba lejos al bajar.
- **Elección y porqué:** chips «Todos» + departamentos con asesores, como enlaces a `?dep=COD` (se puede compartir y recordar; un código inválido muestra todos con aviso). La barra lateral del supervisor es `sticky` con la altura de la ventana en `lg`; en móvil no cambia.
- **Fecha:** 2026-10-22

## D-32 · Niveles recalibrados por puntos acumulados
- **Contexto:** con el catálogo, los niveles de 200 en 200 se alcanzaban en días. El usuario aprobó nuevos umbrales.
- **Elección y porqué:** Asesor en formación 0 · junior 1.000 · consolidado 3.000 · senior 6.000 · élite 10.000 puntos ACUMULADOS (nunca bajan). Se actualizan en la migración 0004 (upsert por `orden`) y en la semilla. El camino de niveles y los mensajes «te faltan N» salen de la tabla `niveles`.
- **Fecha:** 2026-10-22

## D-33 · Saldo canjeable separado del nivel
- **Contexto:** canjear premios no debe castigar el nivel.
- **Elección y porqué:** saldo = acumulados − puntos de canjes no rechazados (en revisión, aprobados y entregados restan; un rechazo devuelve el saldo). El nivel usa solo los acumulados. El contador del encabezado muestra el **saldo para canjear** (es lo que el asesor gasta y lo que mira antes de canjear); su título y el texto para lectores de pantalla dicen también los acumulados. En Inicio y Logros el mosaico «Puntos acumulados» muestra el total y, si difiere, «N para canjear». *Pendiente de aprobación de Ultracem.*
- **Fecha:** 2026-10-22

## D-34 · Catálogo de puntos editable, ilustraciones propias y fotos en Storage
- **Contexto:** el supervisor necesita administrar los premios; las tarjetas deben verse bien sin depender de fotos.
- **Elección y porqué:** tabla `premios_catalogo` (nombre, descripción, tipo merch/experiencia/descuento/donación, puntos, nivel mínimo, límite = cantidad + periodo mes/trimestre/semestre/año/total, cupo de equipo por mes opcional, ilustración o foto, «aliado por confirmar», estado activo/pausado/eliminado). Eliminar es lógico (`estado = eliminado`) para no perder el historial de canjes. Catálogo inicial de 26 premios sembrado en la migración con `on conflict do nothing` (volver a correrla no pisa ediciones). Imagen: galería interna de 26 ilustraciones SVG en la paleta de la app (Cemi donde encaja; sin logos de terceros: Olímpica, Jumbo, Éxito y Junior solo como texto) o foto subida al bucket público `premios` de Supabase Storage (JPG/PNG/WEBP ≤ 2 MB; el servidor valida tipo, tamaño y la firma real del archivo y sube con service_role; no hay políticas de escritura para clientes). `serverActions.bodySizeLimit = 3mb`. Los periodos se cuentan en calendario de Bogotá (UTC−5, como el ranking). *Catálogo pendiente de aprobación de Ultracem; los bonos no son dinero y los aliados están por confirmar.*
- **Fecha:** 2026-10-22

## D-35 · Canje atómico en la base de datos y flujo de revisión
- **Contexto:** un canje debe validar nivel, saldo, límite del periodo, cupo del equipo y premio activo sin que dos clics (o dos pestañas) canjeen dos veces.
- **Elección y porqué:** función `canjear_premio(asesor, premio)` (plpgsql, security definer, ejecutable solo por `service_role`) que toma `pg_advisory_xact_lock` por asesor y luego por premio (orden fijo, sin interbloqueos), revalida todo y registra el canje en la misma transacción. Orden de las reglas, igual en SQL y en `evaluarCanje` (TS): activo → nivel → límite → cupo → saldo. El asesor sale de la sesión, nunca del formulario; el supervisor que abre la vista de un asesor no puede canjear por él. Estados: en revisión → aprobado → entregado; rechazar (con motivo, desde revisión o aprobado) devuelve el saldo. Las transiciones se aplican con `update … where estado in (origen)` para que dos supervisores no se pisen. Confirmación en la propia tarjeta (no `confirm()`). La migración se prueba en PGlite dentro de `npm test` (`@electric-sql/pglite` como dependencia de desarrollo).
- **Fecha:** 2026-10-22

## D-36 · Puntos de muestra con un ajuste por asesor
- **Contexto:** la demo necesita asesores en todos los niveles (1 élite, 3 senior, 5 consolidado, 5 junior, 4 en formación) y a Carlos A02 en 2.980 para subir a consolidado en vivo con una visita («cliente nuevo» = +60 → 3.040).
- **Elección y porqué:** `npm run seed:puntos` (`scripts/puntos-muestra.mjs`) suma UN evento `ajuste_muestra` por asesor (id determinista, `es_muestra = true`, fecha 2026-07-31 para no tocar la racha, los puntos de hoy ni el ranking semanal) igual a objetivo − puntos reales. No borra ni cambia eventos reales; si un asesor ya supera su objetivo, solo se quita su propio ajuste. Idempotente; `--dry-run` muestra el plan sin escribir. Requiere 0004 (admite la acción `ajuste_muestra`). En Logros se lee «Puntos de muestra (demo)».
- **Fecha:** 2026-10-22

## D-37 · Antitrampa en la tarea y cliente recuperado vale 50 (actualiza D-08)
- **Contexto:** al marcar una sugerencia, el asesor elegía el resultado (recuperado, nuevo, subir pedido, municipio nuevo), lo que incentivaba declarar el que más puntos daba.
- **Elección y porqué:** un único botón «Misión completada · +N pts» por sugerencia. Los puntos los decide el SISTEMA según el tipo de misión que asignó (`tarea_items.tipo_accion`): 10 por misión completada + bono del tipo: recuperar → +50, nuevo → +50, municipio sin compra → +40, subir pedido → +20 (sin bono de sábado). En el servidor la acción solo acepta el id del ítem: si llega cualquier otro campo (resultado, tipo, puntos…) se rechaza; sigue siendo una sola vez por ítem (paso pendiente → hecha y única `(tarea_item_id, accion)`). `tarea_items.resultado` guarda el bono que asignó el sistema. **Cliente recuperado pasa de 30 a 50**, igual que nuevo, porque recuperar cuesta lo mismo o más que abrir uno nuevo. Los eventos ya guardados no se tocan. Textos: «+60 pts · cliente recuperado»; en Logros, «Misión completada» y «Bono · …».
- **Fecha:** 2026-10-22

## D-38 · Cargas con Cemi (3 animaciones elegidas por el usuario)
- **Contexto:** el usuario eligió las 3 cargas de `docs/diseno/propuesta-animaciones/carga.html` para los momentos en que la app se demora.
- **Elección y porqué:** un componente `CargaCemi` (variante 1|2|3; tamaño completo 200 px de ancho, compacto 56 px de alto y botón 40 px de alto; sobre claro o sobre azul) que usa el Cemi real (`Cemi` acepta `x`/`y` para ir anidado en la escena; no se duplican sus trazos). `role="status"`, `aria-live="polite"`, `aria-busy`; el texto rota cada 2,5 s y a los 8 s aparece «Está tardando un poco más de lo normal…». Con `prefers-reduced-motion` la escena queda quieta en su estado final (pila completa) y sin polvo ni gotas. La compacta pasa de 36–46 px a 56 px y los bultos de la #3 ya no se reducen. Ubicación: **#1 Carretilla** en los `loading.tsx` del asesor (Inicio, Clientes, Logros, Canjear) y del supervisor (todas sus secciones); en Inicio un mensaje dice «Preparando tu tarea del día…» porque la primera visita también la genera. **#2 Trompo** en el `loading.tsx` de la Tarea del día (la IA tarda 5–10 s). **#3 Pila de bultos** dentro de los botones mientras guardan (botón deshabilitado): «Misión completada», «Sí, canjear», «Guardar y recalcular» (metas), «Asignar premio» y crear/editar premio. Los esqueletos grises anteriores se retiran de esas rutas.
- **Fecha:** 2026-10-22

## D-39 · Animaciones de obra elegidas por el usuario
- **Contexto:** el usuario eligió las 20 animaciones de `docs/diseno/propuesta-animaciones/galeria.html`: primero 17, y después aprobó también #10, #12 (con la regla del muro del diseñador) y #13 (solo en el contador del encabezado).
- **Elección y porqué:** solo CSS/SVG (sin librerías), con el Cemi real (`Cemi` con `x`/`y`); la geometría pura está en `src/lib/animaciones.ts` con pruebas. Regla común: el estilo base es el estado final y la animación solo define el «desde»; con `prefers-reduced-motion` se ve el final, sin movimiento. Duraciones de 1,5 s o menos; los recuadros se cierran con ×, Esc, clic fuera o el botón, con el foco atrapado y devuelto al cerrar.
  - **#2 + #1:** al completar una misión sale un recuadro con una de 4 escenas, al azar y sin repetir la anterior (en `localStorage`), con los puntos reales («+60 pts · cliente recuperado») y la barra del camión mixer, que va del % anterior al nuevo de la tarea del día y se detiene exacto (`role=progressbar` con el valor final). Si además sube de nivel, «Seguir» lleva al recuadro del nivel. Hay una escena por cada uno de los 5 niveles de D-32 y el servidor devuelve `nivelOrden`.
  - **#7:** el botón «Misión completada» se llena de concreto mientras guarda, con la carga de bultos de B15 encima, y luego queda «Misión completada ✓».
  - **#8:** la cinta «EN OBRA» va en el borde superior de la misión pendiente, para no tapar datos, y se rompe al completarla.
  - **#3:** la cinta de inauguración sale una sola vez por asesor y periodo (`localStorage`) en Inicio y Logros cuando el cumplimiento llega al 100 %.
  - **#4:** Cemi aterriza en la tarjeta azul una vez por sesión (`sessionStorage`).
  - **#5:** la meta es la del periodo (ene–jul), en toneladas, porque la app no tiene meta mensual. El indicador muestra un trompo y un anillo que se detiene en el cumplimiento real, con insignia de estado y «Faltan N t».
  - **#6:** los mosaicos de Inicio/Logros y las cifras del panel del supervisor caen como ladrillos.
  - **#9:** los filtros de Clientes van en una fila desplazable con un indicador que se desliza, con los colores e íconos de D-27, y la lista entra escalonada.
  - **#11:** carretilla (vacío) y cono (error) en `TarjetaVacia`, `TarjetaError` y los vacíos de Clientes.
  - **#14:** camino de niveles pavimentado sobre la lista de Logros.
  - **#15:** podio solo en el ranking del supervisor (top 3 con tareas > 0).
  - **#16:** columnas en encofrado con el **cumplimiento de meta de los asesores por departamento** en el Panel del supervisor; no van en Zonas para no repetir el mapa, que mide participación de mercado.
  - **#17:** barrido de llana en la tarjeta de Metas tras guardar y en la fila del ranking con un premio asignado o entregado hace menos de 20 s.
  - **#18:** «cemento fraguando» en `Esqueleto` y en los bloques internos de Inicio y Logros, donde el ranking ahora carga aparte con `<Suspense>`. Las cargas de página siguen siendo las de Cemi (D-38).
  - **#19:** estilo global: los botones primarios (`a`/`button` con `rounded-control` y fondo azul o amarillo) muestran franja de obra al pasar el mouse y se hunden 3 px al presionar; los secundarios (`bg-superficie`) se resaltan y se encogen al 97 %.
  - **#10:** el ícono de cada insignia de estado (✓ ⚠ ✕, D-27) se enciende con un solo pulso de halo al aparecer, sin parpadeo repetido. Aplica a clientes, asesores, canjes y zonas.
  - **#12:** la racha es un muro (`estadoRacha`, con pruebas). Lleva ((n−1) mod 7)+1 ladrillos de 7 en el muro actual y floor((n−1)/7) muros terminados, en miniatura dentro de una píldora «×N» (máx. 3 dibujadas). El número no se reinicia (8, 9, 10…) y la llama va sobre el último ladrillo. El día que empieza un muro nuevo, la miniatura entra encogiéndose (0,6 s). Los textos son los del diseñador. Si la racha se corta no se derrumba nada. Va en la tarjeta de racha de Logros; el mosaico de Inicio no cambia.
  - **#13:** solo en el contador de saldo del encabezado. Compara con el último valor mostrado en la sesión (`sessionStorage`, por asesor). Si subió, los dígitos ruedan y sale «+N»; si bajó (canje), salen «−N» en rojo suave. Un canje rechazado vuelve a subir la próxima vez que se vea el encabezado. Con distinta cantidad de dígitos solo sale el chip. El lector de pantalla lee el valor final.
  - **#20:** un casco se desliza a la sección activa en la barra inferior del asesor (móvil) y el contenido entra como una losa (`template.tsx`). En las pestañas del supervisor no se puso: ya son píldoras desplazables con fondo azul y el casco no aportaba.
- **Fecha:** 2026-10-22

## D-40 · Recuadro de celebración centrado y encabezado que se oculta al bajar
- **Contexto:** en móvil el recuadro de misión o nivel salía arriba de la página: completando una misión más abajo casi no se veía. El encabezado ocupaba espacio fijo al leer.
- **Elección y porqué:**
  - **Recuadro:** se pinta con un portal en `<body>`, así ninguna tarjeta con `overflow` o `transform` rompe el `position: fixed`. Va centrado en la ventana visible (`100dvh`), empieza debajo del encabezado y, si no cabe, desplaza su contenido por dentro.
  - **Fondo bloqueado:** mientras el recuadro está abierto se bloquea el scroll del fondo solo en `<html>` y se restaura al cerrar, sin saltar de posición. No se toca `<body>`: si se bloquea, pasa a ser contenedor de scroll y el encabezado sticky deja de verse.
  - **Encabezado (asesor, y supervisor en móvil):** es `sticky` y se oculta al bajar más de 6 px y reaparece apenas se sube más de 4 px. Siempre se ve en los primeros 64 px de la página. Se desliza con una transición de 200 ms; con movimiento reducido el cambio es directo. Respeta el área segura superior.
  - **Encabezado con el recuadro abierto:** con `body[data-celebracion]` el encabezado se muestra y queda por encima del overlay (z-70 frente a 60) para que se vea el odómetro del saldo. El foco sigue atrapado en el recuadro.
  - **Anclas:** `[id] { scroll-margin-top }` evita que queden debajo del encabezado.
- **Fecha:** 2026-10-22

## D-41 · Modo oscuro con selector en el menú de perfil
- **Contexto:** el usuario pidió modo oscuro para asesor y supervisor.
- **Elección y porqué:** el menú de perfil tiene «Tema: Claro · Oscuro · Automático». La elección se guarda en la cookie `tema`.
  - **Sin parpadeo:** el layout raíz lee la cookie en el servidor y pone `data-theme` en `<html>`; «Automático» no pone nada y manda `prefers-color-scheme`.
  - **Colores:** todo sale de los tokens de `globals.css`, con su versión oscura (fondo #0D1420, tarjeta #162030, texto #E7ECF3, semáforos con texto claro sobre fondos profundos, AA).
  - **Azul de marca:** se aclara a #2F6FBF para fondos y botones con texto blanco; como texto usa #8DB8F0 (`.text-azul` y enlaces).
  - **Amarillo:** sobre amarillo el texto siempre es oscuro.
  - **Contador de puntos:** el color ámbar pasa a tokens (`puntos-*`).
  - **Ilustraciones:** Cemi y las ilustraciones de premios conservan sus colores. El logo PNG queda sobre su fondo blanco, como placa, hasta tener una versión clara del logo.
- **Fecha:** 2026-10-22

## D-42 · Mapa de Colombia completo con Natural Earth
- **Contexto:** el mapa de Zonas solo dibujaba los 6 departamentos del Caribe con siluetas a mano.
- **Elección y porqué:**
  - **Fuente:** Natural Earth Admin 1 – States, Provinces 1:10m (dominio público), descargado solo de su CDN oficial (naciscdn.org) a una carpeta temporal fuera del repo y borrado al terminar.
  - **Generación:** se filtra Colombia (32 departamentos + Bogotá D.C.) y se simplifica con mapshaper (devDependency, 12 %, conservando todas las formas). `scripts/geo/generar-colombia.mjs` lo proyecta (equirectangular, 40 px/°, corrección cos 4,5°) a paths SVG en `src/lib/geo/colombia.ts` (≈ 28 KB, sin librerías de mapas en el navegador). San Andrés y Providencia va en un recuadro arriba a la izquierda.
  - **Colores:** los 6 departamentos con asesores conservan el semáforo D-14 (ícono, tooltip, clic a municipios). Los demás, incluidos Antioquia, Bogotá, Valle y Santander aunque tengan ventas nacionales, van en gris con el tooltip «Potenciales · aún sin asesores asignados».
  - **Vistas:** la inicial se enfoca en el Caribe para que se lea a 375 px; «Ver todo el país» muestra los 33 con solo el ícono de estado en el Caribe.
  - **Atribución:** «Mapa: Natural Earth» en el pie del mapa, en la leyenda y en el README.
- **Fecha:** 2026-10-22

## D-43 · La barra de la misión diaria es el camión mixer
- **Contexto:** el usuario pidió que el avance de la tarea del día se vea con el camión mixer de la animación #2.
- **Elección y porqué:** la tarjeta azul de la tarea, en Inicio y en Tarea, usa `BarraMixer` a todo el ancho, debajo de Cemi.
  - **Animación:** al cargar queda quieta en el valor actual. Cuando cambia, por ejemplo al completar una misión, el camión vierte cemento desde el % anterior hasta el nuevo y se detiene ahí.
  - **Valor anterior:** el último valor mostrado se guarda al terminar la animación, no al empezar, para que el doble montaje de React en desarrollo no la anule.
  - **Color de la cabina:** sobre la tarjeta azul la cabina del camión va clara para que se distinga.
  - **Accesibilidad:** `role="progressbar"` con `aria-valuenow` final; con movimiento reducido el cambio es directo.
- **Fecha:** 2026-10-22

## D-44 · Borde de estado en las tarjetas de clientes
- **Contexto:** que el estado de cada cliente se vea de un vistazo al recorrer la lista.
- **Elección y porqué:** cada tarjeta de Clientes lleva un borde izquierdo de 4 px con el relleno del semáforo: rojo (riesgo crítico), ámbar (en seguimiento), verde (al día) y el azul de marca para los potenciales. Usa variables, así funciona igual en modo oscuro, y la insignia con ícono y texto sigue diciendo el estado.
- **Fecha:** 2026-10-22

## D-45 · Avisos de Cemi: campanita, Web Push y reloj en Supabase
- **Contexto:** el usuario aprobó avisos de Cemi para asesores y supervisor (canal C).
- **Elección y porqué:**
  - **Canales:**
    - **Campanita:** va en el encabezado, con contador e historial, y funciona siempre, incluso sin llaves.
    - **Web Push:** usa un service worker (`public/sw.js`) y la librería `web-push` en el servidor, con llaves VAPID por variables de entorno (`npm run vapid` las genera; nunca en archivos de git).
    - **App instalable:** `manifest.webmanifest` con íconos de Cemi generados del componente real (`npm run iconos`), necesario para recibir avisos en iPhone.
    - **Permiso del navegador:** no se pide al cargar. Primero Cemi pregunta «¿Te aviso cuando tengas la tarea lista?» y solo con «Sí, avísame» se pide.
  - **Tipos:**
    - Asesor: 1 tarea lista (7:30), 3 racha en riesgo (16:00, si no hay misiones hoy), 4 a 100 puntos o menos del siguiente nivel (12:00), 5 premio desbloqueado no canjeado que alcanza con el saldo (12:00), 6 estado del canje y 8 premio semanal (inmediatos).
    - Supervisor: 11 canjes por aprobar (12:00) y 12 asignar premios (lunes 8:00).
  - **Reglas** (`src/lib/notificaciones/reglas.ts`, con pruebas):
    - Máximo 3 por usuario y día. Los inmediatos cuentan pero siempre pasan.
    - Push solo de 7:00 a 19:00 de lunes a sábado (Bogotá). Lo inmediato fuera de horario o silenciado queda en la campanita sin push.
    - Sin repetir la misma clave el mismo día (único en la tabla).
    - Se respetan «Pausar todo» y los tipos silenciados (página «Avisos de Cemi», desde el menú de perfil o la campanita).
  - **Textos:** plantillas fijas con 3 o más variaciones por tipo, elegidas de forma estable por usuario y día (sin IA). Tono de Cemi, cercano y sin regaño. Una prueba vigila que no aparezcan palabras de regaño ni de comparación con compañeros. El premio semanal solo dice «Quedaste N.º en tu departamento».
  - **Reloj:** `pg_cron` + `pg_net` en Supabase llaman a `/api/cron/notificaciones` con `Authorization: Bearer CRON_SECRET`. La URL y el secreto se leen de Vault (`app_url`, `cron_secret`), no van en la migración. Los trabajos van en UTC: 12:30, 17:00 y 21:00 de lunes a sábado, y 13:00 los lunes.
  - **Base de datos:** migración 0005, idempotente. RLS: cada usuario lee lo suyo y solo el servidor escribe. Probada en PGlite sin pg_cron ni pg_net, que la migración omite donde no existen.
- **Fecha:** 2026-10-22

## D-46 · Logo vectorial que se adapta al tema
- **Contexto:** el PNG del logo quedaba como placa blanca en modo oscuro.
- **Elección y porqué:** los encabezados (asesor, supervisor y login) usan `LogoUltracem`. Es un SVG con los mismos trazos vectorizados que ya usa Cemi (`LOGO_ISOTIPO` + `LOGO_PALABRA`, exportados de `Cemi.tsx`, sin redibujar), con `fill="currentColor"` y el color del token `--tinta`: oscuro en modo claro y casi blanco en modo oscuro (también en «Automático»). Accesible como `role="img"` con el nombre «Ultracem». El PNG queda en `public/` solo como referencia del vectorizado.
- **Fecha:** 2026-10-23

## D-47 · Filtros compactos sin barra de desplazamiento
- **Contexto:** los filtros de Clientes y del catálogo mostraban una barra de desplazamiento horizontal.
- **Elección y porqué:**
  - **Clientes:** cada filtro inactivo muestra solo su ícono (✕ ⚠ ✓ −, y tres líneas para «Todos») y, desde 400 px, su número en pequeño. El filtro elegido se despliega con ícono, nombre y número; el texto aparece con una transición de ancho (300 ms).
  - **Indicador deslizante (#9):** sigue al filtro activo mientras crece (ResizeObserver).
  - **Ancho:** la fila cabe en 375 px sin desplazamiento.
  - **Accesibilidad:** cada filtro tiene `aria-label` y `title` completos, por ejemplo «Riesgo crítico: 7 clientes». Al ser enlaces de navegación marcan el activo con `aria-current`, no con `aria-pressed`, que no es válido en un enlace.
  - **Catálogo y bandeja de canjes:** los filtros pasan a varias filas (`flex-wrap`) en lugar de desplazarse.
  - **Utilidad global:** `.sin-scrollbar` oculta la barra donde haga falta.
- **Fecha:** 2026-10-23

## D-48 · Canje directo, sin aprobación del supervisor
- **Contexto:** el usuario pidió que el canje quede confirmado al instante, sin que el supervisor lo apruebe. Reemplaza el flujo de revisión de D-35.
- **Elección y porqué:**
  - **Migración `0006_canje_directo.sql`** (idempotente; la corre el usuario): `canjear_premio()` inserta el canje ya confirmado (`estado = 'aprobado'`, `revisado_en` = ahora), con las mismas reglas, el mismo orden y los mismos bloqueos de D-35, y descuenta el saldo. Los canjes que quedaron «en revisión» pasan a confirmados. Los estados `en_revision` y `rechazado` siguen permitidos para no perder historial.
  - **Asesor:** ve «¡Canje confirmado! El supervisor te avisará cuando lo entregue.» y el estado «Confirmado» en «Mis canjes».
  - **Supervisor:** ya no aprueba ni rechaza. La bandeja filtra por «Por entregar» (confirmados y antiguos en revisión), «Entregados», «Rechazados» (solo si hay) y «Todos», y tiene «Marcar entregado», que guarda la fecha.
  - **Avisos:** se quita el 11 («canjes por aprobar»). El 6 avisa «canje confirmado» al canjear y «premio entregado» al marcarlo.
  - **Sin 0006:** la app funciona igual con la función anterior; el texto de confirmación lo pone el servidor y el supervisor puede entregar canjes «en revisión».
- **Fecha:** 2026-10-23

## D-49 · Muro de racha de la semana (lunes a viernes) con bonus de sábado
- **Contexto:** el muro de 7 ladrillos (D-39 #12) no encajaba: la gente no trabaja 7 días.
- **Elección y porqué:** `muroSemana()` (`src/lib/animaciones.ts`, con pruebas) dibuja el muro de la SEMANA ACTUAL en hora de Bogotá.
  - **Casillas:** 5, de lunes a viernes, rotuladas L M X J V. Cada día con al menos una misión pone su ladrillo; el de hoy cae animado. Los días que vienen quedan punteados.
  - **Sábado:** si trabajó, aparece encima un ladrillo dorado de bonus. No es obligatorio y no rompe nada.
  - **Semanas completas:** las semanas 5 de 5 seguidas de la racha actual se muestran arriba en miniatura (máx. 3) dentro de la píldora «×N». La miniatura entra el lunes. Solo cuentan si la racha sigue viva: ningún día hábil ya pasado de esta semana sin actividad. El domingo pertenece a la semana que terminó.
  - **Número de la racha:** sigue D-09, sin cambios.
  - **Textos:** «Semana: k de 5», «¡Semana completa!» y «+ bonus de sábado». Si la racha se corta no se derrumba nada.
- **Fecha:** 2026-10-23

## D-50 · Chat con Cemi: consultas con IA y acciones con tarjeta de confirmación
- **Contexto:** el usuario pidió un chatbot que responda preguntas y haga acciones: completar misiones, consultar el nivel y canjear puntos para el asesor; avances, ventas y gestión para el supervisor.
- **Opciones consideradas:** ubicación (botón flotante, pestaña propia o asistente neutro); ejecución de acciones (directa, con confirmación o mixta); modelo (Gemini actual o Claude); preguntas de ventas (consultas predefinidas, con gráficos o SQL libre); historial (sesión o guardado).
- **Elección y porqué:**
  - **Cemi en un botón flotante** en las vistas del asesor y del supervisor: mantiene la marca y está a un toque desde cualquier pantalla.
  - **Gemini**, con la misma llave y la misma cadena de modelos de respaldo de D-24, siempre en el servidor. Sin costo nuevo.
  - **La IA consulta, no escribe.** Usa herramientas de lectura que reutilizan los mismos cargadores y cálculos de las pantallas (`cargarDatosAsesor`, `cargarDatosSupervisor`, catálogo, ranking). El asesor de las herramientas sale siempre de la sesión, nunca de lo que diga la IA.
  - **Acciones con tarjeta de confirmación.** La IA solo propone (completar misión, canjear, marcar canje entregado, editar meta, asignar premio del ranking); el servidor valida la propuesta y la tarjeta llama a la MISMA acción de servidor de las pantallas. Se conservan la antitrampa (D-37), el canje atómico (D-35/D-48), la validación de metas y el ranking (D-25).
  - **Ventas con consultas predefinidas y gráficos.** La IA elige consulta y filtros; las cifras y el gráfico salen de la base y el servidor los adjunta. No hay SQL libre.
  - **Cifras validadas** como en D-24: toda cifra del texto debe estar en los resultados de las herramientas; si no, se pide reescribir una vez y, si sigue mal, se muestran solo los datos.
  - **Privacidad del asesor:** solo sus datos; sin rankings ni comparaciones con compañeros (mismas frases prohibidas de D-24).
  - **Historial solo de la sesión:** vive en el navegador y no se guarda en la base.
  - **Texto y voz.** El dictado usa la Web Speech API (es-CO) y el botón solo aparece si el navegador lo soporta.
  - **Límite de 50 mensajes por usuario al día** (migración `0007_chat.sql`), para que nadie agote la cuota del equipo. Sin la migración, el chat funciona sin límite.
  - **Modo atajos:** sin llave, con error de Gemini o al llegar al límite, Cemi lo avisa y muestra botones que responden sin IA.
  - **Temas:** datos propios, cómo funciona la app y consejos de venta con base en los datos del cliente. No se habla de productos Ultracem hasta tener una ficha confiable.
- **Fecha:** 2026-10-23

## D-51 · Chat «texto que se vierte»: respuesta palabra por palabra, chips de cifras y gráfico que se dibuja
- **Contexto:** el usuario pidió un chat más dinámico y ordenado. Se le presentaron 3 variantes en `docs/diseno/propuesta-chat/` (A obra ordenada, B texto que se vierte, C sugerencias en cascada) con referencias de ChatGPT, Claude, iMessage e Intercom. Eligió **B**.
- **Elección y porqué:**
  - **Texto vertido en el cliente** (`src/lib/chat/vertido.ts`, `TextoVertido.tsx`): la respuesta, ya validada por el servidor, aparece a 70 ms por palabra con cursor, acelerando para no pasar de 3 s. Nunca se muestra texto sin validar: Gemini responde completo y el efecto es solo visual.
  - **Chips de cifras:** toda cifra es-CO con su unidad (t, %, pts, días) salta como chip amarillo. Los conteos del 0 al 10 sin unidad («3 ideas») no son chip. Las cifras nunca se animan «contando» desde cero (se leería un número falso a medio camino).
  - **Entrada con resorte** desde el lado de quien habla, una sola vez (no se repite al hacer scroll). El «pensando» se muestra **mínimo 300 ms** aunque la respuesta sea instantánea.
  - **Gráfico que se dibuja:** la línea se traza (`stroke-dasharray`) y los puntos aparecen en orden; las barras crecen desde la izquierda. Gráficos y tarjetas aparecen cuando el texto terminó de verterse.
  - **Botón que se llena de concreto** mientras guarda y **sello «HECHO»** en la tarjeta confirmada. Las tarjetas siguen usando la misma acción de servidor (D-50): solo cambia cómo se ven.
  - **Movimiento reducido:** `prefers-reduced-motion` muestra todo de una vez, sin cursor ni trazos. El mensaje de bienvenida y los errores no se vierten.
  - A y C quedan como propuesta en `docs/diseno/propuesta-chat/PROPUESTAS.md`. `npx create-video@latest` (Remotion) no se instaló: es para renderizar videos, no para animar la interfaz; sirve para un video demo si se aprueba.
- **Fecha:** 2026-10-23

## D-52 · Iconos generados para los premios del catálogo
- **Contexto:** el usuario pidió mejores iconos para los premios de «Canjear». Las ilustraciones SVG de D-34 eran correctas pero planas y poco atractivas.
- **Elección y porqué:**
  - **26 iconos generados con Google Flow (Nano Banana 2.1)** con un mismo estilo: ícono vectorial plano, paleta azul `#0B4A94` y amarillo `#FFC20E` con grises, fondo blanco, sin texto ni logos ni personas. Dos variantes por premio y se eligió una a ojo (hoja de contactos).
  - Guardados en **`public/premios/<clave>.webp`** (512 × 512, ≈ 300 KB en total) y versionados en el repositorio: no dependen de Supabase Storage ni de la base.
  - **Prioridad:** foto subida por el supervisor → icono generado (`iconoLocalPremio`) → ilustración SVG de D-34. Un premio nuevo sin foto sigue con la ilustración. `imagenPremio()` en `src/lib/datos/catalogo.ts` resuelve el orden; la página de edición del premio sigue mostrando solo la foto subida.
  - La ilustración SVG se mantiene como respaldo y para premios sin clave.
- **Fecha:** 2026-10-23

## D-53 · Vida en la interfaz: nubes, sombras, barra, pie con Cemi, Cemi asomando, filtro único, confeti y cierre del día
- **Contexto:** el usuario pidió ocho cambios para que la app se sienta menos plana y Cemi tenga más presencia, con dos referencias: nubes flotando sobre un fondo cielo (más grises de noche) y un pie con efecto parallax.
- **Elección y porqué:**
  - **Nubes de fondo (`Nubes.tsx`):** seis nubes SVG que cruzan la pantalla en 110–190 s, detrás de todo (capa fija con z negativo; el fondo pasa de `<body>` a `<html>` para que se vean). Colores `--nube`/`--nube-sombra`: blancas de día y gris azulado en modo oscuro. Con movimiento reducido quedan quietas.
  - **Sombra en todas las tarjetas:** una regla sobre `.rounded-tarjeta.bg-superficie` (y las amarillas) con `--sombra-tarjeta`, azulada de día y negra de noche. No hubo que tocar cada tarjeta.
  - **Barra inferior:** el ícono salta al activarse, se encoge al tocar y se eleva al pasar el mouse; la etiqueta activa entra con fundido. El casco que se desliza (D-39 #20) sigue igual.
  - **Pie con banda de obra (`Pie.tsx`):** cielo con nubes que se desplazan y parallax (`background-attachment: fixed` solo en escritorio con mouse), suelo con cinta de obra y Cemi trabajando con la llana mientras cambia de accesorio cada 3 s: gafas, corbatín y trofeo.
  - **Cemi asomando (`CemiAsoma.tsx`):** en Clientes, Tarea, Logros y Canjear, Cemi sube desde detrás de la primera tarjeta y se queda mirando con un vaivén; solo se ve el casco y los ojos (contenedor recortado sobre el borde superior).
  - **Filtro único del catálogo (`FiltroCatalogo.tsx`):** un botón «Filtrar» con contador abre un menú con las secciones Niveles y Categoría; los filtros siguen siendo enlaces por URL (sin JS también funcionan) y se muestra «Quitar filtros» con los activos.
  - **Confeti (`Confeti.tsx`):** 42 papelitos deterministas caen desde arriba al completar una misión y al cerrar el día; no bloquea nada y se omite con movimiento reducido.
  - **Cierre del día:** `marcarSugerencia` devuelve `pendientes` (contadas en la base). Con 0, la celebración añade un paso final `dia`: Cemi «¡Meta cumplida!» saltando con estrellas, «¡Tareas del día completadas!» y «Has completado tus tareas del día». Aplica también desde la tarjeta del chat. El % de la barra queda solo de respaldo.
- **Fecha:** 2026-10-23

## D-54 · Supervisor: filtro por nombre y estado en las listas de asesores y botón de cambios recientes en Metas
- **Contexto:** el usuario pidió filtros por nombre y por estado («en riesgo», etc.) en las listas del administrador, y en Metas un botón a la derecha de los filtros de zona, azul y cuadrado con esquinas redondeadas, que muestre los cambios recientes.
- **Elección y porqué:**
  - **`FiltroAsesores`** (panel «Avance por asesor» y Metas): búsqueda por nombre o código y chips Todos · Cumple · En riesgo · Crítico. **Filtra en el navegador al instante** sobre la lista ya cargada (`TablaAvance`, `ListaMetas`): cada navegación al servidor volvía a leer y calcular todos los datos y tardaba segundos. La URL se actualiza con `history.replaceState` (`?q=&estado=`) sin recargar, y el servidor aplica los mismos filtros al pintar la primera vez, así un enlace compartido llega filtrado. Muestra «N de 18 · Quitar filtros».
  - La lógica es pura (`filtrarAsesores`, `leerFiltros`, `urlConFiltros` en `src/lib/calculos/filtros-asesores.ts`, con pruebas): sin tildes ni mayúsculas, varias palabras, y un estado desconocido se ignora. En el panel la numeración conserva la posición del orden completo.
  - **`CambiosRecientes`**: botón azul de 44 × 44 px con esquinas redondeadas (`rounded-control`), ícono de reloj y contador amarillo, a la derecha de los chips de departamento (en móvil baja a su propia fila). Abre un panel con los últimos 10 cambios de metas (quién, campo, de → a, fecha). Se cierra con Esc, clic fuera o ×. Reemplaza la tarjeta «Cambios recientes» que iba al final de Metas.
- **Fecha:** 2026-10-23

## D-55 · Visitas extra desde «Mis clientes»: hasta 3 al día, 5 puntos, solo clientes en riesgo, en seguimiento o potenciales
- **Contexto:** la sección «Mis clientes» solo servía para mirar. El usuario pidió que el asesor pueda hacer hasta 3 tareas extra al día fuera de la tarea diaria, que den puntos pero menos que las misiones, que solo pueda elegir clientes en riesgo, potenciales o en seguimiento que no estén ya en la tarea de hoy, y que no se pueda abusar de los puntos.
- **Elección y porqué:**
  - **Qué es:** una «visita extra» a un cliente desde el detalle del cliente en «Mis clientes». Vale **5 pts** fijos (una misión da 10 + bono de 20 a 50), así la tarea diaria sigue siendo lo principal. Hasta **3 al día** (hora de Bogotá); el encabezado muestra tres casillas «1 de 3 · +5 pts cada una».
  - **Quién aplica:** clientes con semáforo rojo (riesgo crítico), amarillo (en seguimiento) o potenciales. Los verdes no (ya están al día). El estado lo calcula el **servidor** con las ventas reales (`ClienteCalculado`), nunca lo declara el navegador; se guarda en `visitas_extra.estado_cliente` para la trazabilidad.
  - **Antiabuso:** (1) el cliente no puede estar en la tarea de hoy (sería cobrar dos veces la misma visita); (2) un mismo cliente solo recibe una visita extra cada **7 días** (sin esto, el asesor visitaría los mismos 3 clientes rojos cada día); (3) tope de 3 al día; (4) una sola vez por cliente y día (única `(asesor_id, cliente_id, fecha)`); (5) el formulario solo manda el id del cliente, como en D-37: cualquier otro campo se rechaza y los puntos los fija el servidor; (6) todo se comprueba de nuevo en la base dentro de `registrar_visita_extra()` (una transacción con bloqueo por asesor y día), así dos envíos a la vez no pasan el tope; (7) `puntos_eventos.visita_extra_id` único: no se suma dos veces. Las visitas extra **no cuentan para la racha** (sigue dependiendo de las misiones) ni reemplazan la celebración del día.
  - **Dónde se ve:** botón «Visita extra · +5 pts» en el detalle del cliente; si no aplica, dice por qué (al día, ya en la tarea, ya visitado hoy / esta semana, tope). Al registrarla: confeti, «+5 pts», «Llevas 2 de 3 hoy» y, si sube de nivel, la celebración de nivel. En Logros aparece como «Visita extra a un cliente». El supervisor ve la lista pero no el botón.
  - **Migración `0008_visitas_extra.sql`** (idempotente, probada en PGlite): tabla `visitas_extra` con RLS (el asesor lee las suyas, el supervisor todas, solo el servidor escribe), nueva acción `visita_extra` en `puntos_eventos`, columna `visita_extra_id` y la función. Sin la migración, «Mis clientes» funciona como antes (sin el botón) y la acción avisa que aún no está habilitada.
- **Fecha:** 2026-10-23

## D-56 · Chat con Cemi en el celular: sin zoom al escribir y el panel sigue al teclado
- **Contexto:** al abrir el chat en el celular la pantalla «se deformaba»: al tocar el campo de texto el navegador hacía zoom y, con el teclado abierto, la página se desplazaba y el campo quedaba tapado.
- **Elección y porqué:**
  - **Campo de 16 px en móvil** (15 px en escritorio): iOS hace zoom automático en cualquier campo con letra menor de 16 px. Se mantiene la posibilidad de ampliar la página con los dedos (no se bloquea `maximum-scale`, por accesibilidad). `touch-action: manipulation` evita el zoom por doble toque.
  - **El panel mide lo que se ve:** en móvil su altura y su posición se toman de `visualViewport` (alto y desplazamiento) y se actualizan con el teclado; `100dvh` como respaldo. La página de atrás queda con `overflow: hidden` mientras el chat está abierto y se fuerza `scrollTo(0, 0)`, así iOS no desplaza el fondo. La lista de mensajes usa `overscroll-behavior: contain` para que el rebote no mueva la página.
  - **`interactive-widget=resizes-content`** en la etiqueta viewport: en Android (Chrome 108+) el área visible se encoge con el teclado en vez de taparlo.
- **Fecha:** 2026-10-23
