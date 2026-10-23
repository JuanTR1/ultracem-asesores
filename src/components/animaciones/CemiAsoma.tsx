import { Cemi, type EstadoCemi } from "@/components/Cemi";

/**
 * Cemi asomando por detrás de una tarjeta (D-53): sube desde el borde superior y se queda
 * mirando, con un vaivén suave. Decorativo. La tarjeta que lo contiene debe ser `relative`.
 */
export function CemiAsoma({ estado = "atento", lado = "derecha" }: { estado?: EstadoCemi; lado?: "derecha" | "izquierda" }) {
  return (
    <div aria-hidden="true" className={`cemi-asoma ${lado === "izquierda" ? "cemi-asoma-izq" : ""}`}>
      <Cemi estado={estado} tamano={76} decorativo />
    </div>
  );
}
