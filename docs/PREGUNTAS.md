# Preguntas para el equipo · Reto Ultracem (día 2)

Fuente: `docs/PRD.txt` (v2, 19 oct 2026) y `docs/ENTREGABLES_DIA2.md`.
Objetivo: cerrar hoy las decisiones abiertas para desplegar el MVP v0 (`v0.1.0`) en una URL pública, gratis y rápido.

---

## 0. Mapa del alcance (resumen para contexto)

**Obligatorio (lo pidió el cliente)**
- KPI de participación 7,83 % → 10 % visible para el administrador (PRD §01, §02, A4).
- Vista administrador A1–A5: avance por asesor, brecha por departamento, cobertura por municipio, oportunidad nacional, edición de metas (PRD §04).
- Vista vendedor V1–V5: mi avance, clientes por color, tarea del día con IA y su razón, puntos/racha/niveles, recordatorio amable (PRD §05).
- Metas por asesor: 50 activos, 20 recuperados, 10 nuevos, 80 % municipios con compra, 100 % presupuesto (PRD §03).
- Semáforos de participación (≥10 / 8–9,99 / <8) y de asesor (≥100 / 80–99 / <80); zonas «Atacar»/«Defender» (PRD §03).
- La IA no inventa datos faltantes (PRD §06). Web que funciona en celular (PRD §02).
- Demo de 6 pasos sin intervención manual (PRD §07).
- Entregables: URL + etiqueta `v0.1.0`, 3 funcionalidades buenas, `DECISIONES.md` con 5+, repo privado sin llaves, 1 PR fusionado, manual de marca.

**Fuera de alcance (PRD §02)**: reemplazar o modificar el CRM, conexión automática con el CRM (se carga archivo), puntos en dinero o comisión, promociones por nivel, variables extra (productos complementarios), app móvil nativa.

**Abierto / libertad del equipo (PRD §02, §07)**: tecnología, diseño, nombre, mascota, mecánicas extra, formato de exportación del CRM, umbrales de color por cliente, acciones extra que dan puntos, racha L–V o L–S, premios simbólicos por nivel.

**Cifras por confirmar (PRD §01, §03, §06)**: oportunidad 100.974 t vs 100.996 t; participación de Atlántico; número de departamentos y municipios atendidos.

---

## A. Datos (lo más decisivo: sin datos no hay BD real ni demo)

**P1. ¿Tienen el archivo de muestra del cliente (Excel/CSV con nombres cambiados)?** (PRD §06)
- a) Sí, lo tenemos: compártanlo y díganos qué hojas/columnas trae (asesores, clientes, ventas por periodo, municipio, departamento, participación por zona).
- b) No lo tenemos: generamos datos de muestra coherentes con el PRD (mercado 4.653.177 t, ventas 364.322 t, 18 asesores, ~7 por debajo del presupuesto, 6 zonas con su estado) y los cargamos con un script de semilla.
- c) Lo tenemos parcial: usamos lo real y completamos con datos generados, marcando en la BD cuáles son sintéticos.
- **(Recomendada) b, o a si el archivo ya está a mano.** Porqué: no bloquea el despliegue de hoy; el script de semilla se reemplaza por el importador del archivo real cuando llegue, sin cambiar el modelo.
- Subpregunta: ¿existe la lista de **clientes no atendidos** por zona con algún dato de tamaño? Si no, la IA solo recomienda clientes actuales (PRD §06), salvo que generemos potenciales de muestra.

**P2. ¿Qué cifra mostramos para la oportunidad y qué hacemos con Atlántico?** (PRD §01, §03, §06)
- a) Calcular todo desde la BD con la fórmula del PRD y mostrar el resultado (sale ≈100.974 t con 2,17 pp; ≈100.996 t si se usa 465.318 − 364.322).
- b) Mostrar fijo 100.996 t como dice la tabla del PRD.
- c) Mostrar 100.974 t como dice la nota de §06.
- **(Recomendada) a**, con oportunidad = objetivo en toneladas − ventas actuales (≈100.996 t), y Atlántico con una participación de muestra marcada «por confirmar» en pantalla. Porqué: cumple «usa la BD real», evita cifras quemadas y la diferencia es solo redondeo de 7,83 %.

---

## B. Tecnología

**P3. ¿Qué stack usamos (web + base de datos real + hosting con URL pública)?**
- a) Next.js (React) + Supabase (Postgres) + Vercel.
- b) Next.js + Neon Postgres (vía Vercel) + Vercel.
- c) SvelteKit + Supabase + Vercel/Netlify.
- d) Streamlit (Python) + Supabase + Streamlit Community Cloud.
- **(Recomendada) a.** Porqué: todo tiene capa gratuita, despliegue en minutos con URL pública, Postgres real con panel para cargar el CSV, y es responsive/móvil sin esfuerzo extra (d se ve mal en celular).

**P4. ¿Qué proveedor y modelo de IA usamos para la tarea del día y los mensajes?** (PRD §06)
- a) Google Gemini Flash (versión vigente) con capa gratuita.
- b) Anthropic Claude Haiku (pago por uso, muy barato).
- c) OpenAI modelo «mini» (pago por uso).
- **(Recomendada) a, salvo que el equipo ya tenga llave/créditos de b o c.** Porqué: gratis para el volumen de una demo y suficiente para elegir clientes y redactar una frase; la llave va solo en variables de entorno del hosting.

**P5. ¿Qué pasa si la IA falla o tarda?**
- a) Respaldo por reglas: priorizar recuperar > nuevos > municipios sin compra, con razón generada por plantilla; se indica «sugerencia automática».
- b) Mostrar error y botón «reintentar».
- c) Pre-generar la tarea del día en la BD (una vez al día o al cargar datos) y servirla desde ahí; si falla, aplicar a).
- **(Recomendada) c (que incluye a).** Porqué: la demo no depende de la latencia de la IA en vivo, la tarea queda en la BD real y nunca hay pantalla vacía.

**P6. ¿Cómo se entra como administrador o vendedor?**
- a) Selector de usuario para la demo (elegir «Administrador» o uno de los 18 asesores), rol guardado en la BD, sin contraseña.
- b) Login real con Supabase Auth (correo + contraseña) y cuentas demo precargadas.
- c) Enlace mágico por correo.
- **(Recomendada) a.** Porqué: es lo más rápido, permite recorrer los 6 pasos de la demo sin fricción y los datos son de muestra anonimizados; el login real queda para la etapa 2.

---

## C. Prioridades de hoy

**P7. ¿Cuáles son las 3 funcionalidades buenas que priorizamos para hoy?** (ENTREGABLES: punta a punta, BD real, validación, carga/vacío/error, se entiende sola)
- a) (1) Panel admin: KPI nacional + asesores ordenados + departamentos atacar/defender (A4+A1+A2); (2) Tarea del día con IA, marcar hecha y sumar puntos (V3+V4); (3) Editar metas por asesor con recálculo (A5).
- b) (1) Panel admin (A4+A1); (2) Mi avance + clientes por color (V1+V2); (3) Tarea del día con IA (V3).
- c) (1) Mi avance (V1); (2) Clientes por color con detalle (V2); (3) Puntos, racha y niveles (V4+V5).
- **(Recomendada) a.** Porqué: cubre ambos roles, incluye un formulario con validación real (A5) y una escritura en BD (marcar tarea), y recorre los pasos 1, 3, 5 y 6 de la demo; el resto se completa en versión mínima.

---

## D. Reglas del juego y semáforos (el cliente las valida en la demo, PRD §07)

**P8. ¿Cuántos puntos vale cada acción y qué niveles y premios hay?** (PRD §05 V4)
- a) Tarea del día 10 · cliente recuperado 30 · cliente nuevo 50 · subir pedido promedio 20 · municipio nuevo con compra 40 (extra). Niveles cada 200 pts: Aprendiz, Constructor, Maestro de obra, Ingeniero, Leyenda. Premios simbólicos: insignia y mención en el panel.
- b) Igual que a), sin acciones extra (solo las 4 del PRD).
- c) Puntos proporcionales a toneladas vendidas.
- **(Recomendada) a.** Porqué: premia más lo que más mueve la participación (nuevos y municipios sin compra) y los niveles con nombres del oficio refuerzan la marca; nada se convierte en dinero (fuera de alcance).

**P9. ¿La racha cuenta de lunes a viernes o de lunes a sábado?** (PRD §07)
- a) Lunes a viernes.
- b) Lunes a sábado.
- c) Lunes a viernes; el sábado suma si se hace, pero no rompe la racha.
- **(Recomendada) c.** Porqué: muchos distribuidores atienden el sábado, pero no se castiga a quien descansa; mantiene el tono amable.

**P10. ¿Qué umbral define el color de cada cliente (rojo/amarillo/verde)?** (PRD §05 V2, §07)
- a) Compra del último periodo frente a su promedio de los 3 anteriores: verde ≥100 %, amarillo 80–99 %, rojo <80 % o sin compra (mismos cortes que el semáforo del asesor).
- b) Frente al pedido promedio objetivo del asesor (meta en t / 50 clientes).
- c) Por días sin compra: verde <30, amarillo 30–60, rojo >60.
- **(Recomendada) a.** Porqué: usa datos que ya trae el archivo, reutiliza cortes que el cliente ya conoce y es fácil de explicar en una frase.

---

## E. Marca y entrega

**P11. ¿Qué nombre, mascota e identidad usamos? (entregable 6: manual de marca)**
- a) El equipo ya tiene nombre y mascota: compártanlos.
- b) Proponemos: nombre «Ruta 10» (por la meta del 10 %), mascota un casco de obra amigable, colores derivados de Ultracem con verde/amarillo/rojo reservados para semáforos.
- c) Proponemos: nombre «Obra Diaria», mascota una mezcladora sonriente.
- **(Recomendada) b, si el equipo no tiene una propia.** Porqué: el nombre comunica el KPI y la mascota encaja con el sector; el manual se arma rápido (logo, paleta, tipografía, tono, uso de la mascota).

**P12. ¿Cómo manejamos el repositorio, los PR y los secretos?** (ENTREGABLES 4 y 5)
- a) GitHub privado; `main` protegida; ramas por funcionalidad; al menos 1 PR revisado por otro integrante antes de fusionar; llaves solo en variables de entorno de Vercel/Supabase; `.env*` en `.gitignore` y un `.env.example` sin valores.
- b) GitHub privado, trabajo directo en `main` y un único PR al final.
- c) GitLab privado con el mismo flujo de a).
- **(Recomendada) a.** Porqué: cumple «PR fusionado tras revisión» y «sin llaves en git» desde el primer commit, y Vercel se conecta directo a GitHub.
- Subpregunta: ¿quiénes integran el equipo y quién revisa los PR?

---

## Respuestas (20 oct 2026)

Equipo de desarrollo: **Luis Arellana y Juan Trujillo**. Sebastian Ordoñez y Sebastian Gonzalez son los autores del PRD, no integrantes del equipo.

| # | Respuesta | Decisión |
|---|---|---|
| P1 | **b**. Datos de muestra generados con un script de semilla, coherentes con el PRD. Incluye **clientes potenciales no atendidos** de muestra. Todo marcado en la BD como muestra (`es_muestra`). | D-01 |
| P2 | **a**. Todo se calcula desde la BD (≈ 100.996 t). Atlántico lleva una participación de muestra marcada «por confirmar». | D-02 |
| P3 | **a**. Next.js + Supabase (Postgres) + Vercel. | D-03 |
| P4 | **Gemini Flash** (versión vigente, capa gratuita), elegido por delegación del usuario. Solo desde el servidor y con la llave solo en variables de entorno. | D-04 |
| P5 | **c**. Tarea pregenerada y guardada en la BD, con respaldo por reglas etiquetado «sugerencia automática». | D-05 |
| P6 | **a**. Selector de usuario sin contraseña, por ahora. | D-06 |
| P7 | **a** (F1: A4 + A1 + A2; F2: V3 + V4; F3: A5) **y además los semáforos** (participación, asesor y color de cliente) como obligatorios hoy. | D-07 |
| P8 | **a** (10 / 30 / 50 / 20 / 40 puntos; un nivel cada 200; premios simbólicos), con niveles **de carrera de asesor comercial**: Asesor en formación → Asesor junior → Asesor consolidado → Asesor senior → Asesor élite. | D-08 |
| P9 | **c**. De lunes a viernes; el sábado suma pero no rompe la racha. | D-09 |
| P10 | **a**. Último periodo frente al promedio de los 3 anteriores: verde ≥ 100 %, amarillo 80–99 %, rojo < 80 % o sin compra. | D-10 |
| P11 | Identidad del usuario (`docs/diseno/referencias/`): azul Ultracem (~#1F4E9C, a confirmar) y mascota **Cemi** con «ULTRACEM» en la franja y 5 estados (Descansando, Atento, Contento, Feliz, ¡Meta cumplida!), sujeta a aprobación de Ultracem. Nombre del producto: **«Ruta 10», provisional y pendiente de confirmar**. | D-11, D-12 |
| P12 | **a**, sin revisión obligatoria de PR. Se mantiene el flujo rama → PR → merge (entregable 5). Llaves en variables de entorno, `.env*` en `.gitignore` y `.env.example` sin valores. | D-13 |
