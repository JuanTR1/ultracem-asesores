import { LOGO_ISOTIPO, LOGO_PALABRA } from "@/components/Cemi";

/**
 * Logo de Ultracem adaptable al tema (D-46): los mismos trazos vectorizados que usa Cemi
 * (LOGO_ISOTIPO + LOGO_PALABRA, sin redibujar) con fill="currentColor". Toma el color del texto:
 * tinta en modo claro y casi blanco en modo oscuro (incluido «Automático»).
 */
export function LogoUltracem({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="30 32 354 83" role="img" aria-label="Ultracem" className={`text-tinta ${className}`}>
      <path d={LOGO_ISOTIPO + LOGO_PALABRA} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}
