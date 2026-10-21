# Requisitos · Reto Ultracem: copiloto comercial gamificado (MVP v0)

- Fuente obligatoria: `docs/PRD.txt` (PRD MVP v2, 19 oct 2026). Cada requisito cita su sección (§).
- Entregables: `docs/ENTREGABLES_DIA2.md` (día 2, 20 oct 2026).
- Decisiones del equipo: `docs/PREGUNTAS.md` (sección «Respuestas») y `DECISIONES.md`.
- Equipo de desarrollo: Luis Arellana y Juan Trujillo. Autores del PRD: Sebastian Ordoñez y Sebastian Gonzalez.
- Nombre provisional del producto: **«Ultracem | Asesores»** (pendiente de confirmar). Mascota: **Cemi** (propuesta, la aprueba Ultracem).

---

## 1. Resumen del producto

Un copiloto comercial gamificado que **complementa** el CRM de Ultracem (no lo reemplaza). Convierte los datos comerciales en acciones diarias para cada asesor y conecta ese trabajo con el KPI del canal distribución: **subir la participación de mercado del 7,83 % al 10 %** (§01).

| Indicador (canal distribución, ene–jul 2026) | Valor de referencia (§01) |
|---|---|
| Mercado total (DANE) | 4.653.177 t |
| Ventas Ultracem | 364.322 t |
| Participación actual | 7,83 % |
| Participación objetivo | 10,00 % (465.318 t) |
| Brecha | 2,17 pp |
| Oportunidad total | ≈ 100.996 t |
| Aporte esperado por asesor | ≈ 5.611 t (18 asesores) |

**Cifras por confirmar (§01, §03, §06):**
- Oportunidad **100.974 t o 100.996 t**. La diferencia es de redondeo: 2,17 pp × 4.653.177 ≈ 100.974 t, mientras que 465.318 − 364.322 = 100.996 t. **Decisión:** se calcula desde la BD como objetivo en t − ventas (≈ 100.996 t), sin cifras fijas en el código.
- **Participación de Atlántico**: se usa un valor de muestra y la pantalla lo marca «por confirmar».
- Número de departamentos y municipios atendidos: sale de los datos de muestra. Se valida con el archivo real cuando llegue.

### Usuarios (§02)

| Usuario | Quién es | Qué necesita ver |
|---|---|---|
| Administrador | El cliente y quien dirige el equipo comercial | Dónde está la oportunidad, quién la tiene y qué debe hacer hoy el equipo |
| Vendedor | Los 18 asesores comerciales | Su meta, cuánto le falta, a qué clientes ir hoy y los puntos que lleva |

---

## 2. Stack elegido y porqué

| Capa | Elección | Porqué |
|---|---|---|
| Web | **Next.js** (React, App Router) con diseño responsive, móvil primero | Despliegue inmediato en Vercel, rutas de servidor para la IA y la BD, funciona en celular (§02) |
| Base de datos | **Supabase (Postgres)** | Postgres real con capa gratuita. Cumple «usa la base de datos real» (Entregables) |
| Hosting | **Vercel**, conectado al repo de GitHub | URL pública gratis y despliegue por cada push o PR |
| IA | **Google Gemini Flash** (versión vigente, capa gratuita), llamada **solo desde el servidor** | Gratis para el volumen de la demo. La llave nunca llega al navegador |
| Respaldo de la IA | Motor de reglas propio | La demo nunca queda sin tarea del día (§07) |
| Datos | **Script de semilla** que genera datos de muestra coherentes con el PRD | No hay archivo del cliente todavía (§06). El script se reemplaza luego por un importador del archivo real |
| Acceso | **Selector de usuario sin contraseña** (Administrador o uno de los 18 asesores) | Rápido, recorre la demo sin trabas. El login real queda para la etapa 2 |
| Repositorio | GitHub privado, una rama por funcionalidad, flujo rama → PR → merge | Entregables 4 y 5 |

---

## 3. Modelo de datos propuesto

Todas las tablas con datos de negocio llevan `es_muestra boolean default true`, para marcar que son datos generados (decisión P1). Período de datos: mensual, **enero a julio 2026**. Zona horaria: `America/Bogota`.

| Tabla | Campos principales | Notas |
|---|---|---|
| `parametros` | `clave`, `valor` | `participacion_objetivo_nacional = 0.10`, `periodo_inicio = 2026-01`, `periodo_fin = 2026-07`, `meta_equipo_mensual_t = 55000`, `mercado_total_t = 4653177` (DANE) |
| `departamentos` | `id`, `nombre`, `capital`, `mercado_t`, `participacion_objetivo` (0.25 en las zonas del PRD), `participacion_por_confirmar boolean`, `es_muestra` | Zonas del §03: Bolívar, Córdoba, Atlántico, Magdalena, Cesar, Sucre (Sincelejo) y otros departamentos para completar el mercado nacional |
| `municipios` | `id`, `departamento_id`, `nombre`, `es_capital`, `mercado_t`, `potencial_constructivo` (`alto`/`medio`/`bajo`), `asesor_id`, `es_muestra` | La asignación municipio → asesor define la zona del asesor |
| `asesores` | `id`, `nombre`, `departamento_id` (zona principal), `participacion_objetivo`, `clientes_objetivo` (50), `recuperados_objetivo` (20), `nuevos_objetivo` (10), `cobertura_objetivo` (0.80), `actualizado_en`, `es_muestra` | `participacion_objetivo` y `clientes_objetivo` se editan en A5 |
| `metas_historial` | `id`, `asesor_id`, `campo`, `valor_anterior`, `valor_nuevo`, `cambiado_en` | Auditoría de A5 |
| `clientes` | `id`, `asesor_id`, `municipio_id`, `nombre` (ficticio), `tipo` (`atendido`/`potencial`), `tamano_estimado_t` (potenciales), `telefono`/`direccion` (pueden faltar), `es_muestra` | Los potenciales son los clientes no atendidos de muestra |
| `ventas` | `id`, `cliente_id`, `periodo` (primer día del mes), `toneladas`, `num_pedidos`, `es_muestra` | Base de pedidos por municipio y departamento, mediante el cliente |
| `perfiles` | `id`, `nombre`, `rol` (`admin`/`vendedor`), `asesor_id` (nulo para admin) | Alimenta el selector de usuario |
| `tareas_dia` | `id`, `asesor_id`, `fecha`, `origen` (`ia`/`reglas`), `modelo`, `mensaje_animo`, `mensaje_recordatorio`, `creada_en` | Única por (`asesor_id`, `fecha`). Pregenerada (decisión P5) |
| `tarea_items` | `id`, `tarea_id`, `cliente_id`, `orden`, `tipo_accion` (`recuperar`/`nuevo`/`municipio_sin_compra`/`subir_pedido`), `razon` (una frase), `estado` (`pendiente`/`hecha`), `resultado`, `hecha_en` | Hasta 5 sugerencias por día |
| `puntos_eventos` | `id`, `asesor_id`, `fecha`, `accion`, `puntos`, `tarea_item_id` | Restricción única (`tarea_item_id`, `accion`) para no sumar dos veces |
| `niveles` | `orden`, `nombre`, `puntos_min`, `premio_simbolico` | Ver §4.6 |

**Vistas o consultas calculadas** (no se guardan, para evitar incoherencias): participación por departamento, municipio y asesor; oportunidad; cumplimiento; estado de cliente; color de cliente; racha; nivel; estado de Cemi.

### Reglas para generar los datos de muestra (semilla)
- La suma de `mercado_t` de todos los municipios da **4.653.177 t**, y la suma de `ventas` de ene–jul da **364.322 t**. Así, la participación nacional calculada da 7,83 %.
- 18 asesores. Unos **7 quedan por debajo del 100 %** de cumplimiento (§01): varios en riesgo y algunos críticos.
- Participación de las zonas cercana al §03: Bolívar 15 %, Córdoba 19 % (rango 18–20 %), Atlántico 20 % de muestra (**por confirmar**), Magdalena 28 %, Cesar 25 %, Sucre ≈ 25 %. Todas con objetivo del 25 %.
- Las capitales (Cartagena, Barranquilla, Santa Marta, Valledupar, Sincelejo) pesan más del 65 % del mercado de su departamento, para que salga la alerta de A3.
- Cada asesor tiene clientes atendidos en los 4 estados y clientes potenciales en municipios sin compra. Algunos clientes no tienen dato de tamaño o de contacto, para probar que la IA no inventa (§06).
- La suma de las metas de los asesores da aproximadamente 55.000 t/mes × 7 meses = 385.000 t (§03).

---

## 4. Fórmulas exactas

### 4.1 Participación y oportunidad (§01, §03)
- `participacion = ventas_t / mercado_t` (nacional, departamento, municipio o asesor, en el período).
- `objetivo_t = participacion_objetivo × mercado_t`.
- `oportunidad_t = max(0, objetivo_t − ventas_t)`. Equivale a `(participacion_objetivo − participacion_actual) × mercado_t`.
  - Nacional: 10 % × 4.653.177 − 364.322 ≈ **100.996 t**.
- Si `participacion ≥ participacion_objetivo`, la zona queda con **oportunidad 0 y estado «Defender»**. Si no, queda en **«Atacar»** (§03). Ejemplo: Cesar, con 25 % frente a un objetivo de 25 %, queda en Defender.
- `avance_hacia_meta = ventas_t / objetivo_t`. `faltante_t = oportunidad_t` (A4).
- `aporte_esperado_por_asesor = oportunidad_nacional / numero_de_asesores` ≈ 5.611 t (§05 V1).

### 4.2 Semáforo de participación (§03)
- Nacional, literal del PRD: **≥ 10 % verde · 8 %–9,99 % amarillo · < 8 % rojo**.
- En departamentos y municipios, cuyo objetivo es distinto, se usa la generalización del mismo corte: **verde si participación ≥ objetivo; amarillo si ≥ 0,8 × objetivo; rojo si < 0,8 × objetivo**. Con el objetivo nacional del 10 % da exactamente los cortes del PRD (8 % = 0,8 × 10 %). *Suposición. El cliente la valida en la demo.*

### 4.3 Metas y cumplimiento del asesor (§03, A1, A5)
- `mercado_asesor_t` = suma de `mercado_t` de los municipios asignados al asesor.
- `meta_t = participacion_objetivo_asesor × mercado_asesor_t` (se recalcula al guardar en A5).
- `cumplimiento = ventas_asesor_t / meta_t`.
- Semáforo del asesor: **≥ 100 % Cumple · 80 %–99 % En riesgo · < 80 % Crítico**.
- `brecha_t = max(0, meta_t − ventas_asesor_t)`.
- `brecha_clientes = max(0, clientes_objetivo − clientes_activos)` (meta de 50).
- `pedido_promedio = ventas_asesor_t / clientes_activos` (0 si no hay clientes activos).
- `pedido_promedio_necesario = meta_t / clientes_objetivo`. Ejemplo del PRD: 4.000 t / 50 = 80 t.
- Lo que falta (V1), por los dos caminos del §03:
  - Con el pedido promedio actual: `clientes_faltantes = max(0, ceil(meta_t / pedido_promedio) − clientes_activos)`.
  - Con los clientes actuales: `pedido_promedio_faltante = max(0, meta_t / clientes_activos − pedido_promedio)`.
- `cobertura = municipios_con_compra / municipios_asignados` (meta 80 %).

### 4.4 Estado del cliente (suposición, PRD §04 A1–A2)
Con ventas mensuales y M = último mes del período (julio 2026):
- **Activo**: compró en alguno de los últimos 3 meses (M−2…M).
- **Por recuperar**: compró antes, pero no en los últimos 3 meses.
- **Recuperado**: estuvo 3 meses o más seguidos sin compra y volvió a comprar dentro del período. También cuenta como activo.
- **Nuevo**: su primera compra está dentro del período 2026. También cuenta como activo.
- **Potencial**: `tipo = potencial`, sin compras (cliente no atendido).

### 4.5 Color de cada cliente (decisión P10, §05 V2)
- `base = promedio(toneladas de M−3, M−2, M−1)`. Un mes sin compra cuenta como 0.
- `ratio = toneladas(M) / base`.
- **Verde ≥ 100 % · Amarillo 80 %–99 % · Rojo < 80 % o sin compra en M**.
- Si `base = 0` y hay compra en M (por ejemplo, un cliente nuevo), queda en verde.
- Los clientes potenciales no llevan color; aparecen como «Potencial».

### 4.6 Puntos, racha y niveles (decisiones P8 y P9, §05 V4)
| Acción | Puntos |
|---|---|
| Sugerencia de la tarea del día marcada como hecha | 10 |
| Cliente recuperado | 30 |
| Cliente nuevo | 50 |
| Subir el pedido promedio | 20 |
| Municipio nuevo con compra (extra) | 40 |

- Al marcar una sugerencia como hecha, el vendedor elige un resultado opcional (recuperé, cliente nuevo, subió el pedido, primer pedido en el municipio). Cada resultado suma sus puntos además de los 10. *Suposición: en el MVP el resultado lo declara el vendedor; no se verifica contra el CRM (§02 lo deja fuera).*
- **Racha**: días hábiles seguidos, de lunes a viernes, con al menos una sugerencia hecha. Un sábado con actividad **suma** a la racha. Un sábado sin actividad **no la rompe**. El domingo no cuenta.
- **Niveles**: uno cada 200 puntos.

| Nivel | Nombre | Puntos | Premio simbólico |
|---|---|---|---|
| 1 | Asesor en formación | 0–199 | Insignia de bienvenida |
| 2 | Asesor junior | 200–399 | Insignia «Primeros pasos» |
| 3 | Asesor consolidado | 400–599 | Insignia «Ritmo constante» |
| 4 | Asesor senior | 600–799 | Insignia «Referente» |
| 5 | Asesor élite | 800+ | Insignia «Élite» y mención en el panel del administrador |

- Ningún punto se convierte en dinero, comisión ni promociones (§02, fuera de alcance).

### 4.7 Estado de Cemi (meta del día, identidad de marca)
- `avance_dia = sugerencias_hechas_hoy / sugerencias_de_hoy`.

| Nivel | Estado | Condición | Mensaje |
|---|---|---|---|
| 1 | Descansando | Sin actividad hoy | «Buenos días. Vamos por la primera consulta.» |
| 2 | Atento | Hay actividad y avance < 40 % | «Ya arrancamos. Sigue así.» |
| 3 | Contento | 40 %–79 % | «Buen ritmo. Tu meta está cerca.» |
| 4 | Feliz | 80 %–99 % | «¡Vas volando! Falta muy poco.» |
| 5 | ¡Meta cumplida! | ≥ 100 % | «¡Lo lograste! Cemi está de fiesta.» |

- Cemi nunca está triste ni enojado. Su estado más bajo es «Descansando».
- La condición «venta grande confirmada» del nivel 5 no aplica en el MVP, porque no hay ventas en vivo (ver Huecos).

### 4.8 Prioridad de municipios (§04 A3)
Orden de prioridad: (1) sin compra; (2) con caída de volumen, es decir, último mes por debajo del 80 % del promedio de los 3 anteriores; (3) con baja participación (semáforo rojo); (4) con potencial constructivo alto. Los empates se ordenan por oportunidad en t, de mayor a menor.
- **Alerta de concentración**: si `mercado_t(capital) / mercado_t(departamento) > 65 %`. Aplica a Cartagena, Barranquilla, Santa Marta, Valledupar y Sincelejo. *Suposición: «pesan» se mide sobre el mercado.*

---

## 5. Requisitos funcionales

Prioridad de hoy (decisión P7): **[F1]** panel del administrador (RF-A4 + RF-A1 + RF-A2); **[F2]** tarea del día con IA, marcarla como hecha y sumar puntos (RF-V3 + RF-V4); **[F3]** edición de metas con recálculo (RF-A5). **Además son obligatorios hoy los semáforos** (RF-S1): participación, asesor y color de clientes. El resto se entrega en versión mínima para completar los 6 pasos de la demo.

### 5.0 Comunes
- **RF-0.1 Selector de usuario.** La pantalla de inicio lista «Administrador» y los 18 asesores, leídos de `perfiles`, sin contraseña. Al elegir un perfil se abre su vista. Siempre se puede cambiar de usuario.
- **RF-0.2 Indicador de datos de muestra.** Un aviso discreto indica que los datos son de muestra (`es_muestra`). Las cifras «por confirmar» llevan una etiqueta visible.

### 5.1 Administrador (§04)
**RF-A1 Ver el avance de cada asesor** [F1]
- La vista lista a los asesores con meta en toneladas, venta actual, cumplimiento, brecha en toneladas, clientes activos, nuevos y recuperados.
- Cada asesor muestra su estado (cumple, en riesgo o crítico) y su brecha de clientes frente a la meta de 50.
- Se puede ordenar del que va más atrás al que va más adelante y ver un ranking por brecha.

**RF-A2 Ver la brecha por departamento** [F1]
- Cada departamento muestra mercado potencial, venta Ultracem, participación actual y objetivo, y toneladas faltantes.
- Muestra clientes activos, por recuperar y potenciales, y municipios atendidos y sin cobertura.
- Cada uno se marca como «atacar» o «defender», y la lista se ordena de mayor a menor oportunidad.

**RF-A3 Ver la cobertura por municipio** (versión mínima)
- Por departamento: municipios totales, con compra, sin compra y porcentaje de cobertura.
- La prioridad es: municipios sin compra, con caída de volumen, con baja participación y con alto potencial constructivo (§4.8).
- Se alerta la concentración: Cartagena, Barranquilla, Santa Marta, Valledupar y Sincelejo pesan más del 65 % de sus departamentos.

**RF-A4 Ver la oportunidad nacional** [F1]
- Muestra mercado total, participación actual (7,83 %), meta (10 %), oportunidad (≈ 100.996 t), avance hacia la meta y faltante, con su semáforo.
- Responde tres preguntas: dónde está la oportunidad (departamentos, municipios, clientes), quién la tiene (asesor, zona) y qué debe hacer hoy el equipo (resumen de las tareas del día: generadas, hechas y pendientes).

**RF-A5 Definir las metas** [F3]
- Se pueden editar las dos variables por asesor (participación objetivo y clientes objetivo) y guardar.
- Al guardar, la meta y el avance del asesor se recalculan en su vista.
- Validación: participación objetivo entre 0,1 % y 100 % (hasta 2 decimales); clientes objetivo entero entre 1 y 500. Si hay error, se muestra el mensaje junto al campo y no se guarda. El cambio queda en `metas_historial`.

### 5.2 Vendedor (§05)
**RF-V1 Ver mi avance** (versión mínima)
- Veo mi meta, mis ventas, mis clientes (activos, nuevos y recuperados) y mi pedido promedio.
- Veo cuántos clientes o cuánto pedido promedio me faltan para llegar a la meta.
- Veo mi aporte a la meta de Ultracem con un mensaje como: «Ultracem participa con el 7,83% del mercado. Si el equipo llega al 10%, se generan unas 101 mil toneladas adicionales. Tu aporte esperado es de 5.611 toneladas». Las cifras se calculan desde la BD.
- El tono es cercano, sin regaño.

**RF-V2 Ver mis clientes por color** (versión mínima, con color obligatorio hoy)
- Cada cliente tiene un color según su compra frente a lo esperado (§4.5).
- Puedo filtrar por color y abrir un cliente para ver sus datos básicos y su historial de compra.

**RF-V3 Recibir mi tarea del día** [F2]
- Recibo cada día una lista corta de clientes sugeridos (hasta 5), entre actuales y potenciales, que prioriza recuperar clientes, abrir nuevos y llegar a municipios sin compra.
- Cada sugerencia explica en una frase por qué ese cliente, y puedo marcarla como hecha.
- La tarea se **pregenera** y se guarda en `tareas_dia`. La generan un cron diario de Vercel y, si no existe al abrir la vista, se genera en ese momento y se guarda.
- Si Gemini falla, tarda más de un límite (por ejemplo 10 s) o devuelve una respuesta que no se puede validar, se usa el **motor de reglas**: recuperar → nuevos y potenciales → municipios sin compra → subir pedido. La razón sale de una plantilla y la tarea queda etiquetada como **«sugerencia automática»**.
- La IA solo recibe datos del asesor que vienen de la BD y solo puede proponer `cliente_id` existentes. Si falta un dato, la razón lo dice (por ejemplo, «sin dato de tamaño») en lugar de inventarlo (§06).

**RF-V4 Ganar puntos** [F2]
- Sumo puntos al completar la tarea del día, recuperar un cliente, ganar un cliente nuevo y subir mi pedido promedio (§4.6).
- Veo mi total de puntos, mi racha de días seguidos y un camino de niveles que muestra dónde estoy y qué sigue.
- Marcar como hecha es idempotente: la segunda vez no suma de nuevo.

**RF-V5 Recibir un recordatorio** (versión mínima)
- Si la tarea sigue pendiente, la vista lo muestra con un cambio de color y un mensaje corto. El mensaje lo redacta la IA y se guarda; si no hay, se usa una plantilla.
- El mensaje nunca regaña ni compara al vendedor con sus compañeros.
- El recordatorio se muestra dentro de la vista; no hay notificaciones push.

**RF-V6 Cemi** (identidad de marca)
- La vista del vendedor muestra a Cemi en el estado que corresponde a su avance del día (§4.7), con su mensaje.

### 5.3 Semáforos (obligatorio hoy, §03)
**RF-S1**
- Participación nacional, por departamento y por municipio, con color verde, amarillo o rojo (§4.2).
- Estado del asesor: Cumple, En riesgo o Crítico (§4.3).
- Color de cada cliente (§4.5).
- Cada color va con un texto o ícono, no solo con el color, por accesibilidad.

### 5.4 Criterios de «funcionalidad buena» (aplican a F1, F2, F3 y RF-S1, según los Entregables)
1. Funciona de punta a punta en la URL desplegada de Vercel.
2. Lee y escribe en Supabase. No hay datos escritos a mano en el código, salvo las constantes de reglas documentadas aquí.
3. Valida las entradas en el cliente **y** en el servidor.
4. Tiene los estados de **carga** (skeleton o spinner), **vacío** (mensaje y siguiente paso) y **error** (mensaje amable y reintentar).
5. Se entiende sin que nadie la explique: títulos claros, unidades (t, %) y una frase de ayuda.

### 5.5 Demo (§07): se da por buena si recorre estos pasos sin intervención manual
1. El administrador abre su vista y ve el KPI, los asesores ordenados por avance y los departamentos ordenados por oportunidad.
2. Revisa la brecha por municipio y los departamentos en «atacar» y «defender».
3. Cambia la meta de un asesor y el avance se recalcula.
4. Un vendedor abre su vista y ve cuánto le falta, su aporte a la meta y sus clientes por color.
5. Recibe su tarea del día con clientes sugeridos por la IA y la razón de cada uno.
6. Marca la tarea como hecha, suma puntos y avanza en el camino de niveles.

---

## 6. Requisitos no funcionales

- **RNF-1 Móvil primero** (§02): se diseña desde 360 px de ancho; las tablas del administrador se vuelven tarjetas en el celular. Es una web, no una app nativa.
- **RNF-2 Sin llaves en git** (Entregable 4): `GEMINI_API_KEY` y `SUPABASE_SERVICE_ROLE_KEY` van solo en variables de entorno de Vercel y nunca con prefijo `NEXT_PUBLIC_`. Los archivos `.env*` están en `.gitignore` y hay un `.env.example` sin valores.
- **RNF-3 IA solo en el servidor**: las llamadas a Gemini se hacen desde rutas o acciones de servidor.
- **RNF-4 Acceso a la BD**: las escrituras pasan por el servidor. RLS activado en Supabase. *Riesgo aceptado para la demo: sin login, cualquiera con la URL puede editar metas.*
- **RNF-5 Tono** (§05 V1, V5): cercano y amable, sin regaño. **La vista del vendedor nunca lo compara con sus compañeros**: los rankings solo están en la vista del administrador.
- **RNF-6 La IA no inventa** (§06): solo usa los datos cargados, y si falta un dato lo dice. Su salida se valida contra un esquema (JSON con `cliente_id` existentes).
- **RNF-7 Disponibilidad de la demo**: la tarea del día nunca queda vacía porque existe el respaldo por reglas.
- **RNF-8 Marca**: el azul Ultracem (~#1F4E9C, a confirmar por el diseñador) es el color principal y el amarillo del casco de Cemi es el acento. **El verde, el amarillo y el rojo de los semáforos se reservan solo para semáforos.** Cemi lleva «ULTRACEM» escrito en la franja azul, como en el logo. Referencias en `docs/diseno/referencias/` (`logo-ultracem.png`, `mascota-cemi-estados.png`).
- **RNF-9 Idioma y formato**: español de Colombia, miles con punto y decimales con coma (4.653.177 t; 7,83 %).

---

## 7. Fuera de alcance (§02)

- Reemplazar o modificar el CRM actual.
- Conexión automática con el CRM: los datos se cargan desde un archivo, y hoy desde la semilla.
- Convertir puntos en dinero o comisión.
- Promociones para clientes desbloqueadas por nivel.
- Variables adicionales, como productos complementarios.
- Aplicación móvil nativa.
- Además, decidido por el equipo para hoy: login real con contraseña, notificaciones push y protección de revisión obligatoria en los PR.

## 8. Suposiciones tomadas

1. Los datos son **de muestra y generados** (incluidos los clientes potenciales no atendidos), coherentes con las cifras del §01 y marcados con `es_muestra`.
2. Para que la participación nacional dé 7,83 % mientras las zonas del Caribe están entre 15 % y 28 %, el mercado nacional incluye **otros departamentos** con venta baja o nula.
3. Atlántico usa 20 % de participación de muestra, etiquetada «por confirmar». Córdoba usa 19 % (punto medio de 18–20 %). «Sincelejo» se modela como el departamento de Sucre.
4. El semáforo de participación de departamentos y municipios usa la regla relativa del §4.2.
5. La meta del asesor es participación objetivo × mercado de sus municipios. La semilla calibra las metas para que sumen unas 385.000 t (55.000 t/mes × 7) y unos 7 asesores queden por debajo del 100 %.
6. Las definiciones de activo, por recuperar, recuperado, nuevo y potencial son las del §4.4.
7. Los resultados que dan puntos extra (recuperado, nuevo, subió el pedido, municipio nuevo) los declara el vendedor al marcar la tarea.
8. La racha cuenta el día con al menos una sugerencia hecha.
9. La tarea del día tiene hasta 5 sugerencias.
10. La concentración del A3 se mide sobre el mercado del departamento.

## 9. Huecos y pendientes por confirmar

- **Nombre del producto**: «Ultracem | Asesores» es provisional; falta la confirmación del equipo y de Ultracem.
- **Cemi**: el nombre y el diseño son una propuesta que Ultracem debe aprobar. Falta el arte de los 5 estados con «ULTRACEM» en la franja.
- **Colores exactos**: el hex del azul (~#1F4E9C) y del amarillo del casco, que debe confirmar el diseñador.
- **Archivo real del cliente**: formato de exportación del CRM y columnas (§07). Hasta que llegue, se usa la semilla.
- **Cifras del cliente**: 100.974 vs 100.996 t, participación de Atlántico y número de departamentos y municipios atendidos (§06).
- **Nivel 5 de Cemi por «venta grande confirmada»**: falta definir el umbral en t y la fuente; en el MVP no aplica.
- **Umbrales de color, puntos, racha y premios**: son la propuesta del equipo, que el cliente valida en la demo (§07).
- **Comisión por variable** (§07): sigue abierta y no la toca el MVP.
