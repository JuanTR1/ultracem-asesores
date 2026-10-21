# Cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Versionado semántico.

## [0.1.0] - 2026-10-20

Primera versión del MVP de **Ultracem | Asesores** (en construcción por bloques; ver `docs/PLAN.md`).

### Añadido
- Proyecto Next.js 16 (App Router, TypeScript, Tailwind 4) con la guía visual «Ultracem Asesores»: Barlow / Barlow Condensed, azul `#0B4A94`, amarillo `#FFC20E`, logo y encabezado blanco con «ASESORES».
- Cemi en SVG con sus 5 estados (descansando, atento, contento, feliz, ¡meta cumplida!).
- Página de inicio y `/login` (correo y contraseña con Supabase Auth), con validación en cliente y servidor y estados de carga, error y «Falta configurar Supabase».
- Clientes de Supabase para navegador, servidor y `service_role` (solo servidor), y `src/proxy.ts` para refrescar la sesión.
- `/api/health`: `{ ok, version, supabaseConfigurado, ... }` sin exponer secretos.
- Esquema de base de datos `supabase/migrations/0001_esquema.sql` con perfiles y roles (`admin`, `asesor`) y RLS.
- Semilla `scripts/seed.mjs` con datos de muestra coherentes con el PRD (4.653.177 t de mercado, 364.322 t de ventas, 7,83 %, 18 asesores) y usuarios de demo; `npm run seed:check` la verifica sin tocar Supabase.
- Versión visible en el pie de página, leída de `package.json`.
