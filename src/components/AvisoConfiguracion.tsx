/** Estado claro cuando faltan las variables de Supabase (p. ej. primer deploy en Vercel). */
export function AvisoConfiguracion({ compacto = false }: { compacto?: boolean }) {
  return (
    <section
      role="status"
      className="rounded-tarjeta border-2 border-amarillo-borde bg-amarillo-100 p-4 text-tinta"
      aria-labelledby="aviso-config-titulo"
    >
      <h2 id="aviso-config-titulo" className="text-xl font-bold">
        Falta configurar Supabase
      </h2>
      <p className="mt-1 text-[15px]">
        La aplicación está en línea, pero todavía no está conectada a la base de datos, así que no se puede iniciar sesión.
      </p>
      {!compacto && (
        <p className="mt-2 text-sm text-texto-2">
          Para el equipo: agrega <code>NEXT_PUBLIC_SUPABASE_URL</code> y <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> en las
          variables de entorno (Vercel o <code>.env.local</code>) y vuelve a desplegar. Guía en el README.
        </p>
      )}
    </section>
  );
}
