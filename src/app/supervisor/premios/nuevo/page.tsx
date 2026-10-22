import type { Metadata } from "next";
import Link from "next/link";
import { FormularioPremio } from "@/components/premios/FormularioPremio";
import { Tarjeta } from "@/components/ui";
import { leerNiveles } from "@/lib/datos/catalogo";

export const metadata: Metadata = { title: "Nuevo premio" };

export default async function NuevoPremio() {
  const niveles = await leerNiveles();
  return (
    <>
      <div>
        <Link href="/supervisor/premios" className="text-[15px] font-semibold">
          ← Premios
        </Link>
        <h1 className="mt-1 text-[34px] font-bold leading-[1.05]">Nuevo premio</h1>
      </div>
      <Tarjeta>
        <FormularioPremio niveles={niveles} />
      </Tarjeta>
    </>
  );
}
