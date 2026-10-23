# Propuesta · Chat con Cemi más dinámico y ordenado (sobre B21)

**Decisión del usuario (2026-10-23): aprobada la variante B «Texto que se vierte» (D-51).** A y C quedan como propuesta para después.

Galería interactiva: `docs/diseno/propuesta-chat/galeria.html` (archivo único; ábrelo en el navegador, pulsa «Reproducir», marca «La quiero» y usa «Copiar mi selección»). Las tres variantes son **combinables**: se puede aprobar una, dos o las tres.

**Qué se tomó de los chats de referencia** (ChatGPT, Claude, iMessage, Intercom y guías de diseño de 2026):
- Las burbujas entran con resorte **desde el lado de quien habla** (usuario desde la derecha, Cemi desde la izquierda) y la animación corre **una sola vez**: no se repite al hacer scroll.
- El indicador de «pensando» va **en el lugar donde caerá la respuesta** (nada salta cuando llega) y se muestra **mínimo 300 ms** aunque la respuesta sea instantánea, para que no se sienta robótico.
- Respuestas con **tarjetas en línea** para cifras, confirmaciones y acciones rápidas, en vez de párrafos largos.
- **Chips de sugerencia** debajo de cada respuesta: menos tecleo y menos malentendidos.
- Todo respeta `prefers-reduced-motion: reduce`: estado final directo, sin movimiento.

**Reglas comunes (para el programador)**
- Solo CSS (keyframes/transiciones) + SVG en línea + JS mínimo. Sin librerías nuevas. Cemi se usa tal cual (`src/components/Cemi.tsx`).
- Duración ≤ 0,5 s por entrada; el «texto que se vierte» (B) va a ~70 ms por palabra y nunca pasa de 3 s en total (si el texto es más largo, se acelera).
- Las cifras nunca se animan «contando» desde cero (podría leerse un número falso a medio camino): aparecen completas, con pop o chip.
- Las tarjetas de acción siguen igual por dentro: la misma acción de servidor y la misma validación (D-50). Solo cambia cómo se ven.

| # | Variante | Qué cambia en el chat | Esfuerzo (h) | Prioridad sugerida |
|---|---|---|---|---|
| A | **Obra ordenada** | Respuestas de Cemi como **tarjeta estructurada**: título, cifras en «ladrillos» que caen en cascada, semáforo que se enciende como lámpara de obra, texto corto debajo. Separadores de contexto («HOY»). Indicador de «pensando» con **mixer girando** y frase («Cemi revisa tus cifras…»). Burbujas con resorte desde su lado. | 6 | **Alta**: es lo que más ordena. Requiere que las herramientas devuelvan la respuesta en bloques (título + cifras + texto), cosa que ya hacen por dentro. |
| B | **Texto que se vierte** | La respuesta aparece **palabra por palabra** con cursor; las cifras clave saltan como **chips amarillos**; el gráfico **se dibuja** (trazo progresivo y puntos que aparecen); el botón «Confirmar» **se llena de concreto** y aparece el sello «HECHO». | 5 | **Media**: la sensación de «en vivo» es la que más se nota en una demo. Ojo: Gemini responde completo (no en streaming), así que el efecto es visual sobre la respuesta ya validada; nunca muestra texto sin validar. |
| C | **Sugerencias en cascada** | **Chips de siguiente paso** bajo cada respuesta (Cemi los propone según el contexto: «Canjear la gorra», «Ver mis canjes»…), no solo cuando falla la IA. Respuestas largas llegan **plegadas** con «ver más». La cabecera muestra el **estado de Cemi** («Leyendo tu catálogo…», «Listo para ayudarte»). Al confirmar, la tarjeta se pinta en verde con ✓. | 4 | **Alta**: reduce tecleo en la calle y hace que el chat «guíe». Los chips los genera el servidor a partir de las herramientas usadas (sin pedirle más a la IA). |

**Total estimado:** ≈ 15 h para las tres. Recomendación: **A + C** primero (≈ 10 h): dan el orden y la guía; **B** después si se quiere más espectáculo para la demo.

**Notas de implementación**
- A: `RespuestaChat` gana un campo opcional `bloques` (título, cifras `{etiqueta, valor, tono}`, semáforo). Las herramientas de lectura ya tienen esos datos; solo se exponen. El texto libre de la IA queda como pie de la tarjeta.
- B: se anima en el cliente sobre `texto` ya validado; las cifras se detectan con el mismo `numerosEn` de la validación y se envuelven en chips. El gráfico SVG ya existe: se le añade `stroke-dasharray` + keyframe.
- C: `RespuestaChat.sugerencias: string[]` (máx. 3) que el servidor calcula según las herramientas llamadas (p. ej. tras `premios` → «Canjear <el más barato disponible>»). El estado de la cabecera sale de la última herramienta en ejecución (se devuelve en el resultado como `pasos`).
- Las tres comparten la entrada con resorte y el indicador «pensando» con mínimo de 300 ms (`setTimeout` antes de reemplazarlo).

**Sobre `npx create-video@latest` (Remotion)**
- Remotion es un framework para **renderizar videos MP4 con React**; no sirve para animar la interfaz del chat (sus animaciones van por número de fotograma, no por CSS). Por eso no se instaló en este proyecto.
- Sí sirve para un **video demo de la app** (recorrido de 60–90 s con Cemi, pantallas y el chat) para la presentación final del bootcamp. Si se aprueba, se crea en una carpeta aparte (`demo-video/`), fuera de la app, con `npx create-video@latest --blank`. Estimación: 6–8 h incluyendo capturas y guion.
