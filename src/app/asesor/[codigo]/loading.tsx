import { Esqueleto } from "@/components/Avisos";

export default function Cargando() {
  return (
    <main aria-busy="true" className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-3.5 px-4 py-4">
      <span className="sr-only">Cargando tu información…</span>
      <Esqueleto className="h-16 w-full" />
      <Esqueleto className="h-10 w-56" />
      <Esqueleto className="h-48 w-full rounded-[22px]" />
      <Esqueleto className="h-20 w-full" />
    </main>
  );
}
