import { CargaCemi } from "@/components/CargaCemi";

/** Carga de Clientes: carretilla en camino (D-38). */
export default function Cargando() {
  return <CargaCemi variante={1} mensajes={["Cargando tus clientes…", "Llevando tus datos…", "Ya casi llegamos…"]} className="mt-6" />;
}
