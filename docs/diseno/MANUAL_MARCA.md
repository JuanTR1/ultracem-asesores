# Manual de marca · Ultracem | Asesores

> Copiloto comercial gamificado para Ultracem
> Versión 1.0 · 2026-10-20 · Equipo: Luis Arellana y Juan Trujillo
> Estado: propuesta. El nombre «Ultracem | Asesores» y la mascota «Cemi» deben ser aprobados por Ultracem.

---

## 1. Producto y propuesta

**Nombre (provisional):** Ultracem | Asesores, por la meta del 10 % de participación de mercado.

**Propuesta en una línea:** «Tu meta clara, tus clientes de hoy y tu avance a la vista.»

| Usuario | Lo que debe ver primero | Pregunta que responde |
|---|---|---|
| Vendedor (asesor), sobre todo en celular | Meta del día, cuánto falta, clientes a visitar hoy, puntos | «¿Qué hago hoy y cómo voy?» |
| Administrador, escritorio o celular | Oportunidad por zona/cliente, quién la tiene, alertas | «¿Dónde está la oportunidad y qué se hace hoy?» |

**Por qué este enfoque:** el vendedor abre la app en la calle, entre visitas. Si en 5 segundos no sabe qué hacer, no vuelve. Por eso todo el diseño prioriza una sola acción principal por pantalla.

**Identidad:** usamos la identidad de Ultracem (azul corporativo) para que la herramienta se sienta propia de la empresa, no un producto externo. El amarillo del casco de Cemi aporta calidez y es el color de la gamificación.

---

## 2. Personalidad y tono de voz

**Personalidad:** compañero de obra que te da una palmada en la espalda. Cercano, práctico, optimista, breve.

| Somos | No somos |
|---|---|
| Cercanos (tuteamos) | Informales en exceso o con jerga |
| Concretos (números y acciones) | Vagos («¡tú puedes!» sin dato) |
| Celebradores | Supervisores ni jueces |
| Breves (máx. 2 líneas por mensaje) | Sermoneadores |

**Reglas de voz**
1. Habla del avance, no de la falta: «Te faltan 3 consultas» mejor que «No has cumplido».
2. Siempre una acción siguiente: cada mensaje termina en algo que se puede hacer.
3. Nunca comparamos con compañeros. No hay ranking visible para el vendedor.
4. El recordatorio es una invitación, no una alarma.
5. Números con formato local: `1.250 t`, `78 %`, `$ 3,4 M`.

**Mensajes de ánimo (ejemplos)**
- «¡Primera consulta del día! Ya vas en camino.»
- «Llevas 3 días seguidos. Tu racha está encendida.»
- «Subiste a Asesor junior. Siguiente parada: Asesor, a 120 puntos.»
- «Buen ritmo. Tu meta está cerca.»

**Recordatorios (ejemplos)**
- «Ferretería El Pino te espera hoy. ¿Le damos una vuelta?»
- «Hoy tienes 4 clientes sugeridos. Empieza por el que te queda más cerca.»
- «Ayer fue un día tranquilo. Hoy arrancamos de nuevo.»

**Frases prohibidas**
- «No cumpliste», «Estás atrasado», «Bajo rendimiento», «Fallaste».
- «Juan vendió más que tú», «Estás en el puesto 8 de 10».
- «Urgente», «Último aviso», «¡Atención!» en mensajes al vendedor.
- Cualquier mensaje que mencione pérdida de puntos como castigo.

**Administrador:** el tono es más informativo, pero igual de respetuoso con los vendedores: «Zona Norte: 5 clientes en riesgo, 2 sin visita esta semana», nunca «Pedro está fallando».

---

## 3. Mascota: Cemi

**Concepto:** bulto de cemento blanco, casco amarillo y franja azul con el **logo de Ultracem en blanco** (isotipo + palabra), igual al del encabezado. Ojos grandes, brazos cortos. Variante B aprobada por el equipo (D-23); pendiente la aprobación de Ultracem para usar su logo sobre la mascota.

**Principio:** Cemi es un compañero que celebra, no un supervisor que vigila. **Nunca está triste ni enojada.** Su estado más bajo es «descansando».

**Estados (según avance de la tarea del día) y pose de cada uno**

| Nivel | Estado | Cuándo aparece | Pose | Mensaje |
|---|---|---|---|---|
| 1 | Descansando | Sin actividad todavía | Inclinado, ojos cerrados, sonrisa relajada, «z» | «Vamos por la primera visita del día.» |
| 2 | Atento | Hay actividad, < 40 % | Saluda con la mano derecha | «Ya arrancamos. Sigue así.» |
| 3 | Contento | 40 % – 79 % | Brazos a media altura, mejillas | «Buen ritmo. Tu meta está cerca.» |
| 4 | Feliz | 80 % – 99 % | Brazos arriba, boca abierta | «¡Vas volando! Falta muy poco.» |
| 5 | ¡Meta cumplida! | 100 % | Brazos en V, estrella blanca en el casco, confeti | «¡Lo lograste! Cemi está de fiesta.» |

El saludo («Buen día / Buenas tardes / Buenas noches») va en el encabezado de la pantalla según la hora de Bogotá; Cemi no saluda para no contradecirlo.

**Construcción**
- Componente único: `src/components/Cemi.tsx` (SVG, `viewBox` 200 × 230). Props: `estado`, `tamano`, `decorativo`, `marca`.
- **Contorno blanco tipo calcomanía** (4,5 unidades por lado) alrededor del cuerpo, brazos, manos, casco y patas: sobre blanco no se nota; sobre el azul `#0B4A94` separa a Cemi del fondo.
- **Franja:** azul `#0B4A94` con el logo en blanco, vectorizado de `public/logo-ultracem.png` (sin redibujar). Cuando Ultracem entregue el logo oficial en SVG, se reemplazan las constantes `LOGO_ISOTIPO` y `LOGO_PALABRA`.
- Trazos: contorno 5, brazos 8, manos y casco 3,5, rasgos de la cara 5.

**Uso y tamaños**
- **≥ 96 px: logo completo** en la franja (la palabra se lee desde 96 px en el celular y desde ~112 px en escritorio). Tarjeta azul «Tarea del día» e inicio público: 112–136 px, con `marca`.
- **< 96 px: solo el isotipo** (la «U» circular), que se reconoce incluso a 48 px. Login 72 px, estados vacíos 64 px, avisos 32 px.
- Va siempre acompañada del mensaje en texto; si el texto de al lado ya dice el estado, `decorativo` (oculta a lectores de pantalla). Si no, `role="img"` con `aria-label` («Cemi atento»).
- **Animación solo en «¡Meta cumplida!»:** salto doble y confeti de **1,2 s, una sola vez**, dentro del propio SVG; se apaga con `prefers-reduced-motion`. Nada de rebotes infinitos.
- No aparece en la vista de administrador salvo en estados vacíos.
- Evaluación y comparación visual: `docs/diseno/propuesta-cemi/` (EVALUACION.md, propuesta.html) y capturas en `docs/diseno/capturas/` (`cemi-b-antes-*` y `cemi-b-despues-*`).

---

## 4. Color

### 4.1 Marca

| Token | HEX | Uso |
|---|---|---|
| `--azul-ultracem` | `#0E4A8F` | Color principal: cabecera, botones primarios, enlaces, títulos clave (estimado del logo) |
| `--azul-900` | `#082F5C` | Hover/pressed de botones, texto sobre fondos claros de marca |
| `--azul-100` | `#E6EEF8` | Fondos suaves, tarjeta destacada, fila seleccionada |
| `--amarillo-cemi` | `#FFC20E` | Acento de gamificación: puntos, racha, nivel actual, barra de progreso de puntos |
| `--amarillo-cemi-100` | `#FFF6D6` | Fondo de logros y celebraciones |

**Regla del amarillo:** el amarillo Cemi nunca lleva texto blanco encima (contraste insuficiente). Sobre él va `--tinta` (#14213D, contraste 10,9:1). No se usa para comunicar «en riesgo»: eso es del semáforo (ámbar), con otro tono y siempre con texto/icono.

### 4.2 Neutros

| Token | HEX | Uso |
|---|---|---|
| `--tinta` | `#14213D` | Texto principal (15,6:1 sobre blanco) |
| `--gris-600` | `#4B5563` | Texto secundario (7,6:1) |
| `--gris-400` | `#9CA3AF` | Solo bordes/iconos decorativos, nunca texto |
| `--gris-200` | `#E5E7EB` | Bordes, divisores, pista de barras |
| `--gris-50` | `#F5F7FA` | Fondo de la app |
| `--blanco` | `#FFFFFF` | Tarjetas |

### 4.3 Semáforos (reservados: no se usan como decoración)

| Estado | Texto/icono (sobre blanco) | Fondo badge | Punto/barra | Contraste texto | Etiqueta + icono |
|---|---|---|---|---|---|
| Cumple (verde) | `#1B6B34` | `#E3F4E8` | `#2E9E4F` | 6,5:1 (5,8:1 sobre fondo) | «Cumple» + ✓ (check) |
| En riesgo (ámbar) | `#8A4B00` | `#FFF1D6` | `#F29D0B` | 7,0:1 (6,3:1 sobre fondo) | «En riesgo» + ! (triángulo) |
| Crítico (rojo) | `#B3261E` | `#FCE8E6` | `#D93025` | 6,5:1 (5,6:1 sobre fondo) | «Crítico» + ✕ (círculo) |

Todos superan AA (4,5:1) para texto normal. Los colores de «punto/barra» son solo para rellenos gráficos (≥ 3:1 frente al fondo), nunca para texto.

**Regla de oro:** un semáforo siempre es **color + icono + palabra**. Una persona daltónica o con la pantalla al sol debe entenderlo sin el color.

Umbrales sugeridos (a confirmar en REQUISITOS): cumple ≥ 90 % de la meta prorrateada, en riesgo 70–89 %, crítico < 70 %.

---

## 5. Tipografía (Google Fonts)

- **Títulos y números grandes:** `Montserrat` (700, 800). Geométrica y pesada, conversa con el logotipo de Ultracem.
- **Texto e interfaz:** `Inter` (400, 500, 600). Muy legible en pantallas pequeñas; usar `font-variant-numeric: tabular-nums` en cifras y tablas.

En Next.js: `next/font/google` con `Montserrat({ weight: ['700','800'] })` e `Inter({ weight: ['400','500','600'] })`, `display: 'swap'`.

**Escala (móvil primero)**

| Token | Tamaño / interlineado | Uso |
|---|---|---|
| `--fs-kpi` | 40 px / 1,1 · Montserrat 800 | Número héroe (cuánto falta, % meta) |
| `--fs-h1` | 28 px / 1,2 · Montserrat 700 | Título de pantalla |
| `--fs-h2` | 22 px / 1,25 · Montserrat 700 | Título de sección |
| `--fs-h3` | 18 px / 1,3 · Inter 600 | Título de tarjeta |
| `--fs-body` | 16 px / 1,5 · Inter 400 | Texto base (mínimo en móvil) |
| `--fs-small` | 14 px / 1,4 · Inter 500 | Etiquetas, badges, metadatos |
| `--fs-micro` | 12 px / 1,3 · Inter 500 | Solo pies de gráfico; nunca información crítica |

En escritorio (≥ 1024 px) `--fs-kpi` sube a 48 px y `--fs-h1` a 32 px.

---

## 6. Espaciado, forma y sombra

- Base de 4 px: `4, 8, 12, 16, 24, 32, 48`.
- Margen lateral en móvil: 16 px. Separación entre tarjetas: 12 px (móvil), 24 px (escritorio).
- Radios: 8 px (botones, inputs), 12 px (badges grandes), 16 px (tarjetas), 999 px (pastillas).
- Sombra única para tarjetas: `0 1px 2px rgba(20,33,61,.06), 0 2px 8px rgba(20,33,61,.06)`.
- Puntos de quiebre: móvil < 768 px, tableta 768–1023 px, escritorio ≥ 1024 px. Contenido máx. 1200 px.

---

## 7. Componentes

### 7.1 Tarjeta KPI
- Fondo blanco, radio 16 px, padding 16 px (24 px escritorio).
- Orden: etiqueta (`--fs-small`, gris-600) → número (`--fs-kpi`, tinta) → contexto («de 50 t · faltan 12 t») → badge de semáforo.
- **Tarjeta héroe del vendedor** (primera en pantalla): Cemi 120 px + «Te faltan 12 t para tu meta del mes» + barra de progreso + botón «Ver mis clientes de hoy».
- Máximo 4 KPI por fila en escritorio; en móvil, 1 columna (o 2 si son cifras cortas).

### 7.2 Badge de estado
- Alto 28 px, padding 4×10 px, radio 999 px, `--fs-small` 600.
- Icono 16 px + palabra: `[✓ Cumple]`, `[! En riesgo]`, `[✕ Crítico]`.
- Nunca un círculo de color suelto sin texto.

### 7.3 Barra de progreso
- Alto 12 px (16 px en la tarjeta héroe), radio 999 px, pista `--gris-200`.
- Relleno: azul Ultracem para metas comerciales; amarillo Cemi para puntos/nivel.
- Siempre con el valor en texto al lado o encima: «78 % · faltan 11 t».
- Marca vertical en el 100 %; si se supera, la barra queda llena y aparece «+8 % sobre la meta».
- Accesibilidad: `role="progressbar"` con `aria-valuenow`, `aria-valuemin`, `aria-valuemax`, `aria-label`.

### 7.4 Camino de niveles
Cinco paradas en línea (horizontal en escritorio, vertical en móvil), cada 200 puntos:

| Nivel | Puntos |
|---|---|
| 1 · Asesor en formación | 0 – 199 |
| 2 · Asesor junior | 200 – 399 |
| 3 · Asesor | 400 – 599 |
| 4 · Asesor senior | 600 – 799 |
| 5 · Asesor élite | 800 + |

- Paradas superadas: círculo azul relleno con check.
- Parada actual: círculo amarillo Cemi de 40 px con borde azul 3 px, mini‑Cemi o estrella, etiqueta «Estás aquí».
- Paradas futuras: círculo blanco con borde gris-200 y candado gris-600.
- Debajo: «Te faltan 70 puntos para Asesor senior» (siempre decir qué sigue y cuánto falta).
- Racha: pastilla amarilla con icono de llama «5 días seguidos». Si se rompe: «Empieza una racha nueva hoy» (sin mencionar la pérdida).

### 7.5 Botones
| Tipo | Estilo | Uso |
|---|---|---|
| Primario | Fondo azul Ultracem, texto blanco, 600 | Una acción principal por pantalla |
| Secundario | Borde 1,5 px azul, texto azul, fondo blanco | Acciones alternativas |
| Terciario | Solo texto azul subrayado al hover | «Ver todo», «Cancelar» |
| Celebración | Fondo amarillo Cemi, texto tinta | Solo en logros («Reclamar», «Ver mi nivel») |

- Alto mínimo 48 px (área táctil ≥ 44 px), padding horizontal 20 px, radio 8 px.
- En móvil, el botón primario puede ir fijo abajo (barra inferior, 16 px de margen).
- Foco visible: `outline: 3px solid #FFC20E; outline-offset: 2px`.
- Deshabilitado: gris-200 con texto gris-600 + motivo en texto si no es obvio.

### 7.6 Tablas y listas en móvil
- En escritorio: tabla con cabecera fija, cifras alineadas a la derecha, filas de 52 px, zebra con gris-50.
- **En móvil, la tabla se convierte en tarjetas** (sin scroll horizontal):
  ```
  [! En riesgo]                      >
  Ferretería El Pino
  Compra 8 t / potencial 20 t · 40 %
  Última visita: hace 12 días
  ```
  Cada tarjeta es un objetivo táctil completo (≥ 64 px de alto).
- Orden por defecto: primero lo accionable (crítico → en riesgo → cumple).
- Filtros por color como pastillas con texto y conteo: «Crítico (4)», «En riesgo (7)», «Cumple (12)».

### 7.7 Navegación
- Vendedor (móvil): barra inferior con 4 ítems, icono + texto: **Hoy**, **Clientes**, **Mi meta**, **Logros**.
- Administrador: barra lateral en escritorio (Resumen, Zonas, Vendedores, Clientes, Cargar datos); en móvil, menú superior.
- Cabecera azul Ultracem con logo en blanco.

---

## 8. Iconografía

- Librería: **Lucide** (`lucide-react`), trazo 2 px, tamaño 20 px (24 px en navegación).
- Iconos clave: `target` (meta), `map-pin` (cliente/visita), `flame` (racha), `star` (puntos), `trophy` (nivel), `check-circle` (cumple), `alert-triangle` (en riesgo), `x-circle` (crítico), `phone` (llamar), `trending-up` (oportunidad).
- Los iconos funcionales siempre llevan etiqueta de texto o `aria-label`.
- No mezclar con emojis en la interfaz.

---

## 9. Estados vacío, carga y error

| Estado | Diseño | Texto sugerido |
|---|---|---|
| Vacío (sin clientes hoy) | Cemi descansando 64 px + texto + botón | «Hoy no tienes clientes sugeridos. Revisa tu lista completa.» [Ver clientes] |
| Vacío (sin datos cargados, admin) | Icono + texto + botón | «Aún no hay datos. Carga el archivo de ventas para empezar.» [Cargar datos] |
| Vacío (sin logros) | Cemi atento | «Tu primer logro llega con tu primera consulta.» |
| Carga | Esqueletos (skeleton) gris-200 con la forma de las tarjetas; nunca pantalla en blanco ni spinner solo > 1 s | — |
| Error | Tarjeta con borde rojo suave, icono, texto humano + reintentar | «No pudimos cargar tus clientes. Revisa tu conexión e intenta de nuevo.» [Reintentar] |
| Éxito | Toast inferior 4 s, verde, con icono | «Consulta registrada. +10 puntos.» |

Los errores nunca culpan al usuario ni muestran códigos técnicos en primer plano.

---

## 10. Lo que no se debe hacer

1. Usar verde, ámbar o rojo como decoración o color de marca.
2. Mostrar un semáforo solo con color.
3. Mostrar rankings o comparaciones entre vendedores en la vista del vendedor.
4. Mostrar a Cemi triste, enojada, llorando o decepcionada.
5. Usar texto blanco sobre amarillo Cemi o sobre ámbar.
6. Texto de menos de 14 px para información que el usuario necesite.
7. Tablas con scroll horizontal en móvil.
8. Más de un botón primario por pantalla.
9. Mensajes en mayúsculas sostenidas o con signos de exclamación múltiples («¡¡¡»).
10. Deformar, recolorear o recortar el logo de Ultracem (usarlo en azul sobre blanco o en blanco sobre azul, con margen igual a la altura de la «U»).

---

## 11. Tokens CSS (copiar en `app/globals.css`)

```css
:root {
  /* Marca */
  --azul-ultracem: #0E4A8F;
  --azul-900: #082F5C;
  --azul-100: #E6EEF8;
  --amarillo-cemi: #FFC20E;
  --amarillo-cemi-100: #FFF6D6;

  /* Neutros */
  --tinta: #14213D;
  --gris-600: #4B5563;
  --gris-400: #9CA3AF;
  --gris-200: #E5E7EB;
  --gris-50: #F5F7FA;
  --blanco: #FFFFFF;

  /* Semáforo: texto / fondo / relleno gráfico */
  --ok-texto: #1B6B34;     --ok-fondo: #E3F4E8;     --ok-relleno: #2E9E4F;
  --riesgo-texto: #8A4B00; --riesgo-fondo: #FFF1D6; --riesgo-relleno: #F29D0B;
  --critico-texto: #B3261E;--critico-fondo: #FCE8E6;--critico-relleno: #D93025;

  /* Roles semánticos */
  --color-fondo: var(--gris-50);
  --color-superficie: var(--blanco);
  --color-texto: var(--tinta);
  --color-texto-2: var(--gris-600);
  --color-borde: var(--gris-200);
  --color-primario: var(--azul-ultracem);
  --color-primario-hover: var(--azul-900);
  --color-acento: var(--amarillo-cemi);
  --color-foco: var(--amarillo-cemi);

  /* Tipografía */
  --font-titulo: 'Montserrat', system-ui, sans-serif;
  --font-texto: 'Inter', system-ui, sans-serif;
  --fs-kpi: 2.5rem;    /* 40px */
  --fs-h1: 1.75rem;    /* 28px */
  --fs-h2: 1.375rem;   /* 22px */
  --fs-h3: 1.125rem;   /* 18px */
  --fs-body: 1rem;     /* 16px */
  --fs-small: 0.875rem;/* 14px */
  --fs-micro: 0.75rem; /* 12px */

  /* Espaciado (base 4px) */
  --sp-1: 4px; --sp-2: 8px; --sp-3: 12px; --sp-4: 16px;
  --sp-6: 24px; --sp-8: 32px; --sp-12: 48px;
  --gutter: 16px;

  /* Forma */
  --radio-sm: 8px;
  --radio-md: 12px;
  --radio-lg: 16px;
  --radio-pill: 999px;
  --sombra-tarjeta: 0 1px 2px rgba(20,33,61,.06), 0 2px 8px rgba(20,33,61,.06);

  /* Interacción */
  --tactil-min: 48px;
  --barra-alto: 12px;
  --transicion: 160ms ease-out;
}

@media (min-width: 1024px) {
  :root {
    --fs-kpi: 3rem;   /* 48px */
    --fs-h1: 2rem;    /* 32px */
    --gutter: 24px;
  }
}

body {
  background: var(--color-fondo);
  color: var(--color-texto);
  font-family: var(--font-texto);
  font-size: var(--fs-body);
  line-height: 1.5;
}
h1, h2, .kpi { font-family: var(--font-titulo); }
.kpi, td.num { font-variant-numeric: tabular-nums; }
:focus-visible { outline: 3px solid var(--color-foco); outline-offset: 2px; }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
}
```

**Tailwind (opcional, `tailwind.config`):**

```js
colors: {
  ultracem: { DEFAULT: '#0E4A8F', 900: '#082F5C', 100: '#E6EEF8' },
  cemi: { DEFAULT: '#FFC20E', 100: '#FFF6D6' },
  tinta: '#14213D',
  ok: { texto: '#1B6B34', fondo: '#E3F4E8', relleno: '#2E9E4F' },
  riesgo: { texto: '#8A4B00', fondo: '#FFF1D6', relleno: '#F29D0B' },
  critico: { texto: '#B3261E', fondo: '#FCE8E6', relleno: '#D93025' },
},
fontFamily: { titulo: ['Montserrat', 'sans-serif'], texto: ['Inter', 'sans-serif'] },
```

---

## 12. Pendientes de aprobación

- Nombre «Ultracem | Asesores» (provisional).
- Nombre y diseño de Cemi.
- HEX exacto del azul Ultracem (estimado del logo; confirmar con el manual corporativo).
- Umbrales del semáforo (confirmar con REQUISITOS.md).
- Etapa siguiente (no MVP): animaciones adicionales de Cemi, sonidos de logro, notificaciones push.
