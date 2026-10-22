"use client";

import { CargaCemi } from "@/components/CargaCemi";
import { useActionState } from "react";
import { asignarPremio, marcarPremioEntregado, type EstadoPremio } from "./acciones";

const boton =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-3 text-sm font-semibold disabled:cursor-not-allowed disabled:bg-pista disabled:text-texto-2";

function Mensaje({ estado }: { estado: EstadoPremio }) {
  if (!estado.mensaje) return null;
  return (
    <span role={estado.ok ? "status" : "alert"} className={`text-sm font-medium ${estado.ok ? "text-texto-2" : "text-critico-texto"}`}>
      {estado.mensaje}
    </span>
  );
}

export function AsignarPremio({ semana, departamento, puesto, deshabilitado }: { semana: string; departamento: string; puesto: number; deshabilitado?: boolean }) {
  const [estado, accion, guardando] = useActionState<EstadoPremio, FormData>(asignarPremio, {});
  return (
    <form action={accion} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="semana" value={semana} />
      <input type="hidden" name="departamento" value={departamento} />
      <input type="hidden" name="puesto" value={puesto} />
      <button type="submit" disabled={guardando || deshabilitado} className={`${boton} bg-azul text-white hover:bg-azul-hover`}>
        {guardando ? <CargaCemi variante={3} tamano="boton" sobre="azul" mensajes={["Asignando…"]} /> : "Asignar premio"}
      </button>
      <Mensaje estado={estado} />
    </form>
  );
}

export function MarcarEntregado({ premio }: { premio: string }) {
  const [estado, accion, guardando] = useActionState<EstadoPremio, FormData>(marcarPremioEntregado, {});
  return (
    <form action={accion} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="premio" value={premio} />
      <button type="submit" disabled={guardando} className={`${boton} border-[1.5px] border-azul bg-superficie text-azul hover:bg-azul-100`}>
        {guardando ? "Guardando…" : "Marcar entregado"}
      </button>
      <Mensaje estado={estado} />
    </form>
  );
}
