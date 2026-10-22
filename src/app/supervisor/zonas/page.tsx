import type { Metadata } from "next";
import Link from "next/link";
import { AvisoMuestra, TarjetaError, TarjetaVacia } from "@/components/Avisos";
import { MapaZonas } from "@/components/MapaZonas";
import { SemaforoParticipacion } from "@/components/Semaforo";
import { EncabezadoSeccion, InsigniaZona, PorConfirmar, Tarjeta } from "@/components/ui";
import { ordenarPorOportunidad, type DepartamentoCalculado } from "@/lib/calculos/agregados";
import { cargarDatosSupervisor, etiquetaPeriodo } from "@/lib/datos/cargar";
import { formatoNumero, formatoPorcentaje, formatoToneladas } from "@/lib/formato";

export const metadata: Metadata = { title: "Zonas" };

/** RF-A2: brecha por departamento, Atacar / Defender, de mayor a menor oportunidad. */
export default async function Zonas() {
  const carga = await cargarDatosSupervisor();
  if (carga.estado === "error" || carga.estado === "sin-configurar")
    return <TarjetaError titulo="No pudimos cargar las zonas" mensaje="Revisa tu conexión e intenta de nuevo." reintentarHref="/supervisor/zonas" />;
  if (carga.estado === "vacio") return <TarjetaVacia titulo="Aún no hay zonas" mensaje="Carga los datos de muestra con «npm run seed»." />;

  const d = carga.datos;
  const zonas = ordenarPorOportunidad(d.resumen.departamentos.filter((x) => x.zona_comercial));
  const resto = d.resumen.departamentos.filter((x) => !x.zona_comercial);
  const restoMercado = resto.reduce((s, x) => s + x.mercadoT, 0);
  const restoVenta = resto.reduce((s, x) => s + x.ventasT, 0);

  return (
    <>
      <div>
        <h1 className="text-[34px] font-bold leading-[1.05] lg:text-[44px]">Zonas</h1>
        <p className="mt-1 text-texto-2">Dónde está la oportunidad · {etiquetaPeriodo(d.meses)}</p>
      </div>
      <AvisoMuestra />
      <Tarjeta aria-labelledby="titulo-mapa">
        <EncabezadoSeccion
          id="titulo-mapa"
          titulo="Mapa de rendimiento"
          ayuda="Cada departamento se colorea con el semáforo de la tabla (participación frente a su objetivo). Pasa el mouse o toca un departamento para ver el detalle; ábrelo para ver sus municipios."
        />
        <MapaZonas
          zonas={zonas.map((z) => ({
            codigo: z.codigo,
            nombre: z.nombre,
            participacion: z.participacion,
            objetivo: z.participacionObjetivo,
            oportunidadT: z.oportunidadT,
            estado: z.estado,
            semaforo: z.semaforo,
          }))}
        />
      </Tarjeta>
      <Tarjeta aria-labelledby="titulo-zonas" className="!p-0">
        <div className="px-4 pt-4 lg:px-5">
          <EncabezadoSeccion
            id="titulo-zonas"
            titulo="Brecha por departamento"
            ayuda="De mayor a menor oportunidad. Una zona que alcanza su objetivo queda con faltante 0 y en «Defender». El semáforo compara la participación con el objetivo de cada zona (D-14). Abre una zona para ver sus municipios."
          />
        </div>
        <div className="relative hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-[15px]">
            <thead>
              <tr className="bg-fondo text-left text-[13px] text-texto-2">
                <th scope="col" className="px-4 py-2.5 font-semibold">Departamento</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">Estado</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">Participación / objetivo</th>
                <th scope="col" className="px-3 py-2.5 text-right font-semibold">Faltan t</th>
                <th scope="col" className="px-3 py-2.5 text-right font-semibold">Mercado / venta t</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">Clientes</th>
                <th scope="col" className="px-4 py-2.5 font-semibold">Municipios</th>
              </tr>
            </thead>
            <tbody>
              {zonas.map((z) => (
                <tr key={z.id} className="border-t border-pista align-top">
                  <td className="px-4 py-3">
                    <Link href={`/supervisor/zonas/${z.codigo}`} className="font-semibold">
                      {z.nombre}
                    </Link>
                    {z.participacion_por_confirmar && (
                      <span className="mt-1 block">
                        <PorConfirmar />
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-3"><InsigniaZona estado={z.estado} /></td>
                  <td className="px-3 py-3">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="tabular-nums">
                        <strong>{formatoPorcentaje(z.participacion, 1)}</strong> / {formatoPorcentaje(z.participacionObjetivo, 0)}
                      </span>
                      <SemaforoParticipacion color={z.semaforo} />
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right text-[17px] font-bold tabular-nums">{formatoNumero(z.oportunidadT)}</td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {formatoNumero(z.mercadoT)}
                    <span className="block text-sm text-texto-2">venta {formatoNumero(z.ventasT)}</span>
                  </td>
                  <td className="px-3 py-3 text-sm tabular-nums">
                    {z.activos} activos
                    <span className="block text-texto-2">
                      {z.porRecuperar} por recuperar · {z.potenciales} potenciales
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm tabular-nums">
                    {z.municipiosConCompra} con compra
                    <span className="block text-texto-2">{z.municipiosSinCompra} sin cobertura</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="flex flex-col gap-2.5 px-4 pb-4 md:hidden">
          {zonas.map((z) => (
            <TarjetaZona key={z.id} z={z} />
          ))}
        </ul>
        <p className="border-t border-pista px-4 py-3 text-sm text-texto-2 lg:px-5">
          Resto del país (cuentas nacionales, fuera de las zonas del equipo): mercado {formatoToneladas(restoMercado)}, venta {formatoToneladas(restoVenta)}. Cuenta en el total nacional pero no en esta tabla.
        </p>
      </Tarjeta>
    </>
  );
}

function TarjetaZona({ z }: { z: DepartamentoCalculado }) {
  return (
    <li>
      <Link href={`/supervisor/zonas/${z.codigo}`} className="block rounded-tarjeta border border-borde p-3.5 text-tinta no-underline hover:border-azul hover:text-tinta">
        <div className="flex items-start justify-between gap-2">
          <span className="font-semibold">
            {z.nombre} {z.participacion_por_confirmar && <PorConfirmar />}
          </span>
          <InsigniaZona estado={z.estado} />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[15px]">
          <span className="tabular-nums">
            Participación <strong>{formatoPorcentaje(z.participacion, 1)}</strong> de {formatoPorcentaje(z.participacionObjetivo, 0)}
          </span>
          <SemaforoParticipacion color={z.semaforo} />
        </div>
        <p className="mt-1 text-[15px]">
          Faltan <strong className="tabular-nums">{formatoToneladas(z.oportunidadT)}</strong>
        </p>
        <p className="mt-1 text-sm text-texto-2 tabular-nums">
          Mercado {formatoToneladas(z.mercadoT)} · venta {formatoToneladas(z.ventasT)} · {z.activos} activos · {z.porRecuperar} por recuperar · {z.potenciales} potenciales · municipios {z.municipiosConCompra} con compra / {z.municipiosSinCompra} sin compra
        </p>
      </Link>
    </li>
  );
}
