import { Podio } from "@/components/animaciones/Supervisor";
import type { Metadata } from "next";
import { TarjetaError, TarjetaVacia } from "@/components/Avisos";
import { EncabezadoSeccion, Tarjeta } from "@/components/ui";
import { lunesDeSemana, fechaBogota, lunesValido, premioDePuesto, SEMANAS_SELECCIONABLES, semanasRecientes, type FilaRanking, type RankingDepartamento } from "@/lib/calculos/ranking";
import { cargarRankingSemana, type PremioGuardado } from "@/lib/datos/ranking";
import { formatoNumero } from "@/lib/formato";
import { AsignarPremio, MarcarEntregado } from "./BotonesPremio";

export const metadata: Metadata = { title: "Ranking semanal" };

const fechaCorta = (f: string) => new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${f}T12:00:00Z`));
const fechaHora = (iso: string) => new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeZone: "America/Bogota" }).format(new Date(iso));

/** D-25: ranking semanal por departamento (lunes–sábado, hora de Bogotá). Solo el supervisor. */
export default async function RankingSemanal({ searchParams }: PageProps<"/supervisor/ranking">) {
  const { semana } = await searchParams;
  const ahora = new Date();
  const ahoraMs = ahora.getTime();
  const actual = lunesDeSemana(fechaBogota(ahora));
  // Solo la semana actual y las anteriores del selector (D-30): una semana futura o muy antigua
  // no se calcula ni se premia; se muestra la actual con un aviso.
  const opciones = semanasRecientes(new Date(), SEMANAS_SELECCIONABLES);
  const pedida = lunesValido(semana);
  const lunes = pedida && opciones.includes(pedida) ? pedida : actual;
  const fueraDeRango = typeof semana === "string" && semana !== "" && lunes !== semana;
  const carga = await cargarRankingSemana(lunes);

  return (
    <>
      <div>
        <h1 className="text-[34px] font-bold leading-[1.05] lg:text-[44px]">Ranking semanal</h1>
        <p className="mt-1 text-texto-2">Tareas realizadas por departamento, de lunes a sábado (hora de Bogotá). El domingo no cuenta.</p>
      </div>
      <form method="get" className="flex flex-wrap items-end gap-2" aria-label="Elegir semana">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Semana
          <select name="semana" defaultValue={lunes} className="min-h-11 rounded-control border border-borde-fuerte bg-superficie px-3 text-base">
            {opciones.map((l, i) => (
              <option key={l} value={l}>
                {fechaCorta(l)} – {fechaCorta(new Date(Date.parse(`${l}T12:00:00Z`) + 5 * 86400000).toISOString().slice(0, 10))}
                {i === 0 && l === actual ? " (en curso)" : ""}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="min-h-11 rounded-control bg-azul px-4 font-semibold text-white hover:bg-azul-hover">
          Ver
        </button>
      </form>
      <p className="rounded-control border border-amarillo bg-amarillo-100 px-3 py-2 text-sm">
        <strong>Premios propuestos · pendientes de aprobación de Ultracem.</strong> 1.º {premioDePuesto(1)!.nombre} · 2.º {premioDePuesto(2)!.nombre} ({premioDePuesto(2)!.detalle}) · 3.º{" "}
        {premioDePuesto(3)!.nombre}. Sin pagos reales.
      </p>

      {fueraDeRango && (
        <p role="status" className="rounded-control border border-borde-fuerte bg-superficie px-3 py-2 text-sm">
          Esa semana no está disponible (solo la actual y las {SEMANAS_SELECCIONABLES} anteriores). Se muestra la semana en curso.
        </p>
      )}
      {carga.estado !== "ok" ? (
        <TarjetaError titulo="No pudimos calcular el ranking" mensaje="Revisa tu conexión e intenta de nuevo." reintentarHref={`/supervisor/ranking?semana=${lunes}`} />
      ) : (
        <>
          <p className="flex flex-wrap items-center gap-2 text-[15px]">
            <span className={`rounded-full px-3 py-0.5 text-sm font-semibold ${carga.datos.cerrada ? "bg-azul-100 text-azul" : "bg-pista text-tinta"}`}>
              {carga.datos.cerrada ? "Semana cerrada" : "Provisional · semana en curso"}
            </span>
            <span className="text-texto-2">
              {carga.datos.cerrada ? "Ya puedes asignar los premios del top 3." : "Los premios se asignan cuando termine el sábado."}
            </span>
          </p>
          {carga.datos.cerrada && !carga.datos.premiosDisponibles && (
            <p role="status" className="rounded-control border border-borde-fuerte bg-superficie px-3 py-2 text-sm">
              El ranking se ve, pero para asignar premios falta aplicar la migración <code>0003_ranking.sql</code> en Supabase.
            </p>
          )}
          {carga.datos.ranking.filter((r) => r.valido).length === 0 && (
            <TarjetaVacia titulo="Ningún departamento tiene ranking" mensaje="Hace falta al menos 3 asesores en un departamento." />
          )}
          <div className="grid gap-4 xl:grid-cols-2">
            {carga.datos.ranking
              .filter((r) => r.valido)
              .map((r) => (
                <TarjetaDepartamento
                  key={r.departamento.id}
                  r={r}
                  lunes={lunes}
                  cerrada={carga.datos.cerrada}
                  premios={carga.datos.premios.filter((p) => p.departamento_id === r.departamento.id)}
                  premiosDisponibles={carga.datos.premiosDisponibles}
                  hace={ahoraMs - RECIENTE_MS}
                />
              ))}
          </div>
          {carga.datos.ranking.some((r) => !r.valido) && (
            <Tarjeta aria-labelledby="titulo-sin-ranking">
              <EncabezadoSeccion id="titulo-sin-ranking" titulo="Sin ranking esta semana (menos de 3 asesores)" ayuda="Sus asesores siguen ganando puntos con su tarea del día." />
              <ul className="flex flex-wrap gap-2">
                {carga.datos.ranking
                  .filter((r) => !r.valido)
                  .map((r) => (
                    <li key={r.departamento.id} className="rounded-full bg-pista px-3 py-1 text-sm font-semibold">
                      {r.departamento.nombre} · {r.asesores} {r.asesores === 1 ? "asesor" : "asesores"}
                    </li>
                  ))}
              </ul>
            </Tarjeta>
          )}
        </>
      )}
    </>
  );
}

/** Un premio asignado o entregado hace menos de 20 s se marca con el barrido de llana (#17, D-39). */
const RECIENTE_MS = 20_000;

function TarjetaDepartamento({
  r,
  lunes,
  cerrada,
  premios,
  premiosDisponibles,
  hace,
}: {
  r: RankingDepartamento;
  lunes: string;
  cerrada: boolean;
  premios: PremioGuardado[];
  premiosDisponibles: boolean;
  /** Instante (ms) desde el que un cambio de premio cuenta como reciente. */
  hace: number;
}) {
  const reciente = (puesto: number) => {
    const p = premios.find((x) => x.puesto === puesto);
    return !!p && Math.max(Date.parse(p.asignado_en), p.entregado_en ? Date.parse(p.entregado_en) : 0) > hace;
  };
  const accion = (f: FilaRanking) => {
    const puesto = f.puesto;
    if (puesto > 3) return null;
    if (!cerrada) return <span className="text-sm text-texto-2">Provisional</span>;
    const p = premios.find((x) => x.puesto === puesto);
    if (!p && f.tareas === 0) return <span className="text-sm text-texto-2">Sin tareas en la semana: no aplica premio</span>;
    if (!p) return <AsignarPremio semana={lunes} departamento={r.departamento.id} puesto={puesto} deshabilitado={!premiosDisponibles} />;
    if (p.estado === "asignado")
      return (
        <span className="flex flex-col gap-1">
          <span className="text-sm font-semibold">Asignado</span>
          <MarcarEntregado premio={p.id} />
        </span>
      );
    return <span className="text-sm font-semibold text-azul">Entregado el {fechaHora(p.entregado_en!)}</span>;
  };
  return (
    <Tarjeta aria-labelledby={`rk-${r.departamento.id}`} className="!p-0">
      <div className="px-4 pt-4 lg:px-5">
        <EncabezadoSeccion
          id={`rk-${r.departamento.id}`}
          titulo={r.departamento.nombre}
          ayuda={`${r.asesores} asesores · orden por tareas realizadas; empate: puntos de la semana y luego quien terminó antes.`}
        />
      </div>
      {(r.filas[0]?.tareas ?? 0) > 0 ? (
        <div className="px-4 pb-3 lg:px-5">
          <Podio filas={r.filas} />
        </div>
      ) : (
        // D-39 #15: el podio solo se levanta con tareas realizadas. Sin ellas, se dice por qué no está.
        <p className="mx-4 mb-3 rounded-control border border-dashed border-borde-fuerte px-3 py-2 text-sm text-texto-2 lg:mx-5">
          El podio se levanta cuando alguien de {r.departamento.nombre} complete su primera misión de la semana.
        </p>
      )}
      <ol className="flex flex-col gap-2 px-4 pb-4 lg:px-5">
        {r.filas.map((f) => {
          const premio = premioDePuesto(f.puesto);
          return (
            <li
              key={f.asesor_id}
              className={`relative flex flex-wrap items-center gap-x-3 gap-y-2 overflow-hidden rounded-control border px-3 py-2.5 ${f.puesto <= 3 ? "border-amarillo bg-amarillo-100" : "border-borde"}`}
            >
              {f.puesto <= 3 && reciente(f.puesto) && <span aria-hidden="true" className="an-llana-barrido" />}
              <span className={`cifra flex size-9 shrink-0 items-center justify-center rounded-full text-lg font-bold ${f.puesto <= 3 ? "bg-amarillo text-tinta" : "bg-pista"}`}>
                {f.puesto}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{f.nombre}</span>
                <span className="block text-sm text-texto-2 tabular-nums">
                  {f.tareas} {f.tareas === 1 ? "tarea realizada" : "tareas realizadas"} · {formatoNumero(f.puntos)} pts esta semana
                </span>
                {premio && <span className="block text-sm">{premio.nombre}</span>}
              </span>
              <span className="w-full sm:w-auto">{accion(f)}</span>
            </li>
          );
        })}
      </ol>
    </Tarjeta>
  );
}
