/* Service worker de Ultracem | Asesores (D-45): solo avisos de Cemi (Web Push). No guarda caché. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let d = {};
  try {
    d = e.data ? e.data.json() : {};
  } catch {
    d = { titulo: "Cemi", cuerpo: e.data ? e.data.text() : "" };
  }
  const titulo = typeof d.titulo === "string" ? d.titulo : "Cemi";
  e.waitUntil(
    self.registration.showNotification(titulo, {
      body: typeof d.cuerpo === "string" ? d.cuerpo : "",
      icon: "/iconos/icono-192.png",
      badge: "/iconos/badge-96.png",
      lang: "es-CO",
      data: { url: typeof d.url === "string" && d.url.startsWith("/") ? d.url : "/" },
    }),
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "/", self.location.origin).href;
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((ventanas) => {
      for (const v of ventanas) if (v.url.startsWith(self.location.origin) && "focus" in v) return v.navigate(url).then((w) => (w || v).focus());
      return self.clients.openWindow(url);
    }),
  );
});
