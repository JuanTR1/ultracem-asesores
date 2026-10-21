import { Esqueleto } from "@/components/Avisos";

export default function Cargando() {
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      <span className="sr-only">Cargando el panel del equipo…</span>
      <Esqueleto className="h-11 w-64" />
      <Esqueleto className="h-9 w-full" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Esqueleto className="h-24" />
        <Esqueleto className="h-24" />
        <Esqueleto className="h-24" />
        <Esqueleto className="h-24" />
      </div>
      <Esqueleto className="h-80 w-full" />
    </div>
  );
}
