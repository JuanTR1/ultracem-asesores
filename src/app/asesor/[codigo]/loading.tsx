import { CargaCemi } from "@/components/CargaCemi";

/** Carga de Inicio del asesor: carretilla en camino. La primera visita del día también prepara la tarea (D-38). */
export default function Cargando() {
  return <CargaCemi variante={1} mensajes={["Llevando tus datos…", "Preparando tu tarea del día…", "Ya casi llegamos…"]} className="mt-6" />;
}
