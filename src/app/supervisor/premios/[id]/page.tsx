import type { Metadata } from "next";
import Link from "next/link";
import { TarjetaVacia } from "@/components/Avisos";
import { FormularioPremio } from "@/components/premios/FormularioPremio";
import { Tarjeta } from "@/components/ui";
import { cargarPremio, leerNiveles, urlImagenPremio } from "@/lib/datos/catalogo";

export const metadata: Metadata = { title: "Editar premio" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function EditarPremio({ params }: PageProps<"/supervisor/premios/[id]">) {
  const { id } = await params;
  const [premio, niveles] = await Promise.all([UUID.test(id) ? cargarPremio(id) : null, leerNiveles()]);
  return (
    <>
      <div>
        <Link href="/supervisor/premios" className="text-[15px] font-semibold">
          ← Premios
        </Link>
        <h1 className="mt-1 text-[34px] font-bold leading-[1.05]">Editar premio</h1>
      </div>
      {premio ? (
        <Tarjeta>
          <FormularioPremio premio={premio} niveles={niveles} imagenActual={urlImagenPremio(premio.imagen_path)} />
        </Tarjeta>
      ) : (
        <TarjetaVacia titulo="No encontramos este premio" mensaje="Puede que se haya eliminado. Vuelve al catálogo." />
      )}
    </>
  );
}
