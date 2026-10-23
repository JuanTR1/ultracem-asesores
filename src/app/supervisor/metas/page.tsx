import type { Metadata } from "next";
import { AvisoMuestra, TarjetaError, TarjetaVacia } from "@/components/Avisos";
import { DesplazarAAncla } from "@/components/DesplazarAAncla";
import { cargarDatosSupervisor } from "@/lib/datos/cargar";
import { formatoNumero, formatoPorcentaje } from "@/lib/formato";
import { ListaMetas } from "@/components/supervisor/ListaMetas";
import { leerFiltros } from "@/lib/calculos/filtros-asesores";

export const metadata: Metadata = { title: "Metas" };

const CAMPO = { participacion_objetivo: "Participación objetivo", clientes_objetivo: "Clientes objetivo" } as const;
const valorCampo = (campo: string, v: number | null) =>
  v === null ? "—" : campo === "participacion_objetivo" ? formatoPorcentaje(v) : formatoNumero(v);

/** RF-A5: definir las metas de cada asesor (participación objetivo y clientes objetivo) con recálculo. */
export default async function Metas({ searchParams }: PageProps<"/supervisor/metas">) {
  const sp = await searchParams;
  const { dep } = sp;
  const filtros = leerFiltros(sp);
  const carga = await cargarDatosSupervisor();
  if (carga.estado === "error" || carga.estado === "sin-configurar")
    return <TarjetaError titulo="No pudimos cargar las metas" mensaje="Revisa tu conexión e intenta de nuevo." reintentarHref="/supervisor/metas" />;
  if (carga.estado === "vacio") return <TarjetaVacia titulo="Aún no hay asesores" mensaje="Carga los datos de muestra con «npm run seed»." />;

  const d = carga.datos;
  const nombrePorId = new Map(d.resumen.asesores.map((a) => [a.id, a.nombre]));
  // Filtro por departamento (D-31): se recuerda en la URL (?dep=BOL).
  const deps = d.resumen.departamentos.filter((x) => d.resumen.asesores.some((a) => a.departamento_id === x.id)).sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  const depSel = deps.find((x) => x.codigo === (typeof dep === "string" ? dep.toUpperCase() : "")) ?? null;
  const asesores = [...d.resumen.asesores].sort((a, b) => a.departamento.localeCompare(b.departamento, "es") || a.nombre.localeCompare(b.nombre, "es"));
  const cambios = d.historialMetas.map((h) => ({
    quien: nombrePorId.get(h.asesor_id) ?? "Asesor",
    texto: `${CAMPO[h.campo as keyof typeof CAMPO] ?? h.campo} de ${valorCampo(h.campo, h.valor_anterior)} a ${valorCampo(h.campo, h.valor_nuevo)}`,
    cuando: new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" }).format(new Date(h.cambiado_en)),
  }));

  return (
    <>
      <div>
        <h1 className="text-[34px] font-bold leading-[1.05] lg:text-[44px]">Metas</h1>
        <p className="mt-1 text-texto-2">
          Define lo que se espera de cada asesor. Meta en toneladas = participación objetivo × mercado de su zona.
        </p>
      </div>
      <AvisoMuestra />
      <DesplazarAAncla />
      {typeof dep === "string" && dep !== "" && !depSel && <p role="status" className="text-sm text-texto-2">Ese departamento no existe; se muestran todos.</p>}
      {/* Departamento, nombre y estado se filtran al instante en el navegador (D-54). */}
      <ListaMetas asesores={asesores} deps={deps.map((x) => ({ id: x.id, codigo: x.codigo, nombre: x.nombre }))} depInicial={depSel?.codigo ?? null} filtrosIniciales={filtros} cambios={cambios} />
    </>
  );
}
