"use client";

/** Error inesperado en la vista supervisor: mensaje amable y «Reintentar». */
export default function ErrorSupervisor({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section role="alert" className="rounded-tarjeta border border-critico-texto/30 bg-critico-fondo p-4">
      <h2 className="text-xl font-bold text-critico-texto">Algo no salió bien al cargar esta sección</h2>
      <p className="mt-1">Revisa tu conexión e intenta de nuevo.</p>
      <button
        type="button"
        onClick={reset}
        className="mt-3 inline-flex min-h-11 items-center rounded-control bg-azul px-4 font-semibold text-white hover:bg-azul-hover"
      >
        Reintentar
      </button>
    </section>
  );
}
