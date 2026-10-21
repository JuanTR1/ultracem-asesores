/** Validación del formulario de inicio de sesión. Se usa igual en el cliente y en el servidor. */
export type ErroresLogin = { email?: string; password?: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validarLogin(email: unknown, password: unknown): { ok: boolean; errores: ErroresLogin; email: string; password: string } {
  const e = typeof email === "string" ? email.trim().toLowerCase() : "";
  const p = typeof password === "string" ? password : "";
  const errores: ErroresLogin = {};
  if (!e) errores.email = "Escribe tu correo.";
  else if (e.length > 254 || !EMAIL_RE.test(e)) errores.email = "Revisa el correo: debe verse como nombre@empresa.com.";
  if (!p) errores.password = "Escribe tu contraseña.";
  else if (p.length < 6 || p.length > 128) errores.password = "La contraseña tiene entre 6 y 128 caracteres.";
  return { ok: Object.keys(errores).length === 0, errores, email: e, password: p };
}
