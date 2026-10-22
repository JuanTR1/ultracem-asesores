"use client";

import { useActionState, useState, useSyncExternalStore } from "react";
import { enviarPrueba, guardarPreferencias, type EstadoPreferencias } from "@/app/acciones/avisos";
import { NOMBRE_TIPO, type TipoNotificacion } from "@/lib/notificaciones/reglas";
import { activarPush, desactivarPush, pushSoportado } from "./push";

const sinSuscripcion = () => () => {};
const permisoActual = () => (pushSoportado() ? Notification.permission : "no");

/** Preferencias de avisos (D-45): pausar todo, silenciar por tipo, este dispositivo y aviso de prueba. */
export function PreferenciasAvisos({ tipos, pausado, silenciados, disponible }: { tipos: TipoNotificacion[]; pausado: boolean; silenciados: string[]; disponible: boolean }) {
  const [estado, accion, guardando] = useActionState<EstadoPreferencias, FormData>(guardarPreferencias, {});
  const permiso = useSyncExternalStore(sinSuscripcion, permisoActual, () => "no");
  const [msgPush, setMsgPush] = useState<string | null>(null);
  const [msgPrueba, setMsgPrueba] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  if (!disponible) return <p className="text-texto-2">Los avisos estarán disponibles cuando se aplique la migración 0005_notificaciones.sql en Supabase.</p>;
  return (
    <div className="flex flex-col gap-5">
      <form action={accion} className="flex flex-col gap-3">
        <label className="flex min-h-11 items-center gap-3 rounded-control bg-fondo px-3 font-semibold">
          <input type="checkbox" name="pausado" defaultChecked={pausado} className="size-5" />
          Pausar todos los avisos
        </label>
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-1 text-[15px] font-semibold">Quiero que Cemi me avise de:</legend>
          {tipos.map((t) => (
            <label key={t} className="flex min-h-11 items-center gap-3 px-1 text-[15px]">
              <input type="checkbox" name={`tipo_${t}`} defaultChecked={!silenciados.includes(t)} className="size-5" />
              {NOMBRE_TIPO[t]}
            </label>
          ))}
        </fieldset>
        <p className="text-[13px] text-texto-2">Como máximo 3 avisos al día, de lunes a sábado entre 7:00 y 19:00. Las novedades de tus canjes y premios llegan en el momento.</p>
        <button type="submit" disabled={guardando} className="min-h-11 self-start rounded-control bg-azul px-5 font-semibold text-white hover:bg-azul-hover disabled:opacity-60">
          {guardando ? "Guardando…" : "Guardar preferencias"}
        </button>
        {estado.mensaje && (
          <p role={estado.ok ? "status" : "alert"} className={`text-[15px] font-semibold ${estado.ok ? "text-ok-texto" : "text-critico-texto"}`}>
            {estado.mensaje}
          </p>
        )}
      </form>

      <section aria-labelledby="titulo-dispositivo" className="flex flex-col gap-2 border-t border-pista pt-4">
        <h2 id="titulo-dispositivo" className="font-titulo text-xl font-bold">
          Este dispositivo
        </h2>
        {permiso === "no" ? (
          <p className="text-[15px] text-texto-2">Aquí no hay avisos del navegador (o faltan las llaves del servidor). Cemi te avisará en la campanita. En iPhone, agrega la app a la pantalla de inicio para recibirlos.</p>
        ) : permiso === "denied" ? (
          <p className="text-[15px] text-texto-2">Bloqueaste los avisos para este sitio. Puedes permitirlos en la configuración del navegador.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={ocupado}
              onClick={async () => {
                setOcupado(true);
                const r = await activarPush().catch(() => ({ ok: false, mensaje: "No pudimos activar los avisos." }));
                setMsgPush(r.mensaje);
                setOcupado(false);
              }}
              className="min-h-11 rounded-control bg-azul px-4 font-semibold text-white hover:bg-azul-hover disabled:opacity-60"
            >
              {permiso === "granted" ? "Volver a conectar este dispositivo" : "Activar avisos en este dispositivo"}
            </button>
            {permiso === "granted" && (
              <button
                type="button"
                disabled={ocupado}
                onClick={async () => {
                  await desactivarPush();
                  setMsgPush("Listo: este dispositivo ya no recibirá avisos push.");
                }}
                className="min-h-11 rounded-control border border-borde-fuerte bg-superficie px-4 font-semibold"
              >
                Quitar este dispositivo
              </button>
            )}
          </div>
        )}
        {msgPush && (
          <p role="status" className="text-[15px]">
            {msgPush}
          </p>
        )}
        <div>
          <button
            type="button"
            onClick={async () => setMsgPrueba((await enviarPrueba()).mensaje)}
            className="min-h-11 rounded-control border border-borde-fuerte bg-superficie px-4 font-semibold"
          >
            Enviarme un aviso de prueba
          </button>
          {msgPrueba && (
            <p role="status" className="mt-2 text-[15px]">
              {msgPrueba}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
