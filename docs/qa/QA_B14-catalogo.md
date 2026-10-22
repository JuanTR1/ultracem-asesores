# QA B14 · Catálogo de puntos (rama `bloque/b14-catalogo`, commit 91e3344)

**Veredicto: APROBADO** (sin defectos bloqueantes ni mayores; quedan 2 menores).

Fecha: 2026-10-22. QA enfocado en lo de riesgo, como pidió el usuario. Pruebas en localhost contra el Supabase real (migración 0004 aplicada, `seed:puntos` cargado). Usuarios: Paola A11, Andrea A01 y admin. **Carlos A02 no se tocó.** Sesiones de prueba abiertas con un enlace mágico generado por la API de administración desde un script local: no se escribió ni se cambió ninguna contraseña.

## Resultados

| # | Criterio | Resultado | Evidencia |
|---|---|---|---|
| 1 | Niveles 0/1.000/3.000/6.000/10.000 en Logros, camino y encabezado | ✅ | Logros A01: «Los niveles se ganan con los puntos acumulados: 1.000, 3.000, 6.000 y 10.000», «Asesor en formación · 950 acumulados · 940 para canjear». Encabezado: «N puntos para canjear, M acumulados». |
| 1b | Saldo = acumulados − canjes no rechazados; canjear no baja el nivel | ✅ | A11: acumulados 4.700 antes y después de gastar 4.671 (saldo 29, sigue «Asesor consolidado»). Al rechazar un canje de 4.660, el saldo volvió (comprobado con una consulta). |
| 2 | Canje bloqueado por nivel / saldo / límite / cupo / pausado | ✅ | `canjear_premio` por RPC: `nivel`, `saldo`, `limite` (2.º del mes), `agotado` (cupo 1, ya usado por A01), `pausado`. |
| 2b | Concurrencia | ✅ | 6 llamadas en paralelo: límite 1 → `limite,ok,limite,limite,limite,limite`. Saldo para uno solo → 1 `ok` y 5 `saldo`. |
| 2c | Doble clic en «Sí, canjear» | ✅ / ⚠️ | Doble clic real (ratón): un solo canje (saldo 14 → 9). Tres `.click()` sintéticos en el mismo tick crearon 3 canjes (ver D-1). |
| 2d | El supervisor, en la vista del asesor, no puede canjear | ✅ | `/asesor/A11/canjear` como admin: «Disponible para este asesor.», sin botón. La acción del servidor exige `rol = asesor`. |
| 2e | RLS | ✅ | Con la sesión de A11: ve 3 canjes, 0 ajenos (hay 1 ajeno en la BD). Insertar en canjes, premios, puntos_eventos y Storage: «violates row-level security». Actualizar canjes o premios: 0 filas. `rpc canjear_premio` como A11 y como anónimo: «permission denied». No ve premios pausados. |
| 3 | Supervisor: crear / editar / pausar / eliminar | ✅ | Creó «QA B14 foto» con JPG 64×64 (la imagen carga). Al editar a 8 pts conservó la foto. Valores inválidos (nombre vacío, −5, «abc») muestran un mensaje en cada campo. Pausado → A01 no lo ve. «Sí, eliminar» → sale del catálogo. |
| 3b | Foto que no es imagen o pesa más de 2 MB | ✅ | Texto con extensión .jpg: «El archivo no parece una imagen JPG, PNG o WEBP válida.» (lo rechaza el servidor por la firma del archivo). JPG de 2,5 MB: «La imagen pesa más de 2 MB.» El formulario conserva lo escrito. |
| 3c | Bandeja de canjes: aprobar, rechazar con motivo, entregar | ✅ | Con el motivo vacío no envía (required, y el servidor exige mínimo 3). Rechazo con motivo: «Rechazado (1)» y el saldo vuelve. Aprobar → «Marcar entregado» → «Entregado (1)». |
| 3d | Solo el admin | ✅ | `errorPermisoAdmin` en las 3 acciones del servidor y en el layout de supervisor. RLS sin políticas de escritura (ver 2e). |
| 4 | Misión única D-37 | ✅ | A01: los botones dicen «Misión completada · +60 pts» (recuperar y nuevo) y «· +30 pts» (subir pedido). Con los campos ocultos `resultado` y `puntos` inyectados: «no se aceptan otros datos», 0 puntos. Sin extras: +30 (950 → 980). Recuperar: +60 → 1.040, «¡Subiste a Asesor junior!». En la BD: 10 + 20 y 10 + 50. Reenviar un ítem ya hecho no suma. La misión de municipio (+50) no salió en la tarea de A01; está cubierta por la prueba unitaria. |
| 5 | test / tsc / eslint / build | ✅ | vitest: 17 archivos, 279 pruebas OK. `tsc --noEmit`: 0 errores. eslint sin salida. `npm run build` OK. |
| 5b | 375 px sin desplazamiento horizontal | ✅ | `scrollWidth = 375` en Canjear (A11 y A01), Premios, Nuevo premio y Canjes. Tarjetas en 2 columnas (`166.5px 166.5px`), con candado y «Desbloquea en Asesor junior». |
| 5c | Sin secretos | ✅ | `.next/static` sin `SERVICE_ROLE`, `sb_secret`, `GEMINI_API_KEY` ni `AIza`. El diff 8047fb8~1..91e3344 no tiene llaves. |
| — | CA-14.1 (Carlos 2.980 → consolidado) | ⚠️ no verificado | Reservado para la demo por instrucción. Su saldo sigue en 2.980 y no tiene canjes. |

## Defectos

**D-1 · menor · Clics sintéticos muy rápidos crean varios canjes del mismo premio**
- Pasos: en un premio con límite alto (99 en total), abrir la confirmación y lanzar 3 `button.click()` seguidos en el mismo tick.
- Esperado: un solo canje. Obtenido: 3 canjes (todos válidos según las reglas). Un doble clic real con el ratón crea solo uno, y un premio con límite 1 nunca se duplica porque lo impide el servidor.
- Archivo probable: `src/components/premios/TarjetaPremio.tsx`. `disabled={pendiente}` llega tarde; conviene bloquear de forma síncrona (una ref o un estado puesto en `onSubmit`) o enviar una clave de idempotencia.

**D-2 · menor · Texto engañoso cuando el saldo no alcanza**
- Pasos: asesor consolidado con saldo 29 (todos sus premios ya desbloqueados) → «Canjear».
- Obtenido: «Sigue sumando puntos: pronto desbloqueas tu primer premio.» Sus premios no están bloqueados por nivel, le faltan puntos, y puede que ya haya canjeado antes.
- Archivo: `src/app/asesor/[codigo]/canjear/page.tsx:103`. Sugerencia: «Sigue sumando puntos para tu próximo canje.»

Nota (no es un defecto): al eliminar un premio con foto, la imagen se queda en Storage porque el borrado es lógico y conserva el historial.

Entorno: con el panel del navegador oculto, las vistas con Suspense se quedan en «Cargando…» (el navegador no ejecuta `requestAnimationFrame`). Con el panel visible cargan bien. No es un fallo de la app.

## Datos creados y borrados
- Creados: 9 premios «QA B14 …», 8 canjes (A11 ×7, A01 ×1), 1 foto en `premios/catalogo/`, 2 misiones completadas de A01 (4 eventos de puntos, 90 pts).
- Borrados: 8 canjes, 1 foto, 9 premios y 4 eventos de puntos. Los 2 ítems volvieron a «pendiente».
- Consulta final, igual al punto de partida: A11 4.700/4.700, 0 canjes · A01 950/950, 0 canjes · A02 2.980/2.980, 0 canjes · canjes 0 · premios 26 · Storage `catalogo` 0 · puntos_eventos 548 · ítems hechos 39.
- Efecto normal de la app: al abrir las vistas de A11 y A01 se generó su tarea del día, como en cualquier visita.
