import Link from "next/link";

/** Pestañas «Catálogo · Canjes» de la sección Premios del supervisor. */
export function PestanasPremios({ activa, enRevision }: { activa: "catalogo" | "canjes"; enRevision: number }) {
  const cls = (on: boolean) =>
    `inline-flex min-h-11 items-center gap-2 border-b-[3px] px-3 font-semibold no-underline ${on ? "border-amarillo text-azul hover:text-azul" : "border-transparent text-texto-2 hover:text-tinta"}`;
  return (
    <nav aria-label="Secciones de premios" className="flex gap-2 border-b border-borde">
      <Link href="/supervisor/premios" className={cls(activa === "catalogo")} aria-current={activa === "catalogo" ? "page" : undefined}>
        Catálogo
      </Link>
      <Link href="/supervisor/premios/canjes" className={cls(activa === "canjes")} aria-current={activa === "canjes" ? "page" : undefined}>
        Canjes
        {enRevision > 0 && (
          <span className="rounded-full bg-amarillo px-2 text-[13px] font-bold text-tinta tabular-nums">
            {enRevision}
            <span className="sr-only"> por entregar</span>
          </span>
        )}
      </Link>
    </nav>
  );
}
