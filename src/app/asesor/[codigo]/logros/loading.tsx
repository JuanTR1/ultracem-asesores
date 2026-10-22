import { CargaCemi } from "@/components/CargaCemi";

/** Carga de Logros: carretilla en camino (D-38). */
export default function Cargando() {
  return <CargaCemi variante={1} mensajes={["Llevando tus logros…", "Contando tus puntos…", "Ya casi llegamos…"]} className="mt-6" />;
}
