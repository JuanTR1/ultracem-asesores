# QA · App desplegada https://ultracem-mvp.vercel.app/

- **Fecha:** 20 oct 2026 · **Probador:** QA (caja negra, navegador integrado)
- **Alcance:** app desplegada aparte por el equipo («Ultracem Sales Quest | Gestión Comercial»). No se tiene su código; se revisó el bundle público (`/assets/index-BgOw5LTm.js`) solo en busca de llaves y de la lógica del login.
- **Referencias:** `docs/PRD.txt` §07, `docs/REQUISITOS.md`, `docs/ENTREGABLES_DIA2.md`, `DECISIONES.md` (D-08, D-15, semáforos, tono).
- **Capturas:** `docs/qa/capturas_ultracem-mvp/` (01 vista asesor, 02 ranking, 03 nivel, 04 vista admin, 05 móvil 375 px).

## Veredicto: **RECHAZADO**

La interfaz es vistosa, responde a 375 px y no tiene errores de consola, pero **todo es dato quemado en el cliente**: no hay ni una petición a base de datos o API (modo «Offline (Demo)»), nada persiste al recargar, no hay IA, faltan 3 de los 6 pasos de la demo (departamentos atacar/defender, municipios, editar metas) y las cifras del KPI no son las del PRD. Además rompe reglas de producto decididas: ranking y comparación con compañeros en la vista del vendedor, catálogo de premios canjeables por dinero, semáforos con umbrales distintos y nombres/puntos de nivel diferentes a D-08.

## 1. Recorrido de los 6 pasos de la demo (PRD §07)

| # | Paso | Resultado | Evidencia |
|---|------|-----------|-----------|
| 1 | Admin ve KPI de participación, asesores ordenados por avance y departamentos ordenados por oportunidad | ⚠️ parcial | Vista Admin muestra «7,83 %» y 6 asesores ordenados por % cuota. Pero el KPI es «Participación regional (Caribe)» con base 14.485,5 t / 185.000 t (PRD: 364.322 / 4.653.177). «Faltan 4.014,5 t» en vez de ≈ 100.996 t. Departamentos (5 «subregiones») sin oportunidad en t y no ordenados por ella. 6 asesores en vez de 18. Captura 04. |
| 2 | Admin revisa brecha por municipio y departamentos «atacar»/«defender» | ❌ | `document.body.innerText` no contiene «atacar», «defender», «municipio» ni «oportunidad» en la vista Admin. |
| 3 | Admin cambia la meta de un asesor y el avance se recalcula | ❌ | No existe control de edición (solo hay un `range` del «Simulador de cuota» corporativo y un `select` de zona). El simulador sí recalcula (meta 12 % → faltan 7.714,5 t, correcto aritméticamente) pero no edita metas de asesor ni guarda nada. |
| 4 | Vendedor ve cuánto le falta, su aporte a la meta y sus clientes por color | ⚠️ parcial | «142,6 t faltantes · 68 % · 303,4/446 t» y clientes con colores (Riesgo crítico / Seguimiento / Al día). Falta el **aporte a la meta de participación (≈ 5.611 t)**. Captura 01. |
| 5 | Tarea del día con clientes sugeridos **por la IA** y la razón | ⚠️ parcial | «Tareas de Hoy» con 4 clientes y razón («47 días sin comprar (límite: 45)»). No hay ninguna llamada a IA (ver red); el texto es fijo en el bundle. |
| 6 | Marca la tarea como hecha → suma puntos → avanza en niveles | ⚠️ parcial | «Registrar visita» → «Confirmar» suma +50 (1.240 → 1.290 pts) y aparece en «Visitas registradas en esta sesión». Pero: la tarea no se marca como hecha (sigue en la lista y se puede repetir), las toneladas faltantes y «3/6 visitas» no cambian, la barra de nivel no se mueve (62 % fijo, «Faltan 760 pts» sigue igual) y **al recargar vuelve a 1.240 pts**. |

## 2. Funcionalidad buena (ENTREGABLES_DIA2)

| Funcionalidad | Punta a punta | BD real | Valida entradas | Carga / vacío / error | Se entiende sola |
|---|---|---|---|---|---|
| Login con roles | ❌ decorativo: al abrir la URL entra directo como Milena sin sesión; el modo demo acepta cualquier correo y clave ≥ 6 caracteres | ❌ sin Supabase configurado | ✅ correo y clave requeridos, formato y longitud | ⚠️ solo error de validación | ✅ |
| Vista asesor «Hoy & Metas» | ⚠️ | ❌ quemado | n/a | ❌ sin estados | ✅ |
| Registrar visita (+puntos) | ⚠️ no persiste | ❌ | ⚠️ `min=0.1` bloquea −5, pero **acepta toneladas vacías con «Hizo pedido»** | ⚠️ toast de éxito; sin error | ✅ |
| Mis clientes (filtros + búsqueda) | ✅ | ❌ | ✅ | ✅ vacío: «No se encontraron clientes…» | ✅ |
| Ficha de cliente (regla que lo puso en rojo) | ✅ | ❌ | n/a | ❌ | ✅ muy clara |
| Vista Admin (KPI, asesores, zonas, simulador, filtro) | ⚠️ | ❌ | ✅ el `range` está acotado 8–15 % | ❌ | ✅ |

Ninguna funcionalidad cumple los 4 criterios: **0 de 3 funcionalidades buenas** (todas fallan «usa la base de datos real»).

## 3. Móvil (375 px) y escritorio

| Criterio | Resultado | Evidencia |
|---|---|---|
| Sin scroll horizontal de página a 375 px | ✅ | `document.documentElement.scrollWidth = 375` en vista asesor y admin. Las pestañas se desplazan dentro de su contenedor. Captura 05. |
| Escritorio legible | ✅ | Capturas 01 y 04. |
| Cambio de vista en móvil | ✅ | El conmutador Asesor/Admin se esconde, pero el menú de perfil lo ofrece. |

## 4. Consola, red y seguridad

| Criterio | Resultado | Evidencia |
|---|---|---|
| Errores de consola | ✅ | `read_console_messages`: «No console logs» en todas las pestañas. |
| Peticiones a BD/API | ❌ | Solo `GET /`, `index-BgOw5LTm.js`, `index-CyxwjO1k.css`. Ninguna petición tras registrar visita, filtrar o cambiar de vista. |
| Llaves en el bundle | ✅ | Búsqueda en el bundle (588 KB): `sk-` solo en `marker-start` (falso positivo), `AIza` 0, `service_role` 0, `openai/anthropic/gemini` 0. El único `eyJ…` es el *placeholder* del campo de configuración. |
| Credenciales de demo en el bundle | ⚠️ | El bundle rellena `admin@ultracem.co / [contraseña de demo]` y `milena.ospino@ultracem.co / [contraseña de demo]` al elegir rol. Son de demo, pero no deben coincidir con usuarios reales si se conecta Supabase. |
| Formulario «Configuración Supabase» en la UI | ⚠️ | Pide al usuario final la URL y la anon key; no es para producción. |

## 5. Textos, fechas y reglas de producto

| Criterio | Resultado | Evidencia |
|---|---|---|
| Fechas | ❌ | «Octubre 2024», «Meta Octubre 2024», «Cierre Octubre 2024», gráfica «2024 May–Oct». Hoy es 20 oct 2026. |
| Nombre de la app | ❌ | «ULTRACEM Sales Quest»; decisión: «Ultracem \| Asesores». |
| Sin comparar al vendedor con compañeros | ❌ | Vista asesor: pestaña «Ranking Zona» con podio (Andrés Polo 91 %, Luz Vega 84 %, Kelly Rangel 77 %) y «A solo 9 % del podio»; chip «Rank #3 de la zona»; «Top 8 % Nacional». Captura 02. |
| Sin regaño | ✅ | Tono neutro («Riesgo crítico», «Caída de volumen»). |
| Fuera de alcance: premios canjeables | ❌ | «Catálogo Premios»: bonos Éxito/Sodexo $50.000, Terpel/Primax $100.000, botas, smartwatch; «1.290 pts ≈ $129.000 COP». Contradice D-08 y REQUISITOS §4.6 («ningún punto se convierte en dinero»). Además usa marcas de terceros. |
| Niveles (D-08) | ❌ | «Nivel 3: Maestro de Obra» en cabecera vs «Nivel 3 de 5: Oficial Titanio · Próximo rango: Maestro de Obra» en Mi Juego. Debería ser Asesor en formación → junior → consolidado → senior → élite, uno cada 200 pts. Captura 03. |
| Puntos (D-08) | ❌ | Hizo pedido +50, Promete +20, No estaba +5, Compra a otro +10. Decidido: tarea 10, recuperado 30, nuevo 50, pedido 20. |
| Semáforo de asesor (≥100 cumple, 80–99 riesgo, <80 crítico) | ❌ | Clases leídas del DOM: 91 % y 84 % en verde (`text-emerald-700`); 77 % y 68 % en amarillo (`#7c5800`); solo 64 % y 59 % en rojo. Esperado: 91 y 84 amarillo; 77, 68, 64, 59 rojo. |
| Semáforo de participación (≥10 verde, 8–9,99 amarillo, <8 rojo) | ❌ | 7,83 % en blanco; departamentos 12,4 / 8,9 / 6,8 / 5,4 / 4,1 % todos en el mismo azul `#003b7a`. |
| La app no inventa datos | ⚠️ | Cuotas de competidores (Argos 41,2 %, Cemex 25,4 %, San Marcos 11,5 %) y mercado Caribe de 185.000 t no están en el PRD. |

## 6. Navegación por todas las pestañas

✅ «Hoy & Metas», «Mis Clientes», «Mi Juego & Nivel», «Ranking Zona», «Catálogo Premios», Vista Admin, filtro de zona, «Ordenar», «Notificar», ficha de cliente, cerrar sesión y volver: nada se rompe y no hay errores de consola.

## Defectos

**D1 · Bloqueante · Datos quemados, sin base de datos ni persistencia**
- Pasos: abrir la app → registrar una visita (1.240 → 1.290 pts) → recargar.
- Esperado: el dato se guarda en Supabase y se lee de la BD. Obtenido: no hay peticiones de red; al recargar vuelve a 1.240 pts. Todo el contenido está en el bundle.
- Probable: falta configurar `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` en Vercel y conectar las lecturas/escrituras.

**D2 · Bloqueante · Faltan los pasos 2 y 3 de la demo**
- Pasos: Vista Admin → buscar municipios, «atacar/defender» o editar la meta de un asesor.
- Esperado: brecha por municipio, departamentos en atacar/defender (zona sobre su objetivo → oportunidad 0 y «Defender»), formulario validado para cambiar la meta y recálculo. Obtenido: no existen.

**D3 · Bloqueante · KPI y cifras del PRD incorrectas**
- Pasos: Vista Admin → tarjeta del indicador.
- Esperado: 364.322 / 4.653.177 = 7,83 % nacional, oportunidad ≈ 100.996 t, aporte ≈ 5.611 t por asesor (18 asesores). Obtenido: 14.485,5 / 185.000 t «regional Caribe», faltan 4.014,5 t, 6 asesores; el aporte por asesor no aparece en ninguna vista.

**D4 · Mayor · Ranking y comparación con compañeros en la vista del vendedor**
- Pasos: Vista Asesor → «Ranking Zona»; cabecera «Rank #3 de la zona»; «Mi Juego» → «Top 8 % Nacional».
- Esperado (RNF-5): el vendedor nunca se compara con compañeros; los rankings solo en la vista admin. Obtenido: podio con nombres y % de otros asesores y «A solo 9 % del podio». Además, inconsistente: la cabecera dice #3 y el ranking #4.

**D5 · Mayor · Catálogo de premios canjeables por dinero (fuera de alcance)**
- Pasos: «Catálogo Premios».
- Esperado: premios simbólicos (insignias, mención). Obtenido: bonos en pesos con marcas reales y la equivalencia «1.290 pts ≈ $129.000 COP».

**D6 · Mayor · Semáforos con umbrales equivocados**
- Esperado: asesor ≥100 verde, 80–99 amarillo, <80 rojo; participación ≥10 verde, 8–9,99 amarillo, <8 rojo. Obtenido: 84 % en verde, 77 % y 68 % en amarillo; participación y departamentos sin color.

**D7 · Mayor · El rol no se respeta (login decorativo)**
- Pasos: abrir la URL sin sesión → entra como Milena (asesor) → pulsar «Vista Admin».
- Esperado (D-15): el asesor solo ve su vista y hay que iniciar sesión. Obtenido: entra sin login y el asesor abre el panel admin con un clic; el modo demo acepta cualquier clave ≥ 6 caracteres. El menú del admin «Carlos Restrepo» muestra el correo `milena.ospino@ultracem.co`.

**D8 · Mayor · Marcar la tarea como hecha no cierra el ciclo**
- Pasos: Registrar visita → Confirmar.
- Esperado: la tarea queda hecha, los puntos se guardan, la barra de nivel avanza. Obtenido: la tarea sigue disponible (se puede sumar +50 indefinidamente), «142,6 t» y «3/6 visitas» no cambian, la barra de nivel queda en 62 % y «Faltan 760 pts» no se recalcula (con 1.290/2.000 deberían ser 710 y 64,5 %).

**D9 · Mayor · Sin IA en la tarea del día**
- Esperado (paso 5): clientes sugeridos por la IA con su razón. Obtenido: lista y razones fijas; no hay llamada a ninguna API.

**D10 · Mayor · Niveles y puntos distintos a D-08**
- Obtenido: «Maestro de Obra» y «Oficial Titanio» para el mismo nivel 3; puntos 50/20/5/10. Esperado: Asesor en formación…élite, un nivel cada 200 pts; puntos 10/30/50/20.

**D11 · Menor · Fechas en 2024** — «Octubre 2024» en asesor, admin y gráfica. Esperado: octubre 2026.

**D12 · Menor · Acepta pedido sin toneladas** — Registrar visita → «Hizo pedido» → vaciar «Toneladas» → Confirmar → se registra +50. Esperado: exigir t > 0 cuando hay pedido.

**D13 · Menor · Cifras incoherentes entre pantallas** — «Cartera asignada: 38 clientes» y «Clientes en rojo: 7» vs «Mis clientes (7)» con 2 en riesgo crítico; oportunidad total «96,3 t» cuando la suma es 96,4 t; ficha: «Promedio reciente 13,6 t (últimos 3 meses)» cuando (34,2 + 26 + 13,6)/3 = 24,6 t; formato mixto «1.290 / 2,000 pts» y «18.4 t» vs «142,6 t».

**D14 · Menor · Nombre de la app** — «ULTRACEM Sales Quest»; decisión del usuario: «Ultracem | Asesores».

**D15 · Menor · Datos no sustentados** — cuotas de Argos, Cemex y San Marcos, y mercado Caribe de 185.000 t, que no están en el PRD ni en los datos de muestra.

## Lo que está bien
- Sin errores de consola y sin llaves en el bundle.
- 375 px sin scroll horizontal; buena jerarquía visual.
- Filtros y búsqueda de clientes con estado vacío claro.
- La ficha explica «la regla que lo puso en rojo», muy alineada con el PRD.
- Validación del login (requeridos, formato, longitud) y del campo de toneladas negativas.

## Orden sugerido de corrección
1. D1 + D3: conectar Supabase y cargar los datos reales del PRD (KPI 7,83 %, 100.996 t, 18 asesores, aporte 5.611 t).
2. D2: municipios, atacar/defender y editar meta con recálculo.
3. D4 + D5: quitar ranking y catálogo de la vista del vendedor.
4. D6 + D10 + D8: semáforos, niveles y puntos según D-08, y cierre real de la tarea.
5. D7, D9 y los menores.
