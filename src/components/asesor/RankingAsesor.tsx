/**
 * Ranking semanal en la vista del ASESOR (D-25): solo su posición y su número de tareas.
 * Ningún nombre ni cifra de compañeros (RNF-5). Tono amable, sin regaño.
 */
import Link from "next/link";
import { Esqueleto } from "@/components/Avisos";
import { cargarRankingAsesor, type DatosRankingAsesor, type PremioGuardado } from "@/lib/datos/ranking";

const fechaCorta = (f: string) => new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${f}T12:00:00Z`));
const fechaHora = (iso: string) => new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeZone: "America/Bogota" }).format(new Date(iso));
const tareasTxt = (n: number) => `${n} ${n === 1 ? "tarea" : "tareas"} esta semana`;

function Trofeo() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0B4A94" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 4h8v5a4 4 0 0 1-8 0z" />
      <path d="M8 6H4v1a3 3 0 0 0 4 3M16 6h4v1a3 3 0 0 1-4 3" />
      <path d="M12 13v4M9 21h6M10 17h4v4" />
    </svg>
  );
}

/** Resumen corto para Inicio. */
export function RankingResumen({ datos, href }: { datos: DatosRankingAsesor | null; href: string }) {
  const p = datos?.posicion;
  if (!p) return null;
  return (
    <Link href={href} className="flex items-center gap-3 rounded-tarjeta border border-borde bg-superficie px-4 py-3 text-tinta no-underline hover:border-azul hover:text-tinta">
      <Trofeo />
      <span className="text-[15px]">
        {p.valido && p.puesto ? (
          <>
            <strong>Ranking semanal · {p.departamento}:</strong> vas {p.puesto}.º · {tareasTxt(p.tareas)}
          </>
        ) : (
          <>
            <strong>{tareasTxt(p.tareas)}.</strong> Tu departamento no tiene ranking semanal; cada tarea sigue sumando puntos.
          </>
        )}
      </span>
    </Link>
  );
}

function AvisoPremio({ p }: { p: PremioGuardado }) {
  return (
    <li className="rounded-control border-2 border-amarillo bg-amarillo-100 px-3 py-2.5">
      <span className="block font-bold">¡Ganaste un premio!</span>
      <span className="block text-[15px]">
        {p.puesto}.º puesto de la semana del {fechaCorta(p.semana_inicio)}: {p.premio}.
      </span>
      <span className="block text-sm text-texto-2">
        {p.estado === "entregado" && p.entregado_en ? `Entregado el ${fechaHora(p.entregado_en)}.` : "Asignado: tu supervisor te lo entregará."}
      </span>
    </li>
  );
}

/** Tarjeta completa para Logros. */
export function RankingTarjeta({ datos }: { datos: DatosRankingAsesor | null }) {
  if (!datos) return null;
  const p = datos.posicion;
  return (
    <section aria-labelledby="titulo-ranking" className="rounded-tarjeta border border-borde bg-superficie p-4 lg:p-5">
      <div className="mb-2 flex items-center gap-2">
        <Trofeo />
        <h2 id="titulo-ranking" className="font-texto text-xl font-bold">
          Ranking semanal{p ? ` · ${p.departamento}` : ""}
        </h2>
      </div>
      <p className="text-sm text-texto-2">
        Semana del {fechaCorta(datos.rango.lunes)} al {fechaCorta(datos.rango.sabado)} (lunes a sábado). Cuenta las sugerencias que marcas como hechas.
      </p>
      {p && (
        <p className="mt-3 text-[17px]">
          {p.valido && p.puesto ? (
            <>
              Vas <strong className="cifra text-[26px] text-azul">{p.puesto}.º</strong> · {tareasTxt(p.tareas)}.
            </>
          ) : (
            <>
              Llevas <strong>{tareasTxt(p.tareas)}</strong>. Tu departamento no tiene ranking semanal (hace falta al menos 3 asesores), pero cada tarea sigue sumando puntos.
            </>
          )}
        </p>
      )}
      {datos.premios.length > 0 && <ul className="mt-3 flex flex-col gap-2">{datos.premios.map((x) => <AvisoPremio key={x.id} p={x} />)}</ul>}
      <p className="mt-3 text-[13px] text-texto-2">Premios propuestos · pendientes de aprobación de Ultracem.</p>
    </section>
  );
}

/**
 * Versiones que cargan su propio ranking y se envuelven en <Suspense>: el resto de la página se
 * muestra mientras tanto con un bloque de «cemento fraguando» (#18, D-39).
 */
export async function RankingResumenAsync({ asesorId, departamentoId, href }: { asesorId: string; departamentoId: string; href: string }) {
  return <RankingResumen datos={await cargarRankingAsesor(asesorId, departamentoId)} href={href} />;
}
export async function RankingTarjetaAsync({ asesorId, departamentoId }: { asesorId: string; departamentoId: string }) {
  return <RankingTarjeta datos={await cargarRankingAsesor(asesorId, departamentoId)} />;
}
export function RankingCargando() {
  return (
    <div role="status" aria-label="Cargando tu ranking" className="flex flex-col gap-2 rounded-tarjeta border border-borde bg-superficie p-4">
      <Esqueleto className="h-5 w-48" />
      <Esqueleto className="h-4 w-full" />
      <Esqueleto className="h-4 w-2/3" />
    </div>
  );
}
