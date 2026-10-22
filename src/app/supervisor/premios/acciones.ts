"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { CLAVES_ILUSTRACION } from "@/components/premios/Ilustraciones";
import { errorPermisoAdmin, estadosDesde, siguienteEstado, validarImagen, validarMotivoRechazo, validarPremio, type AccionCanje, type ErroresPremio } from "@/lib/calculos/catalogo";
import { AVISO_MIGRACION, esSinTabla } from "@/lib/datos/catalogo";
import { notificar, usuarioDeAsesor } from "@/lib/notificaciones/servidor";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { obtenerSesion } from "@/lib/supabase/sesion";

export type EstadoFormPremio = { ok?: boolean; mensaje?: string; errores?: ErroresPremio };
export type EstadoAccion = { ok?: boolean; mensaje?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function admin() {
  const s = await obtenerSesion();
  const perfil = s.estado === "con-sesion" ? s.perfil : null;
  const error = errorPermisoAdmin(perfil?.rol);
  return error ? { error } : { perfil: perfil! };
}

function refrescar() {
  revalidatePath("/supervisor/premios", "layout");
  revalidatePath("/asesor", "layout");
}

/**
 * Crea o edita un premio (D-34). Valida todo en el servidor; la foto (jpg/png/webp ≤ 2 MB, firma
 * real del archivo) se sube al bucket «premios» con la llave de servicio. Solo el supervisor.
 */
export async function guardarPremio(_prev: EstadoFormPremio, formData: FormData): Promise<EstadoFormPremio> {
  const a = await admin();
  if ("error" in a) return { ok: false, mensaje: a.error };
  const id = formData.get("id");
  if (id !== null && (typeof id !== "string" || !UUID.test(id))) return { ok: false, mensaje: "Premio no válido." };
  const fuente = formData.get("fuente") === "foto" ? "foto" : "galeria";
  const campos = Object.fromEntries(
    ["nombre", "descripcion", "tipo", "puntos", "nivel_min", "limite_cantidad", "limite_periodo", "cupo_equipo_mes", "ilustracion", "aliado_por_confirmar"].map((k) => [k, formData.get(k) ?? ""]),
  );
  if (fuente === "foto") campos.ilustracion = "";
  const v = validarPremio(campos, CLAVES_ILUSTRACION);
  const errores: ErroresPremio = "errores" in v ? { ...v.errores } : {};

  const db = crearClienteAdmin();
  if (!db) return { ok: false, mensaje: "El servidor no tiene configurada la llave para guardar." };

  // Imagen: foto nueva, la foto que ya tenía (al editar) o una ilustración de la galería.
  let imagenPath: string | null | undefined = undefined; // undefined = no cambiar
  let actualPath: string | null = null;
  if (id) {
    const { data, error } = await db.from("premios_catalogo").select("imagen_path").eq("id", id).neq("estado", "eliminado").maybeSingle();
    if (esSinTabla(error)) return { ok: false, mensaje: AVISO_MIGRACION };
    if (error || !data) return { ok: false, mensaje: "Ese premio ya no existe." };
    actualPath = data.imagen_path;
  }
  const archivo = formData.get("imagen");
  const hayArchivo = archivo instanceof File && archivo.size > 0;
  let subir: { bytes: Uint8Array; ext: string; tipo: string } | null = null;
  if (fuente === "foto") {
    if (hayArchivo) {
      const bytes = new Uint8Array(await archivo.arrayBuffer());
      const img = validarImagen(archivo.type, archivo.size, bytes.subarray(0, 12));
      if ("error" in img) errores.imagen = img.error;
      else subir = { bytes, ext: img.ext, tipo: archivo.type };
    } else if (!actualPath) errores.imagen = "Sube una foto (JPG, PNG o WEBP, máximo 2 MB) o elige una ilustración.";
  } else {
    if (!campos.ilustracion) errores.ilustracion = "Elige una ilustración de la galería.";
    imagenPath = null;
  }
  if (Object.keys(errores).length || "errores" in v) return { ok: false, mensaje: "Revisa los campos marcados.", errores };

  if (subir) {
    const path = `catalogo/${crypto.randomUUID()}.${subir.ext}`;
    const up = await db.storage.from("premios").upload(path, subir.bytes, { contentType: subir.tipo, upsert: false });
    if (up.error) {
      console.error("guardarPremio upload", up.error.message);
      return { ok: false, mensaje: "No pudimos subir la foto. ¿Ya se creó el bucket «premios» (migración 0004)?", errores: { imagen: "No se pudo subir la foto." } };
    }
    imagenPath = path;
  }

  const fila = {
    ...v.datos,
    ilustracion: fuente === "foto" ? null : v.datos.ilustracion,
    ...(imagenPath !== undefined ? { imagen_path: imagenPath } : {}),
    actualizado_en: new Date().toISOString(),
  };
  const r = id ? await db.from("premios_catalogo").update(fila).eq("id", id).select("id") : await db.from("premios_catalogo").insert({ ...fila, es_muestra: false }).select("id");
  if (r.error) {
    if (esSinTabla(r.error)) return { ok: false, mensaje: AVISO_MIGRACION };
    console.error("guardarPremio", r.error.message);
    return { ok: false, mensaje: "No pudimos guardar el premio. Intenta de nuevo." };
  }
  // La foto anterior queda huérfana si se reemplazó: se borra (mejor esfuerzo).
  if (actualPath && imagenPath !== undefined && imagenPath !== actualPath) await db.storage.from("premios").remove([actualPath]);
  refrescar();
  redirect(`/supervisor/premios?guardado=${encodeURIComponent(v.datos.nombre)}`);
}

/** Pausar, activar o eliminar (archivar) un premio. Eliminar no borra el historial de canjes. */
export async function cambiarEstadoPremio(_prev: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  const a = await admin();
  if ("error" in a) return { ok: false, mensaje: a.error };
  const id = formData.get("id");
  const accion = formData.get("accion");
  if (typeof id !== "string" || !UUID.test(id)) return { ok: false, mensaje: "Premio no válido." };
  const nuevo = accion === "pausar" ? "pausado" : accion === "activar" ? "activo" : accion === "eliminar" ? "eliminado" : null;
  if (!nuevo) return { ok: false, mensaje: "Acción no válida." };
  const db = crearClienteAdmin();
  if (!db) return { ok: false, mensaje: "El servidor no tiene configurada la llave para guardar." };
  const { data, error } = await db.from("premios_catalogo").update({ estado: nuevo, actualizado_en: new Date().toISOString() }).eq("id", id).neq("estado", "eliminado").select("nombre");
  if (error) {
    if (esSinTabla(error)) return { ok: false, mensaje: AVISO_MIGRACION };
    console.error("cambiarEstadoPremio", error.message);
    return { ok: false, mensaje: "No pudimos guardar. Intenta de nuevo." };
  }
  if (!data?.length) return { ok: false, mensaje: "Ese premio ya no existe." };
  refrescar();
  const verbo = { pausado: "pausado", activo: "activado", eliminado: "eliminado del catálogo" }[nuevo];
  return { ok: true, mensaje: `«${data[0].nombre}» ${verbo}.` };
}

/** Aprobar, rechazar (con motivo; devuelve el saldo) o marcar entregado un canje. */
export async function gestionarCanje(_prev: EstadoAccion, formData: FormData): Promise<EstadoAccion> {
  const a = await admin();
  if ("error" in a) return { ok: false, mensaje: a.error };
  const id = formData.get("id");
  const accion = formData.get("accion") as AccionCanje;
  if (typeof id !== "string" || !UUID.test(id)) return { ok: false, mensaje: "Canje no válido." };
  if (!["aprobar", "rechazar", "entregar"].includes(accion)) return { ok: false, mensaje: "Acción no válida." };
  const hacia = siguienteEstado(estadosDesde(accion)[0], accion)!;
  const ahora = new Date().toISOString();
  const cambios: Record<string, unknown> = { estado: hacia };
  if (accion === "rechazar") {
    const m = validarMotivoRechazo(formData.get("motivo"));
    if ("error" in m) return { ok: false, mensaje: m.error };
    cambios.motivo = m.motivo;
  }
  if (accion === "entregar") cambios.entregado_en = ahora;
  else {
    cambios.revisado_en = ahora;
    cambios.revisado_por = a.perfil.id;
  }
  const db = crearClienteAdmin();
  if (!db) return { ok: false, mensaje: "El servidor no tiene configurada la llave para guardar." };
  // Solo cambia si sigue en un estado de origen válido (dos supervisores a la vez no lo pisan).
  const { data, error } = await db.from("canjes").update(cambios).eq("id", id).in("estado", estadosDesde(accion)).select("premio_nombre, asesor_id");
  if (error) {
    if (esSinTabla(error)) return { ok: false, mensaje: AVISO_MIGRACION };
    console.error("gestionarCanje", error.message);
    return { ok: false, mensaje: "No pudimos guardar. Intenta de nuevo." };
  }
  if (!data?.length) return { ok: false, mensaje: "Este canje ya cambió de estado. Recarga la página." };
  // 6 · Aviso inmediato al asesor (D-45). Si falla, el cambio de estado ya quedó guardado.
  const destino = await usuarioDeAsesor(db, data[0].asesor_id as string);
  if (destino)
    await notificar(db, {
      usuarioId: destino.id,
      tipo: "canje_estado",
      clave: `canje:${id}:${hacia}`,
      datos: { premio: data[0].premio_nombre as string, estado: hacia as "aprobado" | "rechazado" | "entregado" },
      url: destino.codigo ? `/asesor/${destino.codigo}/canjear` : "/",
    });
  refrescar();
  const texto = { aprobar: "aprobado", rechazar: "rechazado: los puntos volvieron al saldo del asesor", entregar: "marcado como entregado" }[accion];
  return { ok: true, mensaje: `Canje de «${data[0].premio_nombre}» ${texto}.` };
}
