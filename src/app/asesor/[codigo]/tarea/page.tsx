import type { Metadata } from "next";
import { CemiAsoma } from "@/components/animaciones/CemiAsoma";
import Link from "next/link";
import { CemiDice, HeroTarea } from "@/components/asesor/Piezas";
import { ListaTarea, type ItemVista } from "@/components/asesor/ListaTarea";
import { Cemi } from "@/components/Cemi";
import { EncabezadoSeccion, Tarjeta } from "@/components/ui";
import { cargarDatosAsesor } from "@/lib/datos/cargar";
import { gamificacion } from "@/lib/datos/vista-asesor";
import { obtenerSesion } from "@/lib/supabase/sesion";
import { obtenerTareaDelDia } from "@/lib/tarea/servicio";

export const metadata: Metadata = { title: "Tu tarea de hoy" };

/** RF-V3 + RF-V4: la tarea del día con la razón de cada cliente y «Marcar como hecha». */
export default async function TareaAsesor({ params }: PageProps<"/asesor/[codigo]/tarea">) {
  const { codigo } = await params;
  const carga = await cargarDatosAsesor(decodeURIComponent(codigo).toUpperCase());
  if (carga.estado !== "ok") return null;
  const d = carga.datos;
  const [t, sesion] = await Promise.all([obtenerTareaDelDia(d), obtenerSesion()]);
  const tarea = t.estado === "error" ? null : t.tarea;
  const g = gamificacion(d, tarea);
  const puedeMarcar = sesion.estado === "con-sesion" && sesion.perfil.rol === "asesor" && sesion.perfil.asesor_id === d.asesor.id;
  const porId = new Map(d.clientes.map((c) => [c.id, c]));
  const muni = new Map(d.municipios.map((m) => [m.id, m.nombre]));
  const items: ItemVista[] = (tarea?.items ?? []).map((i) => {
    const c = porId.get(i.cliente_id);
    return {
      id: i.id,
      orden: i.orden,
      tipo_accion: i.tipo_accion,
      razon: i.razon,
      estado: i.estado,
      resultado: i.resultado,
      cliente: c?.nombre ?? "Cliente",
      codigoCliente: c?.codigo ?? null,
      municipio: (c && muni.get(c.municipio_id)) ?? "Sin dato",
      telefono: c?.telefono ?? null,
    };
  });

  return (
    <>
      <h1 className="text-[34px] font-bold leading-[1.05]">Tu tarea de hoy</h1>
      <HeroTarea cemi={g.cemi} hechas={g.hechas} total={g.total} />
      <CemiDice cemi={g.cemi} />
      {t.estado === "error" ? (
        <section role="alert" className="rounded-tarjeta border border-critico-texto/30 bg-critico-fondo p-4">
          <h2 className="text-xl font-bold text-critico-texto">{t.mensaje}</h2>
          <p className="mt-1">Revisa tu conexión e intenta de nuevo.</p>
          <Link href={`/asesor/${d.asesor.codigo}/tarea`} className="mt-3 inline-flex min-h-11 items-center rounded-control bg-azul px-4 font-semibold text-white no-underline hover:bg-azul-hover hover:text-white">
            Reintentar
          </Link>
        </section>
      ) : items.length === 0 ? (
        <section className="flex flex-col items-center gap-2 rounded-tarjeta border border-dashed border-borde-fuerte bg-superficie p-6 text-center">
          <Cemi estado="descansando" tamano={64} decorativo />
          <h2 className="text-xl font-bold">Hoy no hay sugerencias</h2>
          <p className="text-texto-2">No encontramos clientes por recuperar ni potenciales para hoy. Revisa tus clientes por color.</p>
          <Link href={`/asesor/${d.asesor.codigo}/clientes`} className="inline-flex min-h-11 items-center font-semibold">
            Ver mis clientes
          </Link>
        </section>
      ) : (
        <Tarjeta aria-labelledby="titulo-tarea" className="relative">
          <CemiAsoma estado="contento" />
          <EncabezadoSeccion
            id="titulo-tarea"
            titulo="Clientes sugeridos para hoy"
            ayuda="Prioridad: recuperar clientes, abrir nuevos y llegar a municipios sin compra. Cada misión completada suma 10 puntos más un bono según su tipo: recuperar o cliente nuevo +50, municipio sin compra +40, subir el pedido +20."
            accion={
              <span className="rounded-full bg-pista px-2.5 py-0.5 text-[13px] font-semibold" title={tarea?.modelo ? `Modelo ${tarea.modelo}` : "Motor de reglas"}>
                {tarea?.origen === "ia" ? "Sugerida con IA" : "Sugerencia automática"}
              </span>
            }
          />
          <ListaTarea items={items} puedeMarcar={puedeMarcar} />
        </Tarjeta>
      )}
    </>
  );
}
