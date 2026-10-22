"use client";

import { borrarSuscripcion, guardarSuscripcion } from "@/app/acciones/avisos";

/** Web Push en el navegador (D-45). El permiso solo se pide tras un «sí» explícito, nunca al cargar. */
export const LLAVE_PUBLICA = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

export function pushSoportado(): boolean {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window && LLAVE_PUBLICA.length > 0;
}

function aBytes(base64: string): Uint8Array<ArrayBuffer> {
  const relleno = "=".repeat((4 - (base64.length % 4)) % 4);
  const b = atob((base64 + relleno).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(new ArrayBuffer(b.length));
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
  return out;
}

/** Pide permiso, registra el service worker y guarda la suscripción en el servidor. */
export async function activarPush(): Promise<{ ok: boolean; mensaje: string }> {
  if (!pushSoportado()) return { ok: false, mensaje: "Este navegador no admite avisos. En iPhone, primero agrega la app a la pantalla de inicio." };
  const permiso = await Notification.requestPermission();
  if (permiso !== "granted") return { ok: false, mensaje: "Sin permiso, Cemi te avisará solo en la campanita. Puedes activarlo después." };
  const reg = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: aBytes(LLAVE_PUBLICA) }));
  const r = await guardarSuscripcion(JSON.parse(JSON.stringify(sub)), navigator.userAgent);
  return r.ok ? { ok: true, mensaje: "¡Listo! Cemi te avisará en este dispositivo." } : { ok: false, mensaje: r.mensaje ?? "No pudimos activar los avisos." };
}

export async function desactivarPush(): Promise<void> {
  if (!("serviceWorker" in navigator)) return;
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (sub) {
    await borrarSuscripcion(sub.endpoint);
    await sub.unsubscribe();
  }
}
