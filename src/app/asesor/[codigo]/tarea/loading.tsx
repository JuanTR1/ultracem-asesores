import { CargaCemi } from "@/components/CargaCemi";

/** Carga de la Tarea del día: mezcla en el trompo (la IA puede tardar 5–10 s) (D-38). */
export default function Cargando() {
  return <CargaCemi variante={2} mensajes={["Preparando tu tarea del día…", "Revisando a qué clientes ir hoy…", "Mezclando tus datos…"]} className="mt-6" />;
}
