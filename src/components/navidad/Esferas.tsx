import type { CSSProperties } from "react";

interface Esfera {
  /** Posición horizontal, en % del ancho. */
  x: number;
  /** Largo del hilo, en dvh. */
  largo: number;
  /** Diámetro, en vmin. */
  tam: number;
  color: "rojo" | "oro";
  /** Segundos de cada vaivén: distintos, para que no se mezan al unísono. */
  vaiven: number;
}

/**
 * Esferas colgantes en las esquinas superiores, meciéndose.
 *
 * Solo en las esquinas y con el hilo corto: así nunca tapan el logo, el
 * titular ni el marco de la cámara, que viven en el centro.
 */
const ESFERAS: Esfera[] = [
  { x: 4.5, largo: 12, tam: 9, color: "rojo", vaiven: 3.6 },
  { x: 12.5, largo: 5, tam: 5.4, color: "oro", vaiven: 2.8 },
  { x: 87.5, largo: 6.5, tam: 6, color: "rojo", vaiven: 3.1 },
  { x: 95.5, largo: 10, tam: 8.2, color: "oro", vaiven: 4.1 },
];

const Esferas = () => (
  <div className="nv-esferas" aria-hidden="true">
    {/* Degradados compartidos: brillo arriba a la izquierda, como vidrio soplado. */}
    <svg width="0" height="0" style={{ position: "absolute" }}>
      <defs>
        <radialGradient id="nv-esfera-rojo" cx="35%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#ff8a8f" />
          <stop offset="35%" stopColor="#e30613" />
          <stop offset="100%" stopColor="#5c0208" />
        </radialGradient>
        <radialGradient id="nv-esfera-oro" cx="35%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#fff3cf" />
          <stop offset="38%" stopColor="#e8c77a" />
          <stop offset="100%" stopColor="#6e4a12" />
        </radialGradient>
      </defs>
    </svg>

    {ESFERAS.map((e, i) => (
      <div
        key={i}
        className="nv-esfera"
        style={
          {
            "--x": `${e.x}%`,
            "--largo": `${e.largo}dvh`,
            "--tam": `${e.tam}vmin`,
            "--vaiven": `${e.vaiven}s`,
            "--fase": `${-i * 0.9}s`,
          } as CSSProperties
        }
      >
        <span className="nv-esfera__hilo" />
        <svg className="nv-esfera__bola" viewBox="0 0 100 112">
          <rect x="40" y="0" width="20" height="14" rx="3" fill="#c9a24a" />
          <rect x="40" y="10" width="20" height="3" fill="#8a6a26" />
          <circle cx="50" cy="62" r="48" fill={`url(#nv-esfera-${e.color})`} />
          {/* Banda decorativa y reflejo. */}
          <path d="M6,62 Q50,78 94,62" fill="none" stroke="rgba(255,240,200,0.55)" strokeWidth="3" />
          <ellipse cx="33" cy="42" rx="9" ry="14" fill="rgba(255,255,255,0.55)" transform="rotate(-25 33 42)" />
        </svg>
      </div>
    ))}
  </div>
);

export default Esferas;
