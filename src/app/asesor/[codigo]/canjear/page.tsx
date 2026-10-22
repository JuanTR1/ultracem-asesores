import type { Metadata } from "next";
import Link from "next/link";
import { TarjetaError } from "@/components/Avisos";
import { Insignia, type Tono } from "@/components/Semaforo";
import { TarjetaPremio, type VistaPremio } from "@/components/premios/TarjetaPremio";
import { EncabezadoSeccion, Tarjeta } from "@/components/ui";
import { evaluarCanje, NOMBRE_ESTADO_CANJE, NOMBRE_TIPO, textoLimite, TIPOS_PREMIO, usadosAsesor, type EstadoCanje, type TipoPremio } from "@/lib/calculos/catalogo";
import { cargarDatosAsesor } from "@/lib/datos/cargar";
import { AVISO_MIGRACION, cargarCatalogoAsesor, urlImagenPremio } from "@/lib/datos/catalogo";
import { gamificacion } from "@/lib/datos/vista-asesor";
import { formatoNumero } from "@/lib/formato";
import { obtenerSesion } from "@/lib/supabase/sesion";

export const metadata: Metadata = { title: "Canjear" };

const TONO_CANJE: Record<EstadoCanje, Tono> = { en_revision: "neutro", aprobado: "potencial", entregado: "ok", rechazado: "critico" };
const TIPO_PLURAL: Record<TipoPremio, string> = { merch: "Artículos", experiencia: "Experiencias", descuento: "Bonos de descuento", donacion: "Donaciones" };

/** Catálogo de puntos del asesor (B14, D-32 a D-35): saldo, filtros, tarjetas con su estado y «Mis canjes». */
export default async function Canjear({ params, searchParams }: PageProps<"/asesor/[codigo]/canjear">) {
  const { codigo } = await params;
  const sp = await searchParams;
  const base = `/asesor/${decodeURIComponent(codigo).toUpperCase()}/canjear`;
  const [carga, catalogo, sesion] = await Promise.all([cargarDatosAsesor(decodeURIComponent(codigo).toUpperCase()), cargarCatalogoAsesor(), obtenerSesion()]);
  if (carga.estado !== "ok") return null; // el layout ya muestra el estado
  const d = carga.datos;
  const g = gamificacion(d, d.tareaHoy);
  const puedeCanjear = sesion.estado === "con-sesion" && sesion.perfil.rol === "asesor";
  const niveles = [...d.niveles].sort((a, b) => a.orden - b.orden);
  const nivelOrden = g.nivel?.actual.orden ?? 1;

  const nivelSel = typeof sp.nivel === "string" && /^[1-5]$/.test(sp.nivel) ? Number(sp.nivel) : null;
  const tipoSel = typeof sp.tipo === "string" && (TIPOS_PREMIO as readonly string[]).includes(sp.tipo) ? (sp.tipo as TipoPremio) : null;
  const url = (nivel: number | null, tipo: TipoPremio | null) => {
    const q = new URLSearchParams();
    if (nivel) q.set("nivel", String(nivel));
    if (tipo) q.set("tipo", tipo);
    const s = q.toString();
    return s ? `${base}?${s}` : base;
  };

  const ahora = new Date();
  const vistas =
    catalogo.estado === "ok"
      ? catalogo.datos.premios.map((p) => {
          const usadosEq = catalogo.datos.usoEquipo.get(p.id) ?? 0;
          const e = evaluarCanje({ premio: p, nivelOrden, saldo: g.saldo, usadosAsesor: usadosAsesor(p, d.canjes, ahora), usadosEquipo: usadosEq });
          const v: VistaPremio & { nivel: number; tipoClave: TipoPremio } = {
            id: p.id,
            nombre: p.nombre,
            descripcion: p.descripcion,
            tipo: NOMBRE_TIPO[p.tipo],
            tipoClave: p.tipo,
            nivel: p.nivel_min,
            puntos: p.puntos,
            limite: textoLimite(p.limite_cantidad, p.limite_periodo),
            cupoRestante: p.cupo_equipo_mes === null ? null : Math.max(0, p.cupo_equipo_mes - usadosEq),
            ilustracion: p.ilustracion,
            imagenUrl: urlImagenPremio(p.imagen_path),
            aliadoPorConfirmar: p.aliado_por_confirmar,
            motivo: e.motivo,
            faltanPuntos: e.faltanPuntos,
            nivelRequerido: niveles.find((n) => n.orden === p.nivel_min)?.nombre ?? `nivel ${p.nivel_min}`,
          };
          return v;
        })
      : [];
  const filtradas = vistas.filter((v) => (!nivelSel || v.nivel === nivelSel) && (!tipoSel || v.tipoClave === tipoSel));
  const disponibles = vistas.filter((v) => v.motivo === null).length;
  // Texto del saldo según el caso real (QA_B14 D-2): nunca promete un premio que no aplica.
  const masBarato = vistas.filter((v) => v.motivo === "saldo").sort((a, b) => a.puntos - b.puntos)[0];
  const siguienteNivel = niveles.find((n) => n.orden > nivelOrden && vistas.some((v) => v.motivo === "nivel" && v.nivel === n.orden));
  const yaCanjeo = d.canjes.some((c) => c.estado !== "rechazado");
  const mensajeSaldo = [
    disponibles > 0
      ? `Hoy puedes canjear ${disponibles} ${disponibles === 1 ? "premio" : "premios"}.`
      : masBarato
        ? `Te faltan ${formatoNumero(masBarato.faltanPuntos)} puntos para tu ${yaCanjeo ? "próximo" : "primer"} canje: ${masBarato.nombre}.`
        : !siguienteNivel
          ? "Ya canjeaste lo disponible por ahora. Los límites se renuevan en el siguiente periodo."
          : "",
    siguienteNivel ? `Sube a ${siguienteNivel.nombre} para desbloquear más premios.` : "",
  ]
    .filter(Boolean)
    .join(" ");
  const chip = (activo: boolean) =>
    `inline-flex min-h-10 shrink-0 items-center rounded-full border px-3.5 text-[14px] font-semibold no-underline ${
      activo ? "border-azul bg-azul text-white hover:text-white" : "border-borde-fuerte bg-superficie text-tinta hover:border-azul hover:text-tinta"
    }`;

  return (
    <>
      <div>
        <h1 className="text-[34px] font-bold leading-[1.05]">Canjear</h1>
        <p className="mt-1 text-texto-2">Cambia tus puntos por premios. Canjear no te baja de nivel.</p>
      </div>

      <Tarjeta aria-labelledby="titulo-saldo" className="border-amarillo-borde bg-amarillo-100">
        <h2 id="titulo-saldo" className="sr-only">
          Tu saldo
        </h2>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[13px] font-semibold text-texto-2">Saldo para canjear</p>
            <p className="cifra text-[40px] font-bold leading-none text-puntos-texto tabular-nums">
              <span aria-hidden="true">★ </span>
              {formatoNumero(g.saldo)} <span className="text-lg">pts</span>
            </p>
          </div>
          <div className="text-right text-[14px]">
            <p>
              Acumulados: <strong className="tabular-nums">{formatoNumero(g.puntos)}</strong>
            </p>
            <p>{g.nivel?.actual.nombre}</p>
          </div>
        </div>
        {catalogo.estado === "ok" && (
          <p className="mt-2 text-[14px]">
            {mensajeSaldo}
          </p>
        )}
      </Tarjeta>

      {catalogo.estado === "sin-migracion" || !d.canjesDisponibles ? (
        <Tarjeta>
          <p className="text-texto-2">{AVISO_MIGRACION}</p>
        </Tarjeta>
      ) : catalogo.estado !== "ok" ? (
        <TarjetaError titulo="No pudimos cargar el catálogo" mensaje="Revisa tu conexión e intenta de nuevo." reintentarHref={base} />
      ) : (
        <section aria-labelledby="titulo-catalogo" className="flex flex-col gap-3">
          <h2 id="titulo-catalogo" className="font-texto text-xl font-bold">
            Catálogo
          </h2>
          <nav aria-label="Filtrar por nivel" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            <Link href={url(null, tipoSel)} className={chip(!nivelSel)} aria-current={!nivelSel ? "page" : undefined} scroll={false}>
              Todos los niveles
            </Link>
            {niveles.map((n) => (
              <Link key={n.orden} href={url(n.orden, tipoSel)} className={chip(nivelSel === n.orden)} aria-current={nivelSel === n.orden ? "page" : undefined} scroll={false}>
                {n.orden > nivelOrden && (
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" className="mr-1" role="img" aria-label="bloqueado">
                    <rect x="3.5" y="7" width="9" height="7" rx="1.5" />
                    <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
                  </svg>
                )}
                Nivel {n.orden}
              </Link>
            ))}
          </nav>
          <nav aria-label="Filtrar por tipo" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            <Link href={url(nivelSel, null)} className={chip(!tipoSel)} aria-current={!tipoSel ? "page" : undefined} scroll={false}>
              Todos
            </Link>
            {TIPOS_PREMIO.map((t) => (
              <Link key={t} href={url(nivelSel, t)} className={chip(tipoSel === t)} aria-current={tipoSel === t ? "page" : undefined} scroll={false}>
                {TIPO_PLURAL[t]}
              </Link>
            ))}
          </nav>
          {filtradas.length === 0 ? (
            <Tarjeta>
              <p className="text-texto-2">No hay premios con estos filtros.</p>
              <Link href={base} className="mt-2 inline-block font-semibold">
                Ver todo el catálogo
              </Link>
            </Tarjeta>
          ) : (
            niveles
              .filter((n) => filtradas.some((v) => v.nivel === n.orden))
              .map((n) => (
                <div key={n.orden} className="flex flex-col gap-2">
                  <h3 className="flex flex-wrap items-baseline gap-x-2 text-[15px] font-bold">
                    Nivel {n.orden} · {n.nombre}
                    <span className="text-[13px] font-normal text-texto-2">
                      {n.orden <= nivelOrden ? "desbloqueado" : `desde ${formatoNumero(n.puntos_min)} puntos acumulados`}
                    </span>
                  </h3>
                  <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {filtradas
                      .filter((v) => v.nivel === n.orden)
                      .map((v) => (
                        <TarjetaPremio key={v.id} p={v} saldo={g.saldo} puedeCanjear={puedeCanjear} />
                      ))}
                  </ul>
                </div>
              ))
          )}
          <p className="text-[13px] text-texto-2">
            Catálogo propuesto, pendiente de aprobación de Ultracem. Los bonos de descuento no son dinero y los aliados están por confirmar.
          </p>
        </section>
      )}

      <Tarjeta aria-labelledby="titulo-mis-canjes">
        <EncabezadoSeccion
          id="titulo-mis-canjes"
          titulo="Mis canjes"
          ayuda="Cada canje pasa por revisión del supervisor. Si se rechaza, los puntos vuelven a tu saldo."
        />
        {d.canjes.length === 0 ? (
          <p className="text-texto-2">Aún no has canjeado premios.</p>
        ) : (
          <ul className="divide-y divide-pista">
            {d.canjes.map((c) => (
              <li key={c.id} className="flex flex-wrap items-start justify-between gap-2 py-2.5 text-[15px]">
                <span className="min-w-0">
                  <strong>{c.premio_nombre}</strong>
                  <span className="block text-sm text-texto-2">
                    {new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeZone: "America/Bogota" }).format(new Date(c.creado_en))} · {formatoNumero(c.puntos)} pts
                  </span>
                  {c.estado === "rechazado" && (
                    <span className="block text-sm">
                      Puntos devueltos. Motivo: {c.motivo}
                    </span>
                  )}
                </span>
                <Insignia tono={TONO_CANJE[c.estado]} texto={NOMBRE_ESTADO_CANJE[c.estado]} />
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </>
  );
}
