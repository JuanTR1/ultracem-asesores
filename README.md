# Ultracem | Asesores

Copiloto comercial gamificado para los asesores del canal distribución de Ultracem: meta clara, clientes de hoy y avance a la vista. MVP del Reto Ultracem (equipo: Luis Arellana y Juan Trujillo).

- Requisitos: `docs/REQUISITOS.md` · Plan por bloques: `docs/PLAN.md` · Decisiones: `DECISIONES.md` · Cambios: `CHANGELOG.md`
- Página de presentación: `public/presentacion/index.html`. Es lo que ve en `/` quien no ha iniciado sesión (el proxy la sirve sin cambiar la URL); con sesión, `/` lleva a la vista de cada rol.
- Stack: Next.js 16 (App Router, TypeScript, Tailwind 4) + Supabase (Postgres, Auth, RLS) + Vercel. IA (Gemini) solo en el servidor.

## Correr en local

Requisitos: Node.js 20 o superior.

```bash
npm install
cp .env.example .env.local   # y completa los valores (ver «Variables de entorno»)
npm run dev                  # http://localhost:3000
```

Sin `.env.local` la app también arranca: muestra «Falta configurar Supabase» y el inicio de sesión queda deshabilitado.

Otros comandos:

| Comando | Qué hace |
|---|---|
| `npm run build` | Compila para producción |
| `npm run lint` | Revisa el código con ESLint |
| `npm test` | Pruebas unitarias del motor de cálculo (Vitest): cifras del PRD, semáforos, Atacar/Defender, color de cliente |
| `npm run seed:check` | Genera los datos de muestra y verifica las cifras del PRD **sin tocar Supabase** |
| `npm run seed` | Crea los usuarios de demo y carga los datos de muestra en Supabase |

Estado del servicio: `GET /api/health` → `{ "ok": true, "version": "0.1.0", "supabaseConfigurado": true|false, ... }` (nunca devuelve valores de llaves).

## Variables de entorno

| Variable | Dónde se usa | Pública |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Navegador y servidor | Sí (protegida por RLS) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Navegador y servidor | Sí (protegida por RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | Solo servidor y semilla. Salta RLS | **No**: nunca con prefijo `NEXT_PUBLIC_` |
| `GEMINI_API_KEY` | Solo servidor (tarea del día). Sin ella, la tarea sale por reglas | **No** |
| `GEMINI_MODEL` | Opcional: modelo de Gemini que se prueba primero. Si falla (404, 429, 5xx, > 7 s o respuesta inválida) se prueban en orden `gemini-3.5-flash-lite`, `gemini-flash-lite-latest` y `gemini-3.8-flash` (15 s en total); si ninguno sirve, la tarea sale por reglas. Los fallos se ven en los logs con el prefijo `[tarea-ia]` | No |
| `CRON_SECRET` | Solo servidor: protege el cron diario `/api/cron/tareas` y el reloj de avisos `/api/cron/notificaciones` | **No** |
| `SEED_DEMO_PASSWORD` | Solo la semilla, en local | **No** |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Navegador: suscripción a los avisos push de Cemi. Sin ella, solo campanita | Sí (es la llave pública) |
| `VAPID_PRIVATE_KEY` | Solo servidor: firma los avisos push | **No** |
| `VAPID_SUBJECT` | Solo servidor: contacto del remitente (`mailto:…`) | No |

Los archivos `.env*` están en `.gitignore` (excepto `.env.example`, que va sin valores). Si una llave se filtra, rótala en Supabase o Google AI Studio de inmediato.

## Base de datos en Supabase

1. Crea un proyecto en [Supabase](https://supabase.com) (capa gratuita) y copia la URL, la `anon key` y la `service_role key` (Project Settings → API).
2. Abre **SQL Editor → New query**, pega el contenido de `supabase/migrations/0001_esquema.sql` y pulsa **Run**; luego haz lo mismo con `0002_guardar_meta_atomica.sql` (cambio de meta e historial en una sola transacción) y con `0003_ranking.sql` (premios del ranking semanal, D-25). Crea las tablas, las funciones `es_admin()`, `mi_asesor_id()` y `resumen_nacional()`, y activa RLS en todas las tablas.
3. En `.env.local` pon `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` y `SEED_DEMO_PASSWORD` (contraseña común de los usuarios de demo, mínimo 8 caracteres).
4. Corre la semilla:

   ```bash
   npm run seed:check   # opcional: verifica las cifras sin conectarse
   npm run seed
   ```

   Carga 10 departamentos (6 zonas del equipo + resto del país), 47 municipios, 18 asesores, ≈ 1.080 clientes, ≈ 4.900 filas de ventas (ene–jul 2026), niveles, parámetros y puntos iniciales, y crea 19 usuarios de Auth:
   - Supervisor (rol `admin`): `admin@ultracem.com`
   - Asesores (rol `asesor`): `nombre.apellido@ultracem.com`, sin tildes (p. ej. `carlos.perez@ultracem.com`, `oscar.ramirez@ultracem.com`).
   - Contraseña de todos: la de `SEED_DEMO_PASSWORD`.
   - **No se envía ningún correo**: `@ultracem.com` es el dominio real del cliente, así que la semilla crea los usuarios con la API de administración (`auth.admin.createUser` con `email_confirm: true`) y nunca usa invitaciones, enlaces mágicos ni restablecimiento de contraseña. La app tampoco envía correos: el inicio de sesión es solo con correo y contraseña.

   Es idempotente: correrla otra vez actualiza las filas sin duplicarlas.

5. Comprobación rápida en el SQL Editor:

   ```sql
   select sum(mercado_t) from municipios;                                          -- 4.653.177
   select sum(toneladas) from ventas where periodo between '2026-01-01' and '2026-07-01'; -- 364.322
   select count(*) from asesores;                                                  -- 18
   select count(*) from perfiles where rol = 'admin';                              -- 1
   ```

**Permisos (RLS):** sin sesión no se lee nada. El asesor solo lee sus datos (sus clientes, ventas, tareas y puntos); el supervisor lee todo y puede abrir la vista de cualquier asesor. Ningún usuario escribe directo en la base: las escrituras pasan por el servidor con `service_role` después de validar sesión, rol y datos.

## Despliegue en Vercel

1. Sube el repositorio (privado) a GitHub.
2. En [Vercel](https://vercel.com) → **Add New → Project**, importa el repo. Framework: Next.js (se detecta solo). No hace falta cambiar el comando de build.
3. En **Settings → Environment Variables** agrega `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY` y `CRON_SECRET` (las tres últimas **sin** `NEXT_PUBLIC_`). El cron diario (`vercel.json`, 5:00 de Bogotá) pregenera la tarea del día de cada asesor. `SEED_DEMO_PASSWORD` no va en Vercel.
4. Despliega. Si el primer deploy se hace sin variables, la página muestra «Falta configurar Supabase»; al agregarlas, vuelve a desplegar (**Deployments → Redeploy**), porque las variables `NEXT_PUBLIC_` se incrustan al compilar.
5. Verifica `https://<tu-proyecto>.vercel.app/api/health`: `supabaseConfigurado` debe ser `true`.

Flujo de trabajo (D-13): una rama por bloque (`bloque/bN-nombre`) → PR → merge a `main`; Vercel despliega cada push.

## Créditos de datos
- **Mapa: Natural Earth.** Los departamentos de Colombia del mapa de Zonas salen de Natural Earth Admin 1 – States, Provinces 1:10m (dominio público, naturalearthdata.com). El módulo `src/lib/geo/colombia.ts` se genera con `scripts/geo/generar-colombia.mjs` (allí están los pasos); la descarga no se guarda en el repositorio.

## Avisos de Cemi (notificaciones)
Campanita en el encabezado y, si el navegador lo permite, avisos push (Chrome, Edge y Firefox en Android y escritorio; en iPhone solo con la app agregada a la pantalla de inicio). Detalle en DECISIONES D-45.

1. **Migración:** en Supabase → SQL Editor corre `supabase/migrations/0005_notificaciones.sql`. Crea las tablas, activa `pg_cron` y `pg_net` y programa 4 trabajos (hora de Bogotá: 7:30, 12:00 y 16:00 de lunes a sábado, y lunes 8:00).
2. **Secretos en Vault** (SQL Editor). Usa la URL pública de la app, sin barra final, y el mismo valor de `CRON_SECRET` que tiene Vercel:
   ```sql
   select vault.create_secret('https://TU-APP.vercel.app', 'app_url');
   select vault.create_secret('EL_MISMO_CRON_SECRET_DE_VERCEL', 'cron_secret');
   ```
   Para cambiarlos después: `select vault.update_secret((select id from vault.secrets where name = 'app_url'), 'https://nueva-url');`
3. **Llaves VAPID:** `npm run vapid` imprime el par en pantalla; cópialo a `.env.local` y a Vercel (no lo guardes en archivos del repositorio).
4. **Vercel → Settings → Environment Variables:** `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (pública), `VAPID_PRIVATE_KEY` (secreta, marcada como «Sensitive»), `VAPID_SUBJECT` (`mailto:…`). Luego **Redeploy**.
5. **Probar:** menú de perfil → «Avisos de Cemi» → «Activar avisos en este dispositivo» → «Enviarme un aviso de prueba». Para probar el reloj a mano: `curl -X POST -H "Authorization: Bearer <CRON_SECRET>" "https://TU-APP.vercel.app/api/cron/notificaciones?tipo=mediodia"`, o en Supabase `select public.llamar_cron_notificaciones('mediodia');` y luego `select * from net._http_response order by created desc limit 5;`.

## Chat con Cemi
Botón con Cemi abajo a la derecha en las vistas del asesor y del supervisor. Responde con datos de la base usando Gemini (la misma `GEMINI_API_KEY` de la tarea del día) y prepara acciones que se confirman en una tarjeta. Detalle en DECISIONES D-50.

1. **Migración (opcional):** en Supabase → SQL Editor corre `supabase/migrations/0007_chat.sql`. Activa el límite de 50 mensajes por usuario al día; sin ella el chat funciona sin límite y el servidor lo avisa en los logs (`[chat]`).
2. **Sin `GEMINI_API_KEY`**, con error de Gemini o al llegar al límite, Cemi lo avisa y muestra atajos que responden sin IA.
3. Las conversaciones no se guardan: viven en el navegador hasta recargar la página.

## Visitas extra desde «Mis clientes»
El asesor puede registrar hasta 3 visitas extra al día (5 pts cada una) a clientes en riesgo, en seguimiento o potenciales que no estén en su tarea de hoy; un mismo cliente, una vez cada 7 días. Detalle en DECISIONES D-55.

1. **Migración:** en Supabase → SQL Editor corre `supabase/migrations/0008_visitas_extra.sql`. Sin ella «Mis clientes» funciona como antes, sin el botón.
