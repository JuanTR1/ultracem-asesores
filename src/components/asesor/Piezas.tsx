/** Piezas de la vista del asesor (diseño «Inicio» y «Logros» de Ultracem Asesores). */
import Link from "next/link";
import { CascoIcono } from "@/components/animaciones/Escenas";
import { BarraMixer } from "@/components/animaciones/Celebracion";
import { CemiAterriza, TrompoMeta } from "@/components/animaciones/Widgets";
import { Cemi, CEMI_ESTADOS, type EstadoCemi } from "@/components/Cemi";
import { BarraProgreso, EncabezadoSeccion, Tarjeta } from "@/components/ui";
import type { PosicionNivel } from "@/lib/calculos/gamificacion";
import { aportePorAsesor, oportunidadT, participacion } from "@/lib/calculos/participacion";
import { etiquetaPeriodo, type DatosAsesor } from "@/lib/datos/cargar";
import { formatoNumero, formatoPorcentaje, formatoToneladas } from "@/lib/formato";

/** Tarjeta azul con Cemi y el avance de la tarea del día. */
export function HeroTarea({ cemi, hechas, total }: { cemi: EstadoCemi; hechas: number; total: number }) {
  const avance = total > 0 ? hechas / total : 0;
  const faltan = total - hechas;
  return (
    <section aria-label="Tarea del día" className="flex flex-col overflow-hidden rounded-[22px] bg-azul pb-3.5 pl-[18px] pr-2 pt-[18px] text-white">
      <div className="flex items-end">
        <div className="flex min-w-0 flex-1 flex-col gap-2.5 pb-1.5">
          <span className="self-start rounded-full bg-amarillo px-3 py-0.5 text-[13px] font-bold text-tinta">{CEMI_ESTADOS[cemi].nombre}</span>
          <span className="text-xs font-semibold tracking-[0.14em] text-azul-suave">TAREA DEL DÍA</span>
          <span className="flex items-baseline gap-1.5">
            <span className="cifra text-[56px] font-bold leading-[0.95]">{hechas}</span>
            <span className="text-[15px] text-azul-suave">de {total} {total === 1 ? "sugerencia hecha" : "sugerencias hechas"}</span>
          </span>
          <span className="text-sm text-azul-suave">
            {total === 0 ? "Hoy no hay sugerencias." : faltan === 0 ? "¡Tarea completa!" : `${faltan === 1 ? "Falta 1 sugerencia" : `Faltan ${faltan} sugerencias`}`}
          </span>
        </div>
        <div className="w-[120px] shrink-0 sm:w-[136px]">
          {/* El festejo (1,2 s, una vez, respeta prefers-reduced-motion) va dentro del SVG de Cemi. Se ve a 120–136 px: logo completo. */}
          <CemiAterriza>
            <Cemi estado={cemi} tamano={120} marca className="-mb-1 block h-auto w-full" />
          </CemiAterriza>
        </div>
      </div>
      {/* El camión mixer llena la barra de cemento a lo ancho; avanza al completar una misión (D-43). */}
      <div className="pr-2.5 pt-1">
        <BarraMixer hasta={Math.round(avance * 100)} etiqueta="Avance de la tarea del día" sobreAzul />
      </div>
    </section>
  );
}

/** «Cemi dice»: el mensaje del estado + el mensaje de ánimo guardado con la tarea. */
export function CemiDice({ cemi, animo }: { cemi: EstadoCemi; animo?: string | null }) {
  return (
    <section aria-label="Mensaje de Cemi" className="flex flex-col gap-0.5 rounded-tarjeta border border-borde bg-superficie px-4 py-3">
      <span className="text-xs font-bold tracking-[0.14em] text-azul">CEMI DICE</span>
      <span className="text-[17px] font-semibold leading-snug">{CEMI_ESTADOS[cemi].mensaje}</span>
      {animo && <span className="text-[15px] text-texto-2">{animo}</span>}
    </section>
  );
}

/** RF-V5: recordatorio amable mientras haya sugerencias pendientes (color de marca, no de semáforo). */
export function Recordatorio({ mensaje, pendientes, href }: { mensaje: string; pendientes: number; href: string }) {
  return (
    <section role="status" className="flex flex-col gap-2 rounded-tarjeta border-2 border-amarillo bg-amarillo-100 px-4 py-3">
      <span className="text-xs font-bold tracking-[0.14em] text-tinta">RECORDATORIO</span>
      <span className="text-[16px] font-semibold leading-snug">{mensaje}</span>
      <span className="text-sm text-texto-2">
        {pendientes === 1 ? "Te queda 1 sugerencia por hacer hoy." : `Te quedan ${pendientes} sugerencias por hacer hoy.`}{" "}
        <Link href={href} className="font-semibold">
          Ver tu tarea
        </Link>
      </span>
    </section>
  );
}

/** Racha, nivel y puntos (tres mosaicos como en el diseño). */
export function Mosaicos({ racha, nivel, puntos, saldo }: { racha: number; nivel: PosicionNivel | null; puntos: number; saldo?: number }) {
  // Bordes por tipo (D-28): racha naranja, nivel gris azulado, puntos dorado (2 px, mismos radios).
  const caja = "flex min-w-0 flex-col gap-1 rounded-tarjeta border-2 bg-superficie p-3";
  return (
    <div className="an-ladrillos grid grid-cols-3 gap-2.5">
      <div className={`${caja} border-[#E07B00]`}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#C76A00" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z" />
        </svg>
        <span className="cifra text-[26px] font-bold leading-none">{racha} {racha === 1 ? "día" : "días"}</span>
        <span className="text-[13px] text-texto-2">Racha</span>
      </div>
      <div className={`${caja} border-[#8A9BB3]`}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0B4A94" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3l2.8 6 6.2.8-4.6 4.2 1.4 6.5L12 17.2 6.2 20.5l1.4-6.5L3 9.8 9.2 9z" />
        </svg>
        <span className="cifra text-[26px] font-bold leading-none">{nivel ? `Nivel ${nivel.actual.orden}` : "—"}</span>
        <span className="text-[13px] leading-tight text-texto-2">{nivel?.actual.nombre ?? "Nivel"}</span>
      </div>
      <div className={`${caja} border-amarillo-borde`}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0B4A94" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="4" />
        </svg>
        <span className="cifra text-[26px] font-bold leading-none">{formatoNumero(puntos)}</span>
        <span className="text-[13px] leading-tight text-texto-2">Puntos acumulados</span>
        {typeof saldo === "number" && saldo !== puntos && (
          <span className="text-[13px] font-semibold leading-tight tabular-nums">{formatoNumero(saldo)} para canjear</span>
        )}
      </div>
    </div>
  );
}

/** RF-V1: mi avance, lo que falta por los dos caminos y mi aporte a la meta de Ultracem. */
export function MiAvance({ d }: { d: DatosAsesor }) {
  const a = d.asesor;
  const n = d.nacional;
  const partNac = n ? participacion(n.ventasT, n.mercadoT) : null;
  const opNac = n ? oportunidadT(n.ventasT, n.mercadoT, n.participacionObjetivo) : null;
  const aporte = n && opNac !== null ? aportePorAsesor(opNac, n.asesores) : null;
  const caja = "rounded-control bg-fondo px-3 py-2";
  return (
    <Tarjeta aria-labelledby="titulo-avance">
      <EncabezadoSeccion
        id="titulo-avance"
        titulo={`Mi avance · ${etiquetaPeriodo(d.meses)}`}
        ayuda="Meta definida por tu supervisor: participación objetivo × mercado de tu zona."
      />
      {/* #5 La meta como trompo de mixer (D-39). */}
      <TrompoMeta ventasT={a.ventasT} metaT={a.metaT} cumplimiento={a.cumplimiento} brechaT={a.brechaT} estado={a.estado} periodo={etiquetaPeriodo(d.meses)} />
      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
        <div className={caja}><dt className="text-texto-2">Clientes activos</dt><dd className="cifra text-xl font-bold">{a.activos} / {a.clientes_objetivo}</dd></div>
        <div className={caja}><dt className="text-texto-2">Nuevos</dt><dd className="cifra text-xl font-bold">{a.nuevos} / {a.nuevos_objetivo}</dd></div>
        <div className={caja}><dt className="text-texto-2">Recuperados</dt><dd className="cifra text-xl font-bold">{a.recuperados} / {a.recuperados_objetivo}</dd></div>
        <div className={caja}><dt className="text-texto-2">Pedido promedio</dt><dd className="cifra text-xl font-bold">{formatoToneladas(a.pedidoPromedio, 1)}</dd></div>
        <div className={caja}><dt className="text-texto-2">Pedido necesario</dt><dd className="cifra text-xl font-bold">{formatoToneladas(a.pedidoPromedioNecesario, 1)}</dd></div>
        <div className={caja}><dt className="text-texto-2">Cobertura</dt><dd className="cifra text-xl font-bold">{formatoPorcentaje(a.cobertura, 0)}</dd></div>
      </dl>
      <p className="mt-3 rounded-control bg-azul-100 px-3 py-2.5 text-[15px]">
        {a.brechaT > 0 ? (
          <>
            Te faltan <strong>{formatoToneladas(a.brechaT)}</strong>.{" "}
            {a.clientesFaltantes !== null && a.pedidoPromedioFaltante !== null ? (
              <>
                Puedes llegar sumando <strong>{formatoNumero(a.clientesFaltantes)} clientes</strong> con tu pedido promedio actual, o con{" "}
                <strong>{formatoToneladas(a.pedidoPromedioFaltante, 1)} más por cliente</strong> con tus {a.activos} clientes activos.
              </>
            ) : (
              "Tu primer cliente activo te pone en marcha."
            )}
          </>
        ) : (
          "Ya cumpliste tu meta. Cada tonelada extra suma a la meta de Ultracem."
        )}
      </p>
      {partNac !== null && opNac !== null && aporte !== null && n && (
        <p className="mt-3 text-[15px]">
          Ultracem participa con el {formatoPorcentaje(partNac)} del mercado. Si el equipo llega al {formatoPorcentaje(n.participacionObjetivo, 0)}, se generan unas{" "}
          {formatoNumero(Math.round(opNac / 1000))} mil toneladas adicionales. Tu aporte esperado es de <strong>{formatoNumero(aporte)} toneladas</strong>.
        </p>
      )}
    </Tarjeta>
  );
}

/**
 * #14 Camino que se pavimenta (D-39): los tramos recorridos se rellenan de concreto y el casco salta
 * de nivel en nivel hasta el actual. Decorativo: la lista de abajo dice lo mismo en texto.
 */
function CaminoPavimentado({ nombres, actual }: { nombres: string[]; actual: number }) {
  const X = nombres.map((_, i) => 42 + (i * 236) / Math.max(1, nombres.length - 1));
  const corto = (n: string) => {
    const s = n.replace(/^Asesor\s+/i, "");
    return s.charAt(0).toUpperCase() + s.slice(1);
  };
  return (
    <svg viewBox="0 0 320 100" className="mb-3 block h-auto w-full" aria-hidden="true">
      {X.slice(0, -1).map((x, i) => (
        <g key={i}>
          <line x1={x} y1="56" x2={X[i + 1]} y2="56" stroke="var(--concreto-claro)" strokeWidth="8" strokeLinecap="round" strokeDasharray="2 8" />
          {i < actual && <rect className="an-tramo" style={{ animationDelay: `${i * 0.3}s` }} x={x} y="52" width={X[i + 1] - x} height="8" rx="4" fill="#9AA1A9" />}
        </g>
      ))}
      {X.map((x, i) =>
        i < actual ? (
          <g key={i}>
            <circle cx={x} cy="56" r="14" fill="#0B4A94" />
            <path d={`M${x - 6},56 L${x - 1},61 L${x + 7},51`} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        ) : i === actual ? (
          <g key={i} className="an-nodo-actual an-tb" style={{ animationDelay: `${Math.max(0.2, actual * 0.3)}s` }}>
            <circle cx={x} cy="56" r="16" fill="#FFC20E" stroke="#fff" strokeWidth="3" />
            <text x={x} y="62" textAnchor="middle" fontWeight="800" fontSize="16" fill="#14213D">
              {i + 1}
            </text>
          </g>
        ) : (
          <g key={i}>
            <circle cx={x} cy="56" r="14" fill="var(--superficie)" stroke="#9AA1A9" strokeWidth="2" strokeDasharray="4 3" />
            <text x={x} y="61" textAnchor="middle" fontWeight="700" fontSize="14" fill="var(--texto-2)">
              {i + 1}
            </text>
          </g>
        ),
      )}
      {X.map((x, i) => (
        <text key={`t${i}`} x={x} y="92" textAnchor="middle" fontWeight={i === actual ? 700 : 500} fontSize="11" fill={i === actual ? "var(--tinta)" : "var(--texto-2)"}>
          {corto(nombres[i])}
        </text>
      ))}
      <g className="an-salta" style={{ ["--desde" as string]: `${X[0] - X[actual]}px`, animationDuration: `${Math.min(1.4, 0.4 + actual * 0.25)}s` }}>
        <g transform={`translate(${X[actual] - 15} 18)`}>
          <CascoIcono ancho={30} />
        </g>
      </g>
    </svg>
  );
}

/** Camino de 5 niveles: vertical en el celular, horizontal en escritorio (manual §7.4). */
export function CaminoNiveles({ nivel, niveles, puntos }: { nivel: PosicionNivel | null; niveles: { orden: number; nombre: string; puntos_min: number; premio_simbolico: string }[]; puntos: number }) {
  if (!nivel) return null;
  const orden = [...niveles].sort((a, b) => a.puntos_min - b.puntos_min);
  return (
    <Tarjeta aria-labelledby="titulo-camino">
      <EncabezadoSeccion id="titulo-camino" titulo="Camino de niveles" ayuda="Los niveles se ganan con los puntos acumulados: 1.000, 3.000, 6.000 y 10.000. Canjear premios no te baja de nivel." />
      <CaminoPavimentado nombres={orden.map((n) => n.nombre)} actual={nivel.indice} />
      <ol className="flex flex-col gap-3 md:flex-row md:gap-2">
        {orden.map((n, i) => {
          const superado = i < nivel.indice;
          const actual = i === nivel.indice;
          return (
            <li key={n.orden} aria-current={actual ? "step" : undefined} className="flex items-center gap-3 md:flex-1 md:flex-col md:text-center">
              <span
                className={`flex size-10 shrink-0 items-center justify-center rounded-full border-[3px] text-sm font-bold ${
                  actual ? "border-azul bg-amarillo text-tinta" : superado ? "border-azul bg-azul text-white" : "border-borde bg-superficie text-texto-2"
                }`}
              >
                {superado ? (
                  <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M3 8.5l3 3 7-7" /></svg>
                ) : actual ? (
                  "★"
                ) : (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3.5" y="7" width="9" height="7" rx="1.5" /><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" /></svg>
                )}
              </span>
              <span className="min-w-0">
                <span className={`block text-[15px] ${actual ? "font-bold" : "font-semibold"}`}>{n.nombre}</span>
                <span className="block text-[13px] text-texto-2">
                  {formatoNumero(n.puntos_min)}+ pts · {n.premio_simbolico}
                </span>
                {actual && <span className="mt-0.5 inline-block rounded-full bg-amarillo-100 px-2 text-[12px] font-bold">Estás aquí</span>}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="mt-4">
        <BarraProgreso valor={nivel.avance} color="amarillo" etiqueta="Avance hacia el siguiente nivel" />
        <p className="mt-2 text-[15px]">
          {nivel.siguiente ? (
            <>
              Tienes <strong>{formatoNumero(puntos)} puntos</strong>. Te faltan <strong>{formatoNumero(nivel.faltan)} puntos</strong> para {nivel.siguiente.nombre}.
            </>
          ) : (
            <>Llegaste al nivel más alto con {formatoNumero(puntos)} puntos. ¡Felicitaciones!</>
          )}
        </p>
      </div>
    </Tarjeta>
  );
}
