# QA · B8 · Cemi variante B (D-23)

- **Rama:** `bloque/b8-cemi` (commit `532828d`, PR #6 hacia `main`). Referencia: `docs/diseno/propuesta-cemi/propuesta.html`, `EVALUACION.md` §6, `DECISIONES.md` D-23.
- **Fecha:** 2026-10-21 · **Probador:** QA (agente).
- **Entorno:** `npm run dev` en `http://localhost:3000` contra el Supabase real. Navegador integrado a 375 px y Edge headless (CDP) a 375 y 1280 px con `deviceScaleFactor 2`. La sesión de prueba se abrió con un ayudante local (`signInWithPassword` desde Node; las cookies se dejaron en `localhost`). No se imprimió ningún valor de `.env.local` ni se escribió una contraseña en producción. **A02 Carlos Pérez no se tocó.**

## Veredicto: **APROBADO**

No hay defectos bloqueantes ni mayores. Quedan 3 observaciones menores que no impiden fusionar.

## Pruebas automáticas

| Comprobación | Resultado | Evidencia |
|---|---|---|
| `npm test` | ✅ | 12 archivos, **207/207** (195 previas + 12 nuevas de QA en `src/lib/qa-cemi-b8.test.ts`) |
| `npx tsc --noEmit` | ✅ | exit 0 |
| `npx eslint .` | ✅ | exit 0, sin avisos |
| `npm run build` | ✅ | Compila. TypeScript OK. Las 14 rutas se generan. |
| Implementación = propuesta aprobada | ✅ | `diff Cemi.propuesta-B.tsx.txt src/components/Cemi.tsx`: el código es idéntico y solo cambian los comentarios de cabecera. `Piezas.tsx` ya no usa `motion-safe:animate-bounce`. |

Las pruebas nuevas de `qa-cemi-b8.test.ts` usan `renderToStaticMarkup`:
- `role="img"` y `aria-label="Cemi <estado>"` en los 5 estados. Con `decorativo` queda `aria-hidden`, sin `role` ni `aria-label`.
- **Borde del logo:** con 32, 48, 64, 72, 80 y 95 px solo aparece el isotipo; con 96, 112, 120, 136 y 150 px aparece el logo completo. `marca` lo fuerza en los dos sentidos.
- `<style>` y el festejo solo aparecen en «cumplida»: `animation: … 1.2s ease-out 1`, sin `infinite`, y `@media (prefers-reduced-motion:reduce){… animation:none}`.
- No usa `id`, `<image>`, `<filter>` ni `clipPath`, así que no se repiten ids aunque haya varios Cemi en la página.
- Escalera con 5 sugerencias: 0→descansando, 1→atento, 2 y 3→contento, 4→feliz, 5→cumplida.

## Pruebas en la app (localhost)

| Criterio | Resultado | Evidencia |
|---|---|---|
| **Descansando** con 0/5 (A01) | ✅ | `/asesor/A01/tarea` a 375 px: insignia «Descansando», SVG `aria-label="Cemi descansando"`, 120 px, logo completo, sin `<style>`. |
| Marcar 1 → **Atento** | ✅ | Clic en «Marcar como hecha» del ítem 1. En la BD, ítem 1 `hecha`. En la UI, «1 de 5», insignia «Atento», `aria-label="Cemi atento"`, saluda con la mano derecha. Captura `capturas_b8-cemi/b8-atento-375.png`. |
| Marcar 2 y 3 → **Contento** | ✅ | 2/5 y 3/5: «Contento», `aria-label="Cemi contento"`. |
| Marcar 4 → **Feliz** | ✅ | 4/5: «Feliz», «Falta 1 sugerencia», brazos arriba. Captura `b8-feliz-375.png`. |
| Marcar 5 → **¡Meta cumplida!** | ✅ | 5/5: «¡Meta cumplida!», «¡Tarea completa!», «Cemi dice: ¡Lo lograste! Cemi está de fiesta.». Brazos en V, estrella en el casco y confeti. `aria-label="Cemi ¡meta cumplida!"`. |
| Festejo de ~1,2 s y una sola vez | ✅ | En Edge headless se registraron `animationstart` y `animationend`. `/asesor/A01/tarea` (vista del admin): `cemi-salto` empieza en 4101 ms y termina en 5285 ms (**1,18 s**). No hay `animationiteration` y al final `document.getAnimations()` está vacío. El estilo calculado es `cemi-salto 1.2s x1`. En las demás cargas hubo un solo inicio y un solo fin por animación. |
| Sin animación con `prefers-reduced-motion` | ✅ | Emulado con CDP (`Emulation.setEmulatedMedia`): `animation-name` queda `none 0s`, sin eventos de animación. Cemi aparece quieto en la pose final. Captura `b8-cumplida-375-reduced-motion.png`. |
| Logo completo ≥ 96 px | ✅ | Tarjeta de tarea: 120 px a 375 y **136 px** a 1280. Inicio sin sesión: 112 px. En todos aparece el path de la palabra. |
| Solo isotipo < 96 px | ✅ | `/login` a 375 y 1280: Cemi de 72 px, decorativo, sin la palabra. Captura `b8-login-isotipo-375.png`. Los estados vacíos (`tarea` y `logros`, 64 px) se comprobaron con la prueba unitaria, porque A01 tiene datos y no se vació la BD para forzarlos. |
| Legibilidad sobre la tarjeta azul | ✅ | El contorno blanco separa el cuerpo y los brazos del azul. «ULTRACEM» se lee a 120 y 136 px. Las piezas azules del confeti solo se distinguen por su borde blanco, que es como lo define la propuesta. |
| Claro / oscuro | ⚠️ no aplica | La app no tiene tema oscuro (`globals.css` no define `prefers-color-scheme`). Con el modo oscuro emulado se ve igual que en claro y no hay regresión. |
| Sin scroll horizontal | ✅ | `scrollWidth == clientWidth` en `/`, `/login`, `/asesor/A01` (inicio, tarea, clientes, logros) y `/supervisor` (panel, metas, zonas), a 375 y 1280 px. |
| Sin errores de consola | ✅ | Ninguna entrada `error` o `warning` ni `exceptionThrown` en las 13 cargas headless. |
| Sin regresiones (supervisor incluido) | ✅ | Panel del equipo a 1280: 7,83 %, 4.653.177 t, 364.322 t, 100.996 t, ≈ 5.611 t por asesor. Metas y Zonas cargan bien. El supervisor que ve `/asesor/A01/tarea` recibe el mismo Cemi, sin botones para marcar. |
| Comparación con `propuesta.html` | ✅ | Coinciden las poses por estado, el contorno calcomanía, el logo en la franja azul, la estrella y el confeti en «cumplida» y las «zZ» en «descansando». El código es idéntico al de la propuesta B. |

## Defectos

No hay defectos bloqueantes ni mayores.

**M1 · Menor · El festejo se repite en cada carga de página con la meta cumplida**
- **Pasos:** con 5/5, abrir `/asesor/A01`, luego `/asesor/A01/tarea` y luego recargar.
- **Esperado según la propuesta:** «una vez». **Obtenido:** se anima una vez **por montaje** (1,2 s, sin bucle), así que vuelve a saltar en Inicio, en Tarea y en cada recarga.
- **Valoración:** no molesta, porque es corto y respeta reduced-motion. Si se quiere una sola vez al día, se puede recordar en `sessionStorage`.
- **Archivo:** `src/components/Cemi.tsx` y `Piezas.tsx`.

**M2 · Menor · El estado se anuncia dos veces en la tarjeta azul**
- La insignia dice «¡Meta cumplida!» y el SVG, que no es decorativo, añade `aria-label="Cemi ¡meta cumplida!"`. Un lector de pantalla lo dice dos veces.
- **Sugerencia:** usar `decorativo` en `HeroTarea`, porque el texto de al lado ya dice el estado. Lo mismo indica el comentario del propio prop.
- **Archivo:** `src/components/asesor/Piezas.tsx:33`.

**M3 · Menor (no es de B8) · La UI tarda 4–7 s en reflejar «Marcar como hecha» en dev**
- La BD se actualiza al instante, pero la tarjeta tarda en cambiar con `next dev`. Es la latencia de la acción de servidor y de la recarga en desarrollo. No se midió en el build de producción.

## Cambios hechos en la BD (Supabase real)

- **A01 Andrea Molina, tarea del 2026-10-21:** ítems 1 a 5 marcados como `hecha` sin resultado (15:59–16:09 UTC). Puntos: 300 → **350** (5 eventos `sugerencia_hecha` de +10). Tarea 5/5.
- Sesiones de Auth abiertas por el ayudante local para A01 (varias) y para `admin@ultracem.com`. No se cambiaron contraseñas ni datos de usuario.
- **A02 Carlos Pérez:** sin cambios (5 ítems pendientes, 430 puntos). A05 y los demás asesores: sin cambios.

## Archivos de QA
- `src/lib/qa-cemi-b8.test.ts` (sin rastrear).
- `docs/qa/capturas_b8-cemi/`: `b8-atento-375.png`, `b8-feliz-375.png`, `b8-cumplida-375-reduced-motion.png`, `b8-login-isotipo-375.png`.
