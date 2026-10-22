import { CargaCemi } from "@/components/CargaCemi";

/** Carga de Canjear: carretilla en camino (D-38). */
export default function Cargando() {
  return <CargaCemi variante={1} mensajes={["Trayendo el catálogo…", "Revisando tu saldo…", "Ya casi llegamos…"]} className="mt-6" />;
}
