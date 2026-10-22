import Link from "next/link";
import { EscenaError, EscenaVacio } from "@/components/animaciones/Escenas";

/** RF-0.2: los datos son de muestra (es_muestra). Discreto, siempre visible en vistas con datos. */
export function AvisoMuestra() {
  return (
    <p className="rounded-control bg-amarillo-100 px-3 py-2 text-sm text-tinta">
      <strong className="font-semibold">Datos de muestra.</strong> Cifras generadas para la demo, coherentes con el PRD; los nombres
      de clientes son ficticios.
    </p>
  );
}

/** El supervisor está mirando la vista de un asesor para acompañarlo (D-15). */
export function AvisoComoSupervisor({ nombre }: { nombre: string }) {
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 rounded-tarjeta border border-azul/30 bg-azul-100 px-4 py-3 text-[15px]"
    >
      <span>
        Estás viendo la vista de <strong>{nombre}</strong> como supervisor.
      </span>
      <Link
        href="/supervisor"
        className="inline-flex min-h-11 items-center rounded-control bg-superficie px-3 font-semibold no-underline hover:bg-pista"
      >
        Volver al panel del equipo
      </Link>
    </div>
  );
}

/** Error amable con «Reintentar» (recarga la ruta actual). */
export function TarjetaError({ titulo, mensaje, reintentarHref }: { titulo: string; mensaje: string; reintentarHref: string }) {
  return (
    <section role="alert" className="flex flex-col items-center rounded-tarjeta border border-critico-texto/30 bg-critico-fondo p-4 text-center">
      {/* #11 Error: cae un cono de obra junto a Cemi (D-39). */}
      <EscenaError />
      <h2 className="an-aparece text-xl font-bold text-critico-texto">{titulo}</h2>
      <p className="an-aparece mt-1">{mensaje} Tus datos están a salvo.</p>
      <Link
        href={reintentarHref}
        className="mt-3 inline-flex min-h-11 items-center rounded-control bg-azul px-4 font-semibold text-white no-underline hover:bg-azul-hover hover:text-white"
      >
        Reintentar
      </Link>
    </section>
  );
}

/** Estado vacío con siguiente paso. */
export function TarjetaVacia({ titulo, mensaje }: { titulo: string; mensaje: string }) {
  return (
    <section className="flex flex-col items-center rounded-tarjeta border border-dashed border-borde-fuerte bg-superficie p-6 text-center">
      {/* #11 Vacío: Cemi entra con la carretilla (D-39). */}
      <EscenaVacio />
      <h2 className="an-aparece text-xl font-bold">{titulo}</h2>
      <p className="an-aparece mt-1 text-texto-2">{mensaje}</p>
    </section>
  );
}

/** #18 Cemento fraguando: bloque de carga para partes de una página (D-39). */
export function Esqueleto({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`an-fraguando ${className}`} />;
}
