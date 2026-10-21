import type { Metadata } from "next";
import Link from "next/link";
import { AvisoMuestra, TarjetaError, TarjetaVacia } from "@/components/Avisos";
import { Insignia, SemaforoParticipacion, type Tono } from "@/components/Semaforo";
import { Cifra, EncabezadoSeccion, InsigniaZona, PorConfirmar, Tarjeta } from "@/components/ui";
import { ordenarMunicipios, type MunicipioCalculado } from "@/lib/calculos/agregados";
import type { MotivoPrioridad } from "@/lib/calculos/municipios";
import { cargarDatosSupervisor } from "@/lib/datos/cargar";
import { formatoNumero, formatoPorcentaje, formatoToneladas } from "@/lib/formato";

export const metadata: Metadata = { title: "Municipios" };

const MOTIVO: Record<MotivoPrioridad, [Tono, string]> = {
  sin_compra: ["critico", "Sin compra"],
  caida: ["riesgo", "Volumen en caída"],
  baja_participacion: ["riesgo", "Participación baja"],
  potencial_alto: ["neutro", "Potencial alto"],
  resto: ["ok", "Con compra"],
};
const POTENCIAL = { alto: "Alto", medio: "Medio", bajo: "Bajo" } as const;

/** RF-A3 (mínima): cobertura y prioridad de municipios de un departamento. */
export default async function MunicipiosZona({ params }: PageProps<"/supervisor/zonas/[codigo]">) {
  const { codigo } = await params;
  const carga = await cargarDatosSupervisor();
  if (carga.estado === "error" || carga.estado === "sin-configurar")
    return <TarjetaError titulo="No pudimos cargar los municipios" mensaje="Revisa tu conexión e intenta de nuevo." reintentarHref={`/supervisor/zonas/${codigo}`} />;
  if (carga.estado === "vacio") return <TarjetaVacia titulo="Aún no hay municipios" mensaje="Carga los datos de muestra con «npm run seed»." />;

  const d = carga.datos;
  const depto = d.resumen.departamentos.find((x) => x.codigo === decodeURIComponent(codigo).toUpperCase());
  if (!depto)
    return (
      <TarjetaVacia titulo="No encontramos esta zona" mensaje="Vuelve a la lista de zonas y elige un departamento." />
    );
  const munis = ordenarMunicipios(d.resumen.municipios.filter((m) => m.departamento_id === depto.id));

  return (
    <>
      <div>
        <Link href="/supervisor/zonas" className="text-[15px] font-semibold">
          ← Zonas
        </Link>
        <h1 className="mt-1 flex flex-wrap items-center gap-2 text-[34px] font-bold leading-[1.05] lg:text-[44px]">
          {depto.nombre} {depto.participacion_por_confirmar && <PorConfirmar />}
        </h1>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-texto-2">
          <InsigniaZona estado={depto.estado} />
          <span>
            Participación {formatoPorcentaje(depto.participacion, 1)} de un objetivo de {formatoPorcentaje(depto.participacionObjetivo, 0)}
          </span>
          <SemaforoParticipacion color={depto.semaforo} />
          <span>· faltan {formatoToneladas(depto.oportunidadT)}</span>
        </div>
      </div>
      <AvisoMuestra />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Cifra etiqueta="Municipios" valor={formatoNumero(depto.municipios)} />
        <Cifra etiqueta="Con compra" valor={formatoNumero(depto.municipiosConCompra)} />
        <Cifra etiqueta="Sin compra" valor={formatoNumero(depto.municipiosSinCompra)} />
        <Cifra etiqueta="Cobertura" valor={formatoPorcentaje(depto.cobertura, 0)} detalle="Meta de cobertura: 80 %" />
      </div>
      {depto.alertaConcentracion && depto.capitalNombre && (
        <p role="note" className="rounded-tarjeta border-l-4 border-amarillo-borde bg-amarillo-100 px-4 py-3 text-[15px]">
          <strong>Concentración:</strong> {depto.capitalNombre} concentra el {formatoPorcentaje(depto.pesoCapital, 0)} del mercado de {depto.nombre} (más del 65 %). Crecer en los demás municipios reduce el riesgo.
        </p>
      )}
      <Tarjeta aria-labelledby="titulo-munis" className="!p-0">
        <div className="px-4 pt-4 lg:px-5">
          <EncabezadoSeccion
            id="titulo-munis"
            titulo="Municipios por prioridad"
            ayuda="Primero los municipios sin compra, luego los que bajaron su volumen (último mes por debajo del 80 % de los 3 anteriores), los de participación baja y los de potencial constructivo alto. En empate, más oportunidad primero."
          />
        </div>
        <div className="relative hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-[15px]">
            <thead>
              <tr className="bg-fondo text-left text-[13px] text-texto-2">
                <th scope="col" className="px-4 py-2.5 font-semibold">#</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">Municipio</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">Situación</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">Participación</th>
                <th scope="col" className="px-3 py-2.5 text-right font-semibold">Mercado t</th>
                <th scope="col" className="px-3 py-2.5 text-right font-semibold">Venta t</th>
                <th scope="col" className="px-3 py-2.5 text-right font-semibold">Oportunidad t</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">Potencial</th>
                <th scope="col" className="px-4 py-2.5 font-semibold">Asesor</th>
              </tr>
            </thead>
            <tbody>
              {munis.map((m, i) => (
                <tr key={m.id} className="border-t border-pista">
                  <td className="px-4 py-2.5 tabular-nums text-texto-2">{i + 1}</td>
                  <td className="px-3 py-2.5 font-semibold">
                    {m.nombre}
                    {m.es_capital && <span className="ml-1 text-sm font-normal text-texto-2">(capital)</span>}
                  </td>
                  <td className="px-3 py-2.5"><Motivo m={m} /></td>
                  <td className="px-3 py-2.5">
                    <span className="mr-2 tabular-nums">{formatoPorcentaje(m.participacion, 1)}</span>
                    <SemaforoParticipacion color={m.semaforo} />
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{formatoNumero(m.mercadoT)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{formatoNumero(m.ventasT)}</td>
                  <td className="px-3 py-2.5 text-right font-bold tabular-nums">{formatoNumero(m.oportunidadT)}</td>
                  <td className="px-3 py-2.5">{POTENCIAL[m.potencial_constructivo]}</td>
                  <td className="px-4 py-2.5 text-sm">{m.asesores.join(", ") || "Sin asignar"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="flex flex-col gap-2.5 px-4 pb-4 md:hidden">
          {munis.map((m, i) => (
            <li key={m.id} className="rounded-tarjeta border border-borde p-3.5">
              <div className="flex items-start justify-between gap-2">
                <span className="font-semibold">
                  {i + 1}. {m.nombre}
                  {m.es_capital && <span className="ml-1 text-sm font-normal text-texto-2">(capital)</span>}
                </span>
                <Motivo m={m} />
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[15px]">
                <span className="tabular-nums">Participación {formatoPorcentaje(m.participacion, 1)}</span>
                <SemaforoParticipacion color={m.semaforo} />
              </div>
              <p className="mt-1 text-sm text-texto-2 tabular-nums">
                Oportunidad {formatoToneladas(m.oportunidadT)} · mercado {formatoToneladas(m.mercadoT)} · potencial {POTENCIAL[m.potencial_constructivo].toLowerCase()} · {m.asesores.join(", ") || "sin asignar"}
              </p>
            </li>
          ))}
        </ul>
      </Tarjeta>
    </>
  );
}

function Motivo({ m }: { m: MunicipioCalculado }) {
  const [tono, texto] = MOTIVO[m.motivo];
  return <Insignia tono={tono} texto={texto} />;
}
