import type { Metadata } from "next";
import Link from "next/link";
import { AvisoMuestra, TarjetaError, TarjetaVacia } from "@/components/Avisos";
import { crearClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Panel del equipo" };

type Fila = { codigo: string; nombre: string; departamentos: { nombre: string } | { nombre: string }[] | null };

export default async function PanelEquipo() {
  const supabase = await crearClienteServidor();
  const { data, error } = supabase
    ? await supabase.from("asesores").select("codigo, nombre, departamentos(nombre)").order("codigo").returns<Fila[]>()
    : { data: null, error: new Error("sin configurar") };

  return (
    <>
      <div>
        <h1 className="text-[34px] font-bold leading-[1.05] lg:text-[44px]">Equipo comercial</h1>
        <p className="mt-1 text-texto-2">Abre la vista de cualquier asesor para acompañarlo.</p>
      </div>
      <AvisoMuestra />
      {error ? (
        <TarjetaError titulo="No pudimos cargar el equipo" mensaje="Revisa tu conexión e intenta de nuevo." reintentarHref="/supervisor" />
      ) : !data || data.length === 0 ? (
        <TarjetaVacia titulo="Aún no hay asesores" mensaje="Carga los datos de muestra con «npm run seed» para empezar." />
      ) : (
        <section aria-labelledby="titulo-asesores" className="rounded-tarjeta border border-borde bg-superficie">
          <h2 id="titulo-asesores" className="px-5 pb-2 pt-4 text-xl font-bold">
            Asesores ({data.length})
          </h2>
          <ul className="divide-y divide-pista">
            {data.map((a) => {
              const depto = Array.isArray(a.departamentos) ? a.departamentos[0] : a.departamentos;
              return (
                <li key={a.codigo} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                  <span>
                    <span className="font-semibold">{a.nombre}</span>
                    <span className="text-texto-2"> · {depto?.nombre ?? "Sin zona"}</span>
                  </span>
                  <Link
                    href={`/asesor/${a.codigo}`}
                    className="inline-flex min-h-11 items-center rounded-control border-[1.5px] border-azul px-3 text-sm font-semibold no-underline"
                  >
                    Ver su vista
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}
