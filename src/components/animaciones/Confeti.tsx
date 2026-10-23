/**
 * Lluvia de confeti desde arriba (D-53) al completar una misión. 42 papelitos con posición,
 * retraso, color y tamaño fijos (sin azar: siempre igual y sin saltos de hidratación). Dura
 * ~2,6 s y no bloquea nada (pointer-events: none). Con movimiento reducido no se muestra.
 */
const COLORES = ["#FFC20E", "#0B4A94", "#C2603A", "#ffffff", "#8DB8F0"];

export function Confeti() {
  return (
    <div className="confeti" aria-hidden="true">
      {Array.from({ length: 42 }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${(i * 37 + 11) % 100}%`,
            animationDelay: `${(i % 7) * 0.13 + (i % 3) * 0.05}s`,
            animationDuration: `${2.2 + (i % 5) * 0.18}s`,
            background: COLORES[i % COLORES.length],
            width: `${8 + (i % 3) * 3}px`,
            height: `${12 + (i % 4) * 3}px`,
            transform: `rotate(${(i * 53) % 360}deg)`,
          }}
        />
      ))}
    </div>
  );
}
