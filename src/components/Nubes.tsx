/**
 * Fondo de nubes en movimiento (D-53): tres capas que cruzan la pantalla muy despacio, detrás de
 * todo el contenido. De día son blancas; en modo oscuro se vuelven grises como de noche
 * (variables --nube y --nube-sombra). Con movimiento reducido quedan quietas.
 */
const NUBE = "M20 52c-9 0-16-6-16-14 0-7 6-13 14-14 2-11 12-19 24-19 10 0 19 6 22 15 2-1 4-1 6-1 11 0 20 8 20 18 0 9-8 15-18 15z";

const CAPAS = [
  // [ancho px, top %, duración s, retraso s, opacidad]
  [180, 6, 150, -20, 0.9],
  [120, 18, 120, -70, 0.7],
  [240, 30, 190, -110, 0.85],
  [100, 48, 110, -40, 0.6],
  [200, 64, 170, -140, 0.75],
  [140, 80, 130, -90, 0.65],
] as const;

export function Nubes() {
  return (
    <div className="nubes" aria-hidden="true">
      {CAPAS.map(([ancho, top, dur, retraso, op], i) => (
        <svg
          key={i}
          className="nube"
          viewBox="0 0 92 56"
          width={ancho}
          height={Math.round((ancho * 56) / 92)}
          style={{ top: `${top}%`, animationDuration: `${dur}s`, animationDelay: `${retraso}s`, opacity: op }}
        >
          <path d={NUBE} transform="translate(0 3)" fill="var(--nube-sombra)" />
          <path d={NUBE} fill="var(--nube)" />
        </svg>
      ))}
    </div>
  );
}
