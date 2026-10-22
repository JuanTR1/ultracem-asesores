# Propuesta de animaciones · Ultracem | Asesores

Galería interactiva: `docs/diseno/propuesta-animaciones/galeria.html` (archivo único; ábrelo en el navegador, pulsa «Reproducir», marca «La quiero» y usa «Copiar mi selección»).

**Reglas comunes a las 20** (para el programador):
- Todas respetan `prefers-reduced-motion: reduce`: se muestra directamente el estado final, sin movimiento (en la galería se puede simular con «Ver versión sin movimiento»). Regla de implementación: el estilo base es el estado final, la animación solo define el «desde» (`animation-fill-mode: both`).
- Duración ≤ 1,5 s; solo los recuadros de celebración (#1, #2) llegan a 3 s y siempre se cierran con ×, Esc, clic fuera o el botón principal.
- Sin destellos ni parpadeos: un único pulso suave como máximo; ningún fondo cambia de golpe a pantalla completa.
- Solo CSS (keyframes/transiciones) + SVG en línea + JS mínimo (rAF para contadores y el mixer). **No requieren librerías.** Cemi se usa tal cual (`src/components/Cemi.tsx`, variante B), anidado en las escenas.
- Semáforos siempre con texto e icono (✓ / ! / ✕), nunca solo color.

| # | Nombre | Ubicación en la app | Esfuerzo (h) | Prioridad sugerida |
|---|---|---|---|---|
| 1 | Subida de nivel: una obra distinta por nivel (casco que brilla → pila de bultos → grúa → edificio → fuegos de polvo de cemento) | Recuadro emergente al alcanzar nivel, sobre cualquier pantalla del asesor | 10 | Alta |
| 2 | Tarea completada: 4 celebraciones que rotan (ladrillos, llana, nivel de burbuja, sello) + barra con camión mixer que vierte del % anterior al nuevo | Recuadro emergente tras «Marcar como hecha» | 9 | Alta |
| 3 | Meta del mes: Cemi corta la cinta de inauguración | Tarjeta de Cemi en Inicio (y Logros) el día que se cumple la meta | 3 | Media |
| 4 | Cemi aterriza en la tarjeta azul | Tarjeta azul de Cemi en Inicio, una vez por sesión | 1,5 | Alta |
| 5 | Meta del mes como trompo de mixer | Indicador «cuánto falta» en Inicio | 3 | Media |
| 6 | Tarjetas KPI que se colocan como ladrillos | Fila de KPI de Inicio | 1 | Alta |
| 7 | «Marcar como hecha» se llena de concreto | Botón principal de Tarea del día | 1,5 | Alta |
| 8 | Cinta de precaución que se retira | Tarjeta de la misión en Tarea del día | 2 | Media |
| 9 | Filtros con burbuja de nivel | Filtros por estado en Clientes | 2,5 | Media |
| 10 | Semáforo que se enciende como lámpara de obra | Etiquetas de estado de clientes (asesor y supervisor) | 1 | Media |
| 11 | Vacío y error: carretilla y cono | Clientes (y cualquier lista) sin resultados o con error de carga | 3 | Alta |
| 12 | Racha: pared que crece ladrillo a ladrillo | Tarjeta de racha en Logros (chip en Inicio) | 3 | Alta |
| 13 | Contador de puntos tipo odómetro + chip «+15» | Puntos en Logros y KPI de Inicio | 2,5 | Media |
| 14 | Camino de niveles que se pavimenta | Camino de 5 niveles en Logros | 3 | Alta |
| 15 | Podio de bloques de concreto | Ranking del supervisor (no se muestra al asesor, por el PRD) | 2 | Baja |
| 16 | KPI por zona: columnas que se cuelan en encofrado | Gráfico de cumplimiento por zona del supervisor | 3 | Media |
| 17 | Barrido de llana en datos que cambian | Tablas del supervisor al llegar datos nuevos | 2 | Baja |
| 18 | Carga: cemento fraguando (skeleton) | `loading.tsx` de todas las secciones | 1,5 | Alta |
| 19 | Botones con franja de obra (hover) y hundimiento (presión) | Botones primarios y secundarios de toda la app | 1 | Media |
| 20 | Navegación con casco que se desliza | Barra inferior del asesor y cambio de sección | 2 | Baja |

**Total estimado:** ≈ 57 h para las 20. El paquete «Alta» (#1, #2, #4, #6, #7, #11, #12, #14, #18) suma ≈ 33,5 h y cubre los dos requisitos obligatorios (subida de nivel y tarea completada) más los momentos de mayor uso diario.

**Notas de implementación**
- #1 y #2: un componente `<Celebracion>` (modal accesible: `role="dialog"`, foco en «Cerrar», Esc) con escenas SVG por nivel/variante. La variante de #2 se elige al azar sin repetir la anterior (guardar el índice en `localStorage`).
- #2 mixer: el ancho del concreto y la posición del camión se calculan con el mismo valor animado (rAF con desaceleración); el camión se detiene exactamente en el % nuevo. `role="progressbar"` con `aria-valuenow` final.
- #13 odómetro y #5 anillo: con movimiento reducido se escribe el valor final directamente.
- #20: si la navegación es por rutas de Next, el casco puede animarse con CSS sobre la pestaña activa; la entrada del contenido va en el `layout` de la sección.
