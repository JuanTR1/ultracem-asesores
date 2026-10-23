import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** Rutas que exigen sesión. El rol (admin / asesor) se valida en cada página y con RLS. */
const PROTEGIDAS = ["/supervisor", "/asesor"];

/**
 * Proxy (antes «middleware» en Next.js ≤ 15):
 * 1. Refresca la sesión de Supabase en cada petición para que las cookies no caduquen.
 * 2. Comprobación optimista: sin sesión, las rutas protegidas van a /login; con sesión, /login va al inicio.
 * 3. Sin sesión, «/» muestra la página de presentación (public/presentacion/index.html) sin cambiar la URL.
 * La autorización real (rol, datos propios) está en el servidor (src/lib/supabase/sesion.ts) y en RLS.
 * Si Supabase no está configurado, no hace nada (la página muestra «Falta configurar Supabase»).
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return response;

  const ruta = request.nextUrl.pathname;
  const protegida = PROTEGIDAS.some((p) => ruta === p || ruta.startsWith(`${p}/`));

  let conSesion = false;
  try {
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    });
    const { data } = await supabase.auth.getUser();
    conSesion = Boolean(data.user);
  } catch {
    // Si Supabase no responde, se deja pasar: la página mostrará su propio estado de error.
    return response;
  }

  const redirigir = (destino: string) => {
    const r = NextResponse.redirect(new URL(destino, request.url));
    // Conserva las cookies de sesión que se hayan refrescado.
    response.cookies.getAll().forEach((c) => r.cookies.set(c));
    return r;
  };
  if (protegida && !conSesion) return redirigir("/login");
  if (ruta === "/login" && conSesion) return redirigir("/");
  if (ruta === "/" && !conSesion) {
    const r = NextResponse.rewrite(new URL("/presentacion/index.html", request.url));
    response.cookies.getAll().forEach((c) => r.cookies.set(c));
    return r;
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|api/health|api/cron|sw\\.js|manifest\\.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp4)$).*)"],
};
