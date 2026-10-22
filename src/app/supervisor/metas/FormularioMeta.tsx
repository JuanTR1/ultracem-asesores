"use client";

import { CargaCemi } from "@/components/CargaCemi";
import { useActionState, useState } from "react";
import { metaAsesorT } from "@/lib/calculos/asesor";
import { formatoNumero, formatoPorcentaje } from "@/lib/formato";
import { validarMeta, type ErroresMeta } from "@/lib/validacion/metas";
import { guardarMeta, type EstadoGuardarMeta } from "./acciones";

type Props = {
  codigo: string;
  nombre: string;
  mercadoT: number;
  ventasT: number;
  participacionObjetivo: number; // fracción
  clientesObjetivo: number;
};

const aTexto = (fraccion: number) => formatoNumero(fraccion * 100, 2).replace(/,00$/, "");

/** Formulario de A5 con validación en el navegador, vista previa de la nueva meta y estado «Guardando…». */
export function FormularioMeta(p: Props) {
  const [estado, accion, guardando] = useActionState<EstadoGuardarMeta, FormData>(guardarMeta, {});
  const [part, setPart] = useState(aTexto(p.participacionObjetivo));
  const [cli, setCli] = useState(String(p.clientesObjetivo));
  const [erroresCliente, setErroresCliente] = useState<ErroresMeta | null>(null);
  const errores = erroresCliente ?? estado.errores ?? {};

  const previa = validarMeta(part, cli);
  const metaNueva = previa.ok ? metaAsesorT(previa.valor.participacionObjetivo, p.mercadoT) : null;
  // Se puede enviar en cuanto el texto cambie; si es inválido, la validación muestra el mensaje junto al campo.
  const cambio = part.trim() !== aTexto(p.participacionObjetivo) || cli.trim() !== String(p.clientesObjetivo);

  function alEnviar(e: React.FormEvent<HTMLFormElement>) {
    const v = validarMeta(part, cli);
    if (!v.ok) {
      e.preventDefault();
      setErroresCliente(v.errores);
      return;
    }
    setErroresCliente(null);
  }

  const campo =
    "min-h-12 w-full rounded-control border border-borde-fuerte bg-superficie px-3 text-base text-tinta disabled:bg-pista aria-[invalid=true]:border-critico-texto";
  return (
    <form action={accion} onSubmit={alEnviar} noValidate className="mt-3 flex flex-col gap-3" aria-busy={guardando}>
      <input type="hidden" name="codigo" value={p.codigo} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Participación objetivo
          <span className="flex items-center gap-2">
            <input
              name="participacion"
              inputMode="decimal"
              autoComplete="off"
              value={part}
              onChange={(e) => {
                setPart(e.target.value);
                setErroresCliente(null);
              }}
              aria-invalid={Boolean(errores.participacion)}
              aria-describedby={`${p.codigo}-ayuda-part${errores.participacion ? ` ${p.codigo}-error-part` : ""}`}
              className={campo}
              disabled={guardando}
            />
            <span className="text-texto-2">%</span>
          </span>
          <span id={`${p.codigo}-ayuda-part`} className="text-[13px] font-normal text-texto-2">
            Entre 0,1 % y 100 %, hasta 2 decimales.
          </span>
          {errores.participacion && (
            <span id={`${p.codigo}-error-part`} className="text-sm font-medium text-critico-texto">
              {errores.participacion}
            </span>
          )}
        </label>
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Clientes objetivo
          <input
            name="clientes"
            inputMode="numeric"
            autoComplete="off"
            value={cli}
            onChange={(e) => {
              setCli(e.target.value);
              setErroresCliente(null);
            }}
            aria-invalid={Boolean(errores.clientes)}
            aria-describedby={`${p.codigo}-ayuda-cli${errores.clientes ? ` ${p.codigo}-error-cli` : ""}`}
            className={campo}
            disabled={guardando}
          />
          <span id={`${p.codigo}-ayuda-cli`} className="text-[13px] font-normal text-texto-2">
            Número entero entre 1 y 500.
          </span>
          {errores.clientes && (
            <span id={`${p.codigo}-error-cli`} className="text-sm font-medium text-critico-texto">
              {errores.clientes}
            </span>
          )}
        </label>
      </div>
      <p className="text-sm text-texto-2" aria-live="polite">
        {metaNueva !== null
          ? `Con estos valores: meta ${formatoNumero(metaNueva)} t · cumplimiento ${formatoPorcentaje(metaNueva > 0 ? p.ventasT / metaNueva : null, 0)} · pedido promedio necesario ${formatoNumero(metaNueva / (previa.ok ? previa.valor.clientesObjetivo : 1), 1)} t por cliente.`
          : "Revisa los valores: con datos válidos verás aquí la nueva meta."}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={guardando || !cambio}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-control bg-azul px-5 font-bold text-white hover:bg-azul-hover disabled:cursor-not-allowed disabled:bg-pista disabled:text-texto-2"
        >
          {guardando ? <CargaCemi variante={3} tamano="boton" mensajes={["Guardando la meta…", "Recalculando…"]} /> : "Guardar y recalcular"}
        </button>
        {!cambio && !guardando && <span className="text-sm text-texto-2">Cambia un valor para guardar.</span>}
      </div>
      {estado.mensaje && !erroresCliente && !guardando && (
        <p
          role={estado.ok ? "status" : "alert"}
          className={`rounded-control px-3 py-2 text-[15px] font-medium ${estado.ok ? "bg-ok-fondo text-ok-texto" : "bg-critico-fondo text-critico-texto"}`}
        >
          {estado.mensaje}
        </p>
      )}
      {/* #17 Barrido de llana sobre la tarjeta del asesor cuya meta cambió (D-39). */}
      {estado.ok && !guardando && <span aria-hidden="true" className="an-llana-barrido" />}
    </form>
  );
}
