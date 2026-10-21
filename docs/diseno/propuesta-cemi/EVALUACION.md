# Cemi · evaluación y propuesta de mejora

> Estado: **propuesta para aprobar o rechazar**. No se tocó el código de la app.
> Fecha: 2026-10-21 · Autor: Diseñador (UX/UI) · Referencias: lámina `docs/diseno/referencias/mascota-cemi-estados.png`, logo `docs/diseno/referencias/logo-ultracem.png`, diseño base `docs/diseno/referencia-ultracem-asesores/project/Main.dc.html`, `MANUAL_MARCA.md` §3, `DECISIONES.md` D-11 y D-17.

Archivos de esta propuesta:

| Archivo | Para qué |
|---|---|
| `propuesta.html` | Comparación visual «Actual» vs «Propuesta»: 5 estados × 48/96/160 px, sobre `#F4F6F9` y sobre `#0B4A94`, con el mensaje de cada estado; la tarjeta «Tarea del día» en contexto; la animación con botón «Repetir festejo» y el SVG de cada estado. Se abre con doble clic. |
| `Cemi.propuesta.tsx.txt` | El componente completo, listo para reemplazar `src/components/Cemi.tsx` si se aprueba. Misma API (`estado`, `tamano`, `className`, `decorativo`) más `marca` opcional. Compila con TypeScript estricto. Tiene extensión `.txt` para que no entre en el typecheck del repo. |
| `Cemi.propuesta-B.tsx.txt` | Variante B · logo (§6): lo mismo que A, pero con el logo de Ultracem vectorizado en la franja. |
| `../capturas/cemi-contexto-actual-vs-propuesta.png`, `../capturas/cemi-sobre-azul-actual-vs-propuesta.png`, `../capturas/cemi-variante-b-legibilidad-por-tamano.png` | Evidencia. |

---

## 1. Diagnóstico: Cemi hoy

Revisé `src/components/Cemi.tsx`, los 6 sitios donde se usa y producción (`/login`, sin iniciar sesión). Para ver los tamaños reales lo rendericé en un HTML local.

| Pantalla | Estado | Tamaño real en móvil | Fondo |
|---|---|---|---|
| Inicio público (`/`) | atento / contento | 112 px (`w-[112px]`) | **azul `#0B4A94`** |
| Inicio del asesor · tarjeta «Tarea del día» (`HeroTarea`) | según avance | 120 px (`w-[120px]`) | **azul `#0B4A94`** |
| Login | atento | 72 px | blanco |
| Tarea · estado vacío | descansando | 64 px | blanco |
| Logros · sin puntos | atento | 64 px | blanco |

El dibujo es una copia fiel del SVG del diseño «Ultracem Asesores». A ese SVG se le añadió `<text>ULTRACEM</text>` en Barlow Condensed 700, 21 unidades. Está bien hecho como transcripción, pero heredó un problema del diseño original: **Cemi está dibujado para un fondo claro y en la app aparece sobre todo en la tarjeta azul**.

## 2. Notas por criterio (1–5)

| Criterio | Nota | Evidencia |
|---|---|---|
| Fidelidad a la lámina | **4** | Forma, casco con cresta, esquinas dobladas, franja, patas y los 5 estados coinciden con la lámina y con el SVG del diseño base. Le resto un punto porque en la lámina «¡Meta cumplida!» se reconoce por el confeti y la estrella, y en la app la estrella amarilla queda encima del casco amarillo y no se ve. |
| Fidelidad al logo («ULTRACEM» como el logo) | **2** | El logo usa una sans pesada y **ancha** (extendida). La franja usa Barlow **Condensed**, que es estrecha: el estilo contrario. Además depende de que la fuente esté cargada. Si no lo está (SVG exportado, correo, carga lenta), cae a Arial Bold. |
| Legibilidad de «ULTRACEM» a tamaño pequeño | **2** | En `/login` (72 px) medí la caja del texto: 32 × 10 px, con una altura de mayúscula de unos 5 px. A 64 px (estados vacíos) son unos 4,5 px y a 48 px unos 3,5 px: se ve como una raya punteada. Solo se lee bien desde unos 110 px. |
| Expresividad y diferenciación de los 5 estados a 48 px | **3** | Contento y Feliz se distinguen bien por los brazos y la boca. A 48 px, Descansando y Atento solo se diferencian por la inclinación y la cara, porque los brazos están igual. Feliz y ¡Meta cumplida! se ven casi iguales: confeti de 2 px, estrella invisible y solo 2 px más de salto. |
| Coherencia del trazo y proporciones | **3** | Hay cinco grosores distintos: contorno 4,5, brazos 8, manos 3, casco 3 y cara de 4 a 4,5. A 48 px, el borde del casco queda en 0,7 px y la boca de Descansando en 1 px, así que se pierden. Las proporciones están bien. |
| Accesibilidad | **3** | Bien: `role="img"` con `aria-label` («Cemi atento»), `decorativo` (`aria-hidden`) donde el texto de al lado ya lo dice, blanco sobre azul con 8,9:1 y estados que se distinguen por la pose y no solo por el color. Mal: sobre la tarjeta azul, el contorno y los brazos (`#0B4A94`) tienen un **contraste de 1:1 con el fondo** (WCAG 1.4.11 pide 3:1 para gráficos con significado). La silueta se parte en dos bloques blancos y las «z» de Descansando y el confeti azul desaparecen. |
| Animación y `prefers-reduced-motion` | **2** | Bien: `motion-safe:` y la regla global de `globals.css` apagan el movimiento cuando el usuario pide reducirlo. Mal: `animate-bounce` de Tailwind es **infinito**, y el manual pide «pequeño salto + confeti, ≤ 1,5 s». Además rebota toda la caja, sombra incluida, y el confeti no se anima. |
| Consistencia entre pantallas | **3** | Usa el mismo componente en todas partes (bien). Pero Cemi se ve como dos personajes distintos: completo sobre blanco (login, estados vacíos) y «desarmado» sobre azul (Inicio y Tarea del día, que son las pantallas que más se usan). |

**Nota global actual: 3,0 / 5.** Es un dibujo simpático y fiel a la lámina, pero se lee mal justo donde más se ve, y la palabra «ULTRACEM» no cumple su función a los tamaños que usa la app.

## 3. Problemas priorizados

### Alta

1. **Cemi se desarma sobre el azul.** Pasa en la tarjeta «Tarea del día» y en la presentación de Inicio. El contorno y los brazos azules desaparecen, la franja se funde con el fondo, «ULTRACEM» flota y no se ven ni las «z» ni el confeti azul.
   *Por qué importa:* es la primera tarjeta que ve el vendedor cada día, y la mascota es el corazón de la gamificación.
2. **«ULTRACEM» no se parece al logo y no se lee a menos de ~110 px.** Además depende de la fuente.
   *Por qué importa:* el usuario pidió expresamente la palabra «como el logo». Un texto ilegible se ve descuidado.
3. **El festejo rebota sin parar.** Incumple el manual (≤ 1,5 s) y distrae mientras el vendedor lee su avance.

### Media

4. **¡Meta cumplida! se confunde con Feliz a tamaño pequeño**, y la estrella del casco no se ve.
   *Por qué importa:* el nivel 5 es el premio y tiene que reconocerse al instante.
5. **Atento se confunde con Descansando a 48–64 px**, porque los dos tienen los brazos abajo.
6. **Trazos finos a 48–64 px** (casco 0,7 px, rasgos de 1 px).

### Baja

7. La boca recta de Descansando se lee «serio». El manual pide que Cemi nunca parezca molesto.
8. El texto del SVG depende de que Barlow Condensed esté cargada (si no, Arial).

## 4. La propuesta · Variante A · texto (la Variante B · logo está en §6)

Se mantiene **el mismo dibujo, el mismo `viewBox` 200 × 230 y la misma API**, así que no cambia el tamaño en ninguna pantalla. Lo que cambia:

| # | Cambio | Detalle | Resuelve |
|---|---|---|---|
| 1 | **Contorno blanco tipo calcomanía** | Una capa blanca debajo de la silueta (cuerpo, brazos, manos, casco y patas) que sobresale 4,5 unidades. Sobre blanco no se nota; sobre azul separa a Cemi del fondo. No necesita un prop de «fondo oscuro». | 1, 4 |
| 2 | **«ULTRACEM» trazado como el logo** | 8 letras dibujadas con trazos (`<path>`, grosor 4,4, alto 18, sans pesada y ancha con la U redondeada como el logo). No dependen de ninguna fuente y se ven igual en todas partes. La franja pasa de 30 a 36 unidades (y 144–180). **Por debajo de 64 px la palabra se oculta** («versión compacta», franja lisa como en la lámina), porque a 48 px mediría ~4 px. Un prop `marca` permite forzarla. | 2, 8 |
| 3 | **Una silueta por estado** | Descansando: inclinado, brazos abajo, «z» con borde blanco. **Atento: saluda con la mano derecha**. Contento: brazos a media altura. Feliz: brazos arriba. **¡Meta cumplida!: brazos en V más altos, salto de 10, estrella blanca con borde ámbar en el frente del casco y confeti más grande (12 × 6) con borde blanco.** | 4, 5 |
| 4 | **Trazos unificados** | Contorno 4,5 → 5, rasgos de la cara → 5, casco y manos 3 → 3,5. Ojos un poco más grandes (Atento r 7 → 8, Contento r 8 → 8,5) con brillo de 2,8. Mejillas ovaladas. Descansando: la boca recta pasa a una **sonrisa relajada** (`M93,126 Q100,131 107,126`). | 6, 7 |
| 5 | **Festejo de 1,2 s, una sola vez** | `@keyframes` dentro del propio SVG (salto doble −14/−6 px y confeti que cae), solo en «cumplida». Se apaga con `@media (prefers-reduced-motion: reduce)`, además de la regla global. Hay que **quitar `motion-safe:animate-bounce` de `HeroTarea`** en `Piezas.tsx`. | 3 |

Lo que **no** cambia: los colores (`#0B4A94`, `#FFC20E`/`#E5A800`, `#17202B`), los nombres y mensajes de `CEMI_ESTADOS`, la lógica de `estadoCemi()` y sus pruebas, el `aria-label` y `decorativo`, y el principio de marca (nunca triste ni enojado; el estado más bajo es «descansando»).

Cómo se ve: en `propuesta.html`, la sección «En contexto» muestra la diferencia más clara (la tarjeta azul de la tarea), y las secciones «sobre azul» muestran los 5 estados.

### Lo que dejé fuera (Etapa siguiente)

- Parpadeo o respiración sutil en los estados 1–4. El manual reserva la animación para ¡Meta cumplida!.
- Archivos `public/cemi/*.svg` para correos o notificaciones. Si se hacen, sirven las letras trazadas, que no dependen de la fuente.
- Variante de 32 px para avisos: con la versión compacta alcanza. Si hiciera falta, bastaría la cabeza con el casco.

## 5. Esfuerzo estimado de implementación

| Tarea | Quién | Esfuerzo |
|---|---|---|
| Reemplazar `src/components/Cemi.tsx` por `Cemi.propuesta.tsx.txt` (copiar y pegar, quitar el comentario de cabecera de «PROPUESTA») | Programador | 10 min |
| Quitar `motion-safe:animate-bounce` en `src/components/asesor/Piezas.tsx` (línea 32) | Programador | 5 min |
| Revisar a 375 px: Inicio (azul), Tarea del día en los 5 estados, Login, estados vacíos de Tarea y Logros; y con «reducir movimiento» activado | Programador / QA | 30 min |
| Actualizar el §3 de `MANUAL_MARCA.md` (contorno blanco, versión compacta < 64 px, festejo de 1,2 s) | Diseñador | 15 min |
| **Total** | | **≈ 1 h**, riesgo bajo: misma API y pruebas de lógica sin cambios |

Nota estimada tras implementarla: **4,5 / 5**. El medio punto que falta depende de que Ultracem valide el dibujo y el lettering (D-11).

---

## 6. Variante B · logo de Ultracem en la franja (petición del usuario)

**Pregunta:** ¿se puede poner en la franja el logo del encabezado (isotipo circular en «U» + palabra ULTRACEM) en lugar del texto? **Sí, es viable.** Está en `propuesta.html` (columna «Variante B · logo», tarjeta en contexto y escalera de tamaños) y el componente queda listo en `Cemi.propuesta-B.tsx.txt` (TypeScript estricto, verificado con un render del propio componente). B conserva todo lo demás de la propuesta: contorno calcomanía, poses, trazos y festejo de 1,2 s.

### 6.1 ¿Franja azul con logo blanco, o franja blanca con logo azul?

**Franja azul con el logo en blanco.** La lámina define a Cemi por su franja azul. Una franja blanca sobre un cuerpo blanco desaparece: habría que dibujarle bordes y Cemi dejaría de parecerse a la lámina. El logo en negativo (blanco sobre el azul corporativo) es un uso normal de una marca, el mismo de un bulto o un camión.

### 6.2 ¿Cómo meter el logo? Las dos opciones técnicas

| Opción | Resultado | Decisión |
|---|---|---|
| `<image href="/logo-ultracem.png">` con filtro `feColorMatrix` para volverlo blanco | El PNG mide 414 × 148, es RGB **sin transparencia**, con fondo blanco y ruido de compresión. Para volverlo blanco hay que convertir la luminancia en alfa, y el ruido deja un halo grisáceo alrededor de las letras. Además, carga un archivo aparte (en un SVG exportado o en un correo no aparece) y necesita un `id` de filtro único por instancia (`useId`). | Descartada |
| **Vectorizar el logo en `<path>`** | Tracé los contornos del PNG original (curva de nivel al 50 % con suavizado de 0,7 px y simplificación de 0,3 px): 2 anillos del isotipo y 10 de la palabra, con los huecos de la R y la A, unos 3,2 KB. **No está redibujado**: son los bordes del PNG. A los tamaños de Cemi (el logo queda a ≤ 0,35× del PNG) se ve nítido. Como no usa `<image>`, filtros ni `clipPath`, **no hay ids que puedan repetirse** aunque haya varios Cemi en la página. | **Elegida** |

Límite: el PNG de origen es de baja resolución, así que al ampliarlo 3× los bordes ondulan un poco. Recomiendo pedir a Ultracem el logo oficial en SVG o AI y reemplazar las dos constantes `LOGO_ISOTIPO` y `LOGO_PALABRA`. El resto del componente no cambia.

### 6.3 Legibilidad por tamaño

El logo es muy ancho (4,5 : 1), así que lo limita el ancho de la franja: ocupa 116 de las ~128 unidades disponibles. La palabra queda con letras de 11,9 unidades de alto, frente a las 18 de la Variante A. Medido (captura `../capturas/cemi-variante-b-legibilidad-por-tamano.png`):

| Ancho de Cemi | Alto de la letra | Cómo se ve | B muestra |
|---|---|---|---|
| 48 px | — | El logo completo sería una raya. El isotipo (28 unidades ≈ 6,7 px) se reconoce como la «U» circular. | Solo isotipo |
| 64 px (estados vacíos) | 3,8 px | Solo se reconoce la forma del logo. | Solo isotipo |
| 80 px | 4,8 px | Se reconoce el logo; la palabra no se lee. | Solo isotipo |
| **96 px** | 5,7 px | **Se lee en celulares (pantallas 2×–3×)**; en un monitor 1× queda justa. | Logo completo |
| 112–120 px (tarjeta «Tarea del día» e Inicio en móvil) | 6,7–7,1 px | Se lee bien. | Logo completo |
| 136–160 px | 8,1–9,5 px | Se lee con claridad. | Logo completo |

**La palabra se lee desde 96 px en el celular y desde ~112 px en escritorio.** El umbral del componente es `tamano >= 96`, y el prop `marca` permite forzarlo. Para comparar, en la Variante A la palabra se lee desde 64 px.

### 6.4 Notas de B

| Criterio | A · texto | B · logo |
|---|---|---|
| Fidelidad al logo | 3,5 (estilo parecido, no es el logo) | **5** (es el logo) |
| Legibilidad de la palabra en tamaño pequeño | **4** (desde 64 px) | 3 (desde 96 px; por debajo, isotipo) |
| Reconocimiento de marca a 48 px | 2 (franja lisa) | **4** (isotipo) |
| Fidelidad a la lámina | 4 | 4 |
| Mantenimiento | Bueno (path corto, a mano) | Bueno (cambiar 2 constantes cuando llegue el SVG oficial) |

### 6.5 Recomendación

**Variante B**, por tres razones. Es lo que pidió el usuario. Pone la marca real en el personaje, y el isotipo hace que Cemi sea «de Ultracem» incluso a 48 px. Y en las pantallas donde más se ve (tarjetas azules, 112–136 px) la palabra se lee bien.

**Condiciones:**
1. Ultracem tiene que aprobar el uso de su logo sobre la mascota (ya está pendiente por D-11).
2. Cambiar el trazado por el SVG oficial cuando esté disponible.

**Elegir A** si se prioriza que la palabra se lea también a 64–80 px, o si Ultracem no autoriza su logo sobre la mascota.

**Esfuerzo de B:** el mismo que A (≈ 1 h). Es reemplazar `Cemi.tsx` por `Cemi.propuesta-B.tsx.txt`, quitar `motion-safe:animate-bounce` de `Piezas.tsx` y hacer la revisión visual.
