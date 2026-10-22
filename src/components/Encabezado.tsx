import Image from "next/image";
import Link from "next/link";
import { Odometro } from "@/components/animaciones/Odometro";
import { Campanita } from "@/components/avisos/Campanita";
import { EncabezadoOcultable } from "@/components/EncabezadoOcultable";
import { MenuPerfil } from "@/components/MenuPerfil";
import { formatoNumero } from "@/lib/formato";

/**
 * Contador de puntos del asesor (D-26): estrella + puntos en ámbar (texto #A65200 sobre #FFF0D6,
 * contraste 4,9:1, AA). Muestra el SALDO PARA CANJEAR (D-33): es lo que el asesor puede gastar;
 * los acumulados (que definen el nivel) van en el título y en Logros. Cuando el supervisor abre la
 * vista de un asesor, muestra los de ese asesor.
 */
export function ContadorPuntos({ puntos, acumulados, clave = "" }: { puntos: number; acumulados?: number | null; clave?: string }) {
  const titulo = `Saldo para canjear: ${formatoNumero(puntos)} puntos${typeof acumulados === "number" ? ` · acumulados: ${formatoNumero(acumulados)}` : ""}`;
  return (
    <span
      className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border border-[#F5C77E] bg-[#FFF0D6] px-2.5 text-[15px] font-bold text-[#A65200] tabular-nums"
      title={titulo}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="#FFC20E" stroke="#A65200" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3l2.8 6 6.2.8-4.6 4.2 1.4 6.5L12 17.2 6.2 20.5l1.4-6.5L3 9.8 9.2 9z" />
      </svg>
      <Odometro valor={puntos} clave={clave} />
      <span className="sr-only"> puntos para canjear{typeof acumulados === "number" ? `, ${formatoNumero(acumulados)} acumulados` : ""}</span>
      <span aria-hidden="true" className="hidden text-[13px] font-semibold sm:inline">
        pts
      </span>
    </span>
  );
}

/** Encabezado blanco con logo + «ASESORES» (diseño Ultracem Asesores), contador de puntos y menú de perfil. */
export function Encabezado({
  subtitulo,
  usuario,
  rol,
  puntos,
  acumulados,
  claveContador,
  enlaceAvisos,
}: {
  subtitulo?: string;
  usuario?: string | null;
  /** Rol que se muestra en el menú de perfil («Asesor comercial», «Supervisor»). */
  rol?: string;
  /** Si viene, se muestra el contador de puntos (vista del asesor). */
  puntos?: number | null;
  /** Puntos acumulados (para el título del contador). */
  acumulados?: number | null;
  /** Asesor del contador (para animar el odómetro solo cuando su saldo cambió, #13). */
  claveContador?: string;
  /** Si viene, se muestra la campanita de avisos de Cemi y el enlace a sus preferencias (D-45). */
  enlaceAvisos?: string;
}) {
  return (
    <EncabezadoOcultable className="border-b border-borde bg-superficie">
      <div className="mx-auto flex w-full max-w-5xl items-center gap-2 px-4 py-2 sm:gap-3">
        <Link href="/" className="flex min-w-0 shrink items-center gap-2 no-underline sm:gap-3" aria-label="Ultracem Asesores, inicio">
          <Image src="/logo-ultracem.png" alt="Ultracem" width={104} height={37} priority className="h-auto w-[84px] shrink-0 sm:w-[104px]" />
          <span aria-hidden="true" className="hidden h-7 w-px shrink-0 bg-borde min-[400px]:block" />
          <span className="hidden min-w-0 flex-col leading-tight min-[400px]:flex">
            <span className="text-[13px] font-bold tracking-[0.14em] text-azul">ASESORES</span>
            {subtitulo && <span className="truncate text-xs text-texto-2">{subtitulo}</span>}
          </span>
        </Link>
        {(usuario || typeof puntos === "number") && (
          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-3">
            {typeof puntos === "number" && <ContadorPuntos puntos={puntos} acumulados={acumulados} clave={claveContador} />}
            {usuario && enlaceAvisos && <Campanita enlacePreferencias={enlaceAvisos} />}
            {usuario && <MenuPerfil nombre={usuario} rol={rol ?? ""} enlaceNotificaciones={enlaceAvisos} />}
          </div>
        )}
      </div>
    </EncabezadoOcultable>
  );
}
