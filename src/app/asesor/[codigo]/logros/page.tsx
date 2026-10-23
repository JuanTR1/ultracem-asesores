import type { Metadata } from "next";
import { CemiAsoma } from "@/components/animaciones/CemiAsoma";
import { MuroRacha } from "@/components/animaciones/Escenas";
import { CintaMeta } from "@/components/animaciones/Widgets";
import { muroSemana } from "@/lib/animaciones";
import Link from "next/link";
import { CaminoNiveles, Mosaicos } from "@/components/asesor/Piezas";
import { Suspense } from "react";
import { RankingCargando, RankingTarjetaAsync } from "@/components/asesor/RankingAsesor";
import { Cemi } from "@/components/Cemi";
import { EncabezadoSeccion, Tarjeta } from "@/components/ui";
import { ETIQUETA_RESULTADO } from "@/lib/calculos/gamificacion";
import { MAX_VISITAS_EXTRA_DIA, PUNTOS_VISITA_EXTRA } from "@/lib/calculos/visitas-extra";
import { cargarDatosAsesor } from "@/lib/datos/cargar";
import { gamificacion } from "@/lib/datos/vista-asesor";
import { formatoNumero } from "@/lib/formato";

export const metadata: Metadata = { title: "Logros" };

const ACCION: Record<string, string> = {
  sugerencia_hecha: "Misión completada",
  ...Object.fromEntries(Object.entries(ETIQUETA_RESULTADO).map(([k, v]) => [k, `Bono · ${v}`])),
  ajuste_muestra: "Puntos de muestra (demo)",
  visita_extra: "Visita extra a un cliente",
};

/** RF-V4: puntos, racha y camino de niveles. Sin rankings ni comparaciones (RNF-5). */
export default async function LogrosAsesor({ params }: PageProps<"/asesor/[codigo]/logros">) {
  const { codigo } = await params;
  const carga = await cargarDatosAsesor(decodeURIComponent(codigo).toUpperCase());
  if (carga.estado !== "ok") return null;
  const d = carga.datos;
  const g = gamificacion(d, d.tareaHoy);
  const recientes = [...d.puntos].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 8);
  const fecha = (f: string) => new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${f}T12:00:00Z`));

  return (
    <>
      <h1 className="text-[34px] font-bold leading-[1.05]">Logros</h1>
      <Mosaicos racha={g.racha} nivel={g.nivel} puntos={g.puntos} saldo={g.saldo} />
      <Link
        href={`/asesor/${d.asesor.codigo}/canjear`}
        className="flex min-h-12 items-center justify-between gap-3 rounded-tarjeta border border-azul bg-azul-100 px-4 py-2.5 font-semibold text-tinta no-underline hover:text-tinta"
      >
        <span>
          Tienes <strong className="tabular-nums">{formatoNumero(g.saldo)} puntos</strong> para canjear en el catálogo.
        </span>
        <span aria-hidden="true" className="text-azul">→</span>
      </Link>
      {/* #12 La racha como un muro de ladrillos (D-39). */}
      <Tarjeta aria-labelledby="titulo-racha" className="relative border-amarillo">
        <CemiAsoma estado="feliz" />
        <h2 id="titulo-racha" className="sr-only">
          Tu racha
        </h2>
        <MuroRacha muro={muroSemana(d.puntos.filter((p) => p.accion === "sugerencia_hecha").map((p) => p.fecha), d.hoy)} dias={g.racha} hoy={d.hoy} />
        <p className="mt-2 text-center text-[14px] text-texto-2">La racha cuenta de lunes a viernes; el sábado suma pero no la rompe.</p>
      </Tarjeta>
      {(d.asesor.cumplimiento ?? 0) >= 1 && <CintaMeta clave={`${d.asesor.codigo}:${d.meses[0]}:${d.meses[d.meses.length - 1]}`} />}
      <Suspense fallback={<RankingCargando />}>
        <RankingTarjetaAsync asesorId={d.asesor.id} departamentoId={d.asesor.departamento_id} />
      </Suspense>
      <CaminoNiveles nivel={g.nivel} niveles={d.niveles} puntos={g.puntos} />
      <Tarjeta aria-labelledby="titulo-puntos">
        <EncabezadoSeccion
          id="titulo-puntos"
          titulo="Tus puntos recientes"
          ayuda={`Misión completada 10 + bono según el tipo de misión: cliente recuperado 50 · cliente nuevo 50 · municipio sin compra 40 · subir el pedido 20. Visita extra desde Mis clientes ${PUNTOS_VISITA_EXTRA} (hasta ${MAX_VISITAS_EXTRA_DIA} al día). Los puntos no se convierten en dinero.`}
        />
        {recientes.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-3 text-center">
            <Cemi estado="atento" tamano={64} decorativo />
            <p className="text-texto-2">Completa tu primera misión para sumar puntos.</p>
          </div>
        ) : (
          <ul className="divide-y divide-pista">
            {recientes.map((p, i) => (
              <li key={`${p.fecha}-${i}`} className="flex items-center justify-between py-2 text-[15px]">
                <span>
                  {ACCION[p.accion] ?? p.accion}
                  <span className="block text-sm text-texto-2">{fecha(p.fecha)}</span>
                </span>
                <strong className="tabular-nums text-azul">+{formatoNumero(p.puntos)}</strong>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </>
  );
}

