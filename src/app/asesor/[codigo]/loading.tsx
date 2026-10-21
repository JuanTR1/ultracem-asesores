import { Esqueleto } from "@/components/Avisos";

/** Carga de una sección del asesor (la tarea del día puede tardar hasta 10 s si la prepara la IA). */
export default function Cargando() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3.5">
      <span className="text-sm text-texto-2" role="status">Cargando… Si es la primera visita del día, preparamos tu tarea (puede tardar unos segundos).</span>
      <Esqueleto className="h-10 w-56" />
      <Esqueleto className="h-48 w-full rounded-[22px]" />
      <Esqueleto className="h-16 w-full" />
      <div className="grid grid-cols-3 gap-2.5">
        <Esqueleto className="h-24" />
        <Esqueleto className="h-24" />
        <Esqueleto className="h-24" />
      </div>
      <Esqueleto className="h-40 w-full" />
    </div>
  );
}