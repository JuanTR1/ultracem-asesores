import { CargaCemi } from "@/components/CargaCemi";

/** Carga de las secciones del supervisor (Panel, Zonas, Metas, Ranking, Premios): carretilla en camino (D-38). */
export default function Cargando() {
  return <CargaCemi variante={1} mensajes={["Llevando los datos del equipo…", "Cargando la información…", "Ya casi llegamos…"]} className="mt-6" />;
}
