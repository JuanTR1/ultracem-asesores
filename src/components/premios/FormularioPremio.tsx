"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { guardarPremio, type EstadoFormPremio } from "@/app/supervisor/premios/acciones";
import { CargaCemi } from "@/components/CargaCemi";
import { IMAGEN_MAX_BYTES, NOMBRE_TIPO, PERIODOS, TIPOS_PREMIO, type PremioCatalogo } from "@/lib/calculos/catalogo";
import { ILUSTRACIONES, IlustracionPremio } from "./Ilustraciones";

const NOMBRE_PERIODO = { mes: "al mes", trimestre: "por trimestre", semestre: "por semestre", anio: "al año", total: "en total" } as const;
const campo = "mt-1 block min-h-11 w-full rounded-control border border-borde-fuerte bg-superficie px-3 text-[16px]";
const etiqueta = "block text-[14px] font-semibold";

function Error({ texto, id }: { texto?: string; id: string }) {
  return texto ? (
    <p id={id} className="mt-1 text-[13px] font-semibold text-critico-texto">
      {texto}
    </p>
  ) : null;
}

/** Crear o editar un premio (D-34): datos, límites, cupo y la imagen (galería interna o foto subida). */
export function FormularioPremio({ premio, niveles, imagenActual }: { premio?: PremioCatalogo; niveles: { orden: number; nombre: string }[]; imagenActual?: string | null }) {
  const [estado, accion, pendiente] = useActionState<EstadoFormPremio, FormData>(guardarPremio, {});
  const [fuente, setFuente] = useState<"galeria" | "foto">(premio?.imagen_path ? "foto" : "galeria");
  const [ilustracion, setIlustracion] = useState(premio?.ilustracion ?? "regalo");
  const [errorArchivo, setErrorArchivo] = useState<string | null>(null);
  const [vistaPrevia, setVistaPrevia] = useState<string | null>(imagenActual ?? null);
  const e = estado.errores ?? {};
  const desc = (k: string) => (e[k as keyof typeof e] ? `error-${k}` : undefined);

  return (
    <form
      // Envío manual: con «action» React vacía el formulario al terminar y se perderían los datos si hay errores.
      onSubmit={(ev) => {
        ev.preventDefault();
        const datos = new FormData(ev.currentTarget);
        startTransition(() => accion(datos));
      }}
      className="flex flex-col gap-4"
    >
      {premio && <input type="hidden" name="id" value={premio.id} />}
      {estado.mensaje && !estado.ok && (
        <p role="alert" className="rounded-control bg-critico-fondo px-3 py-2 font-semibold text-critico-texto">
          {estado.mensaje}
        </p>
      )}
      <label className={etiqueta}>
        Nombre
        <input name="nombre" required minLength={2} maxLength={120} defaultValue={premio?.nombre} className={campo} aria-invalid={!!e.nombre} aria-describedby={desc("nombre")} />
        <Error texto={e.nombre} id="error-nombre" />
      </label>
      <label className={etiqueta}>
        Descripción <span className="font-normal text-texto-2">(opcional)</span>
        <textarea name="descripcion" maxLength={400} rows={2} defaultValue={premio?.descripcion} className={`${campo} py-2`} aria-invalid={!!e.descripcion} aria-describedby={desc("descripcion")} />
        <Error texto={e.descripcion} id="error-descripcion" />
      </label>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className={etiqueta}>
          Tipo
          <select name="tipo" required defaultValue={premio?.tipo ?? "merch"} className={campo} aria-invalid={!!e.tipo}>
            {TIPOS_PREMIO.map((t) => (
              <option key={t} value={t}>
                {NOMBRE_TIPO[t]}
              </option>
            ))}
          </select>
          <Error texto={e.tipo} id="error-tipo" />
        </label>
        <label className={etiqueta}>
          Puntos
          <input name="puntos" type="number" inputMode="numeric" required min={1} max={100000} step={1} defaultValue={premio?.puntos} className={campo} aria-invalid={!!e.puntos} aria-describedby={desc("puntos")} />
          <Error texto={e.puntos} id="error-puntos" />
        </label>
        <label className={etiqueta}>
          Nivel mínimo
          <select name="nivel_min" required defaultValue={premio?.nivel_min ?? 1} className={campo} aria-invalid={!!e.nivel_min}>
            {niveles.map((n) => (
              <option key={n.orden} value={n.orden}>
                {n.orden} · {n.nombre}
              </option>
            ))}
          </select>
          <Error texto={e.nivel_min} id="error-nivel_min" />
        </label>
      </div>
      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="mb-1 text-[14px] font-semibold">Límite por asesor</legend>
        <label className={etiqueta}>
          Cantidad
          <input name="limite_cantidad" type="number" inputMode="numeric" required min={1} max={99} step={1} defaultValue={premio?.limite_cantidad ?? 1} className={campo} aria-invalid={!!e.limite_cantidad} aria-describedby={desc("limite_cantidad")} />
          <Error texto={e.limite_cantidad} id="error-limite_cantidad" />
        </label>
        <label className={etiqueta}>
          Periodo
          <select name="limite_periodo" required defaultValue={premio?.limite_periodo ?? "mes"} className={campo} aria-invalid={!!e.limite_periodo}>
            {PERIODOS.map((p) => (
              <option key={p} value={p}>
                {NOMBRE_PERIODO[p]}
              </option>
            ))}
          </select>
          <Error texto={e.limite_periodo} id="error-limite_periodo" />
        </label>
        <label className={etiqueta}>
          Cupo del equipo por mes <span className="font-normal text-texto-2">(vacío = sin cupo)</span>
          <input name="cupo_equipo_mes" type="number" inputMode="numeric" min={1} max={10000} step={1} defaultValue={premio?.cupo_equipo_mes ?? ""} className={campo} aria-invalid={!!e.cupo_equipo_mes} aria-describedby={desc("cupo_equipo_mes")} />
          <Error texto={e.cupo_equipo_mes} id="error-cupo_equipo_mes" />
        </label>
      </fieldset>
      <label className="flex min-h-11 items-center gap-2 text-[15px]">
        <input type="checkbox" name="aliado_por_confirmar" defaultChecked={premio?.aliado_por_confirmar} className="size-5" />
        Aliado por confirmar con Ultracem (se marca en la tarjeta)
      </label>

      <fieldset>
        <legend className="mb-2 text-[14px] font-semibold">Imagen</legend>
        <div className="mb-3 flex gap-2" role="radiogroup" aria-label="Origen de la imagen">
          {(["galeria", "foto"] as const).map((f) => (
            <label key={f} className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 font-semibold ${fuente === f ? "border-azul bg-azul-100 text-azul" : "border-borde-fuerte"}`}>
              <input type="radio" name="fuente" value={f} checked={fuente === f} onChange={() => setFuente(f)} className="sr-only" />
              {f === "galeria" ? "Ilustración de la galería" : "Subir foto"}
            </label>
          ))}
        </div>
        {fuente === "galeria" ? (
          <>
            <input type="hidden" name="ilustracion" value={ilustracion} />
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6" aria-label="Galería de ilustraciones">
              {Object.entries(ILUSTRACIONES).map(([clave, il]) => (
                <li key={clave}>
                  <button
                    type="button"
                    onClick={() => setIlustracion(clave)}
                    aria-pressed={ilustracion === clave}
                    aria-label={il.nombre}
                    title={il.nombre}
                    className={`block w-full overflow-hidden rounded-control border-[3px] ${ilustracion === clave ? "border-azul" : "border-transparent hover:border-borde-fuerte"}`}
                  >
                    <IlustracionPremio clave={clave} className="aspect-[4/3] w-full" />
                  </button>
                </li>
              ))}
            </ul>
            <Error texto={e.ilustracion} id="error-ilustracion" />
          </>
        ) : (
          <div className="flex flex-col gap-2">
            {vistaPrevia && (
              // eslint-disable-next-line @next/next/no-img-element -- vista previa local o foto del bucket público
              <img src={vistaPrevia} alt="Vista previa de la foto" className="aspect-[4/3] w-48 rounded-control border border-borde object-cover" />
            )}
            <input
              type="file"
              name="imagen"
              accept="image/jpeg,image/png,image/webp"
              className="text-[15px]"
              aria-describedby="ayuda-imagen"
              onChange={(ev) => {
                const f = ev.target.files?.[0];
                setErrorArchivo(null);
                if (!f) return;
                const error = !["image/jpeg", "image/png", "image/webp"].includes(f.type)
                  ? "La imagen debe ser JPG, PNG o WEBP."
                  : f.size > IMAGEN_MAX_BYTES
                    ? "La imagen pesa más de 2 MB."
                    : null;
                if (error) {
                  setErrorArchivo(error);
                  ev.target.value = "";
                } else setVistaPrevia(URL.createObjectURL(f));
              }}
            />
            <p id="ayuda-imagen" className="text-[13px] text-texto-2">
              JPG, PNG o WEBP, máximo 2 MB. Sin logos de otras marcas.{premio?.imagen_path ? " Si no eliges otra, se mantiene la foto actual." : ""}
            </p>
            <Error texto={errorArchivo ?? e.imagen} id="error-imagen" />
          </div>
        )}
      </fieldset>

      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pendiente} className="min-h-12 rounded-control bg-azul px-5 font-semibold text-white hover:bg-azul-hover disabled:cursor-wait">
          {pendiente ? <CargaCemi variante={3} tamano="boton" sobre="azul" mensajes={["Guardando el premio…", "Subiendo la imagen…"]} /> : premio ? "Guardar cambios" : "Crear premio"}
        </button>
        <Link href="/supervisor/premios" className="inline-flex min-h-11 items-center rounded-control border border-borde-fuerte px-5 font-semibold text-tinta no-underline hover:text-tinta">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
