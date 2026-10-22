import type { Metadata } from "next";
import { CintaMeta } from "@/components/animaciones/Widgets";
import { AvisoPrimerUso } from "@/components/avisos/AvisoPrimerUso";
import Link from "next/link";
import { AvisoMuestra } from "@/components/Avisos";
import { CemiDice, HeroTarea, MiAvance, Mosaicos, Recordatorio } from "@/components/asesor/Piezas";
import { Suspense } from "react";
import { RankingCargando, RankingResumenAsync } from "@/components/asesor/RankingAsesor";
import { ETIQUETA_ACCION } from "@/lib/tarea/reglas";
import { cargarDatosAsesor } from "@/lib/datos/cargar";
import { gamificacion } from "@/lib/datos/vista-asesor";
import { saludo } from "@/lib/fecha";
import { obtenerTareaDelDia } from "@/lib/tarea/servicio";

export const metadata: Metadata = { title: "Inicio" };

/** Inicio del asesor (diseño «Inicio»): Cemi y la tarea del día, recordatorio, logros y mi avance (V1). */
export default async function InicioAsesor({ params }: PageProps<"/asesor/[codigo]">) {
  const { codigo } = await params;
  const carga = await cargarDatosAsesor(decodeURIComponent(codigo).toUpperCase());
  if (carga.estado !== "ok") return null; // el layout ya muestra el estado
  const d = carga.datos;
  const t = await obtenerTareaDelDia(d);
  const tarea = t.estado === "error" ? null : t.tarea;
  const g = gamificacion(d, tarea);
  const base = `/asesor/${d.asesor.codigo}`;
  const siguiente = tarea?.items.find((i) => i.estado === "pendiente") ?? null;
  const clienteSiguiente = siguiente ? d.clientes.find((c) => c.id === siguiente.cliente_id) : null;

  return (
    <>
      <div>
        <p className="text-[15px] text-texto-2">
          {saludo()}, {d.asesor.nombre.split(" ")[0]}
        </p>
        <h1 className="mt-0.5 text-[34px] font-bold leading-[1.05]">Tu meta de hoy</h1>
      </div>
      <HeroTarea cemi={g.cemi} hechas={g.hechas} total={g.total} />
      <AvisoPrimerUso pregunta="¿Te aviso cuando tengas la tarea lista?" />
      <CemiDice cemi={g.cemi} animo={g.hechas === 0 ? tarea?.mensaje_animo : null} />
      {t.estado === "error" && (
        <section role="alert" className="rounded-tarjeta border border-critico-texto/30 bg-critico-fondo p-4">
          <p className="font-semibold text-critico-texto">{t.mensaje}</p>
          <Link href={base} className="mt-2 inline-flex min-h-11 items-center font-semibold">
            Reintentar
          </Link>
        </section>
      )}
      {g.pendientes > 0 && tarea?.mensaje_recordatorio && (
        <Recordatorio
          // El mensaje guardado nombra al primer cliente; si ya lo visitó, se invita al siguiente.
          mensaje={tarea.items[0]?.estado === "hecha" && clienteSiguiente ? `${clienteSiguiente.nombre} te espera hoy. ¿Le damos una vuelta?` : tarea.mensaje_recordatorio}
          pendientes={g.pendientes}
          href={`${base}/tarea`}
        />
      )}
      <Mosaicos racha={g.racha} nivel={g.nivel} puntos={g.puntos} saldo={g.saldo} />
      <Suspense fallback={<RankingCargando />}>
        <RankingResumenAsync asesorId={d.asesor.id} departamentoId={d.asesor.departamento_id} href={`${base}/logros`} />
      </Suspense>
      <section aria-label="Siguiente paso" className="flex flex-col gap-2.5 rounded-tarjeta border border-borde bg-superficie p-4">
        <span className="text-xs font-bold tracking-[0.14em] text-texto-2">SIGUIENTE PASO</span>
        {siguiente ? (
          <>
            <span className="text-[18px] font-semibold leading-snug">
              {ETIQUETA_ACCION[siguiente.tipo_accion]}: {clienteSiguiente?.nombre ?? "cliente sugerido"}
            </span>
            <span className="text-[15px] text-texto-2">{siguiente.razon}</span>
          </>
        ) : g.total > 0 ? (
          <span className="text-[18px] font-semibold leading-snug">¡Completaste tu tarea de hoy! Revisa tus clientes en rojo si quieres sumar más.</span>
        ) : (
          <span className="text-[18px] font-semibold leading-snug">Hoy no hay sugerencias. Revisa tus clientes por color.</span>
        )}
        <Link
          href={siguiente ? `${base}/tarea` : `${base}/clientes`}
          className="flex min-h-[52px] items-center justify-center rounded-control bg-amarillo px-4 text-[17px] font-bold text-tinta no-underline hover:bg-amarillo-borde hover:text-tinta"
        >
          {siguiente ? "Ver tu tarea de hoy" : "Ver mis clientes"}
        </Link>
      </section>
      {(d.asesor.cumplimiento ?? 0) >= 1 && <CintaMeta clave={`${d.asesor.codigo}:${d.meses[0]}:${d.meses[d.meses.length - 1]}`} />}
      <MiAvance d={d} />
      <AvisoMuestra />
    </>
  );
}
