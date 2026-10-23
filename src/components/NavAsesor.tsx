"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CascoIcono } from "@/components/animaciones/Escenas";

type Icono = "inicio" | "clientes" | "tarea" | "logros" | "canjear";
const ITEMS: { sufijo: string; etiqueta: string; icono: Icono }[] = [
  { sufijo: "", etiqueta: "Inicio", icono: "inicio" },
  { sufijo: "/clientes", etiqueta: "Clientes", icono: "clientes" },
  { sufijo: "/tarea", etiqueta: "Tarea", icono: "tarea" },
  { sufijo: "/logros", etiqueta: "Logros", icono: "logros" },
  { sufijo: "/canjear", etiqueta: "Canjear", icono: "canjear" },
];

function Svg({ nombre }: { nombre: Icono }) {
  const p = { width: 24, height: 24, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  if (nombre === "inicio") return <svg {...p}><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /></svg>;
  if (nombre === "clientes") return <svg {...p}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5" /></svg>;
  if (nombre === "tarea") return <svg {...p}><path d="M9 4h6v3H9z" /><path d="M7 5H5v16h14V5h-2" /><path d="M8.5 13l2.5 2.5 4.5-5" /></svg>;
  if (nombre === "canjear") return <svg {...p}><rect x="3" y="9" width="18" height="12" rx="1.5" /><path d="M2 9h20M12 9v12" /><path d="M12 9c-2.5-4-6.5-4-6.5-1.5S10 9 12 9c2 0 6.5 0 6.5-1.5S14.5 5 12 9z" /></svg>;
  return <svg {...p}><path d="M8 4h8v5a4 4 0 0 1-8 0z" /><path d="M8 6H4v1a3 3 0 0 0 4 3M16 6h4v1a3 3 0 0 1-4 3" /><path d="M12 13v4M9 21h6M10 17h4v4" /></svg>;
}

/**
 * Navegación del asesor (diseño «Inicio»): barra inferior fija en el celular con indicador amarillo;
 * en escritorio, barra horizontal bajo el encabezado. Solo lo del alcance del MVP (D-17).
 */
export function NavAsesor({ codigo }: { codigo: string }) {
  const ruta = usePathname();
  const base = `/asesor/${codigo}`;
  const iActivo = ITEMS.findIndex((it) => (it.sufijo === "" ? ruta === base : ruta.startsWith(base + it.sufijo)));
  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-borde bg-superficie pb-[env(safe-area-inset-bottom)] md:static md:border-b md:border-t-0 md:pb-0"
    >
      <ul className="relative mx-auto grid max-w-3xl grid-cols-5 px-1 md:flex md:gap-2 md:px-4">
        {/* #20 Casco que se desliza a la sección activa en la barra inferior (D-39). */}
        {iActivo >= 0 && (
          <li aria-hidden="true" className="an-casco-nav w-1/5 md:hidden" style={{ transform: `translateX(${iActivo * 100}%)`, left: "0.25rem" }}>
            <CascoIcono ancho={30} />
          </li>
        )}
        {ITEMS.map((it) => {
          const href = base + it.sufijo;
          const activo = it.sufijo === "" ? ruta === base : ruta.startsWith(href);
          return (
            <li key={it.sufijo} className="md:flex-none">
              <Link
                href={href}
                aria-current={activo ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center gap-0.5 pb-1 text-xs no-underline md:min-h-12 md:flex-row md:gap-2 md:px-3 md:text-[15px] ${
                  activo ? "font-bold text-azul hover:text-azul" : "font-semibold text-texto-2 hover:text-tinta"
                }`}
              >
                <span aria-hidden="true" className="mb-1.5 h-[3px] w-7 md:hidden" />
                {/* D-53: el ícono salta al activarse, se encoge al tocar y se eleva al pasar el mouse. */}
                <span className={`nav-ico ${activo ? "nav-ico-activo" : ""}`}>
                  <Svg nombre={it.icono} />
                </span>
                <span className={`nav-etq ${activo ? "nav-etq-activa md:border-b-[3px] md:border-amarillo md:pb-0.5" : ""}`}>{it.etiqueta}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
