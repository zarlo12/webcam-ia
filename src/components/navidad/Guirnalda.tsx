import type { CSSProperties } from "react";

/**
 * Guirnalda de luces colgando del borde superior.
 *
 * El cable cae en cuatro tramos y el punto de sujeción del centro queda justo
 * encima del logo: así el cable pasa alto por donde está la marca y cae por
 * los lados, sin taparla.
 *
 * Las luces se encienden en ola (cada una con un pequeño retraso respecto a la
 * anterior), como las guirnaldas de verdad. Todo es SVG con animaciones de
 * opacidad, que la GPU resuelve sin esfuerzo: nada de filtros de desenfoque.
 */

/** Lienzo del SVG: a 1080 px de ancho, un píxel del SVG es uno de pantalla. */
const W = 1080;
const H = 170;

const SUJECION_Y = 6;
const TRAMOS = 4;
/** Cuánto cae el cable en el centro de cada tramo. */
const CAIDA = 58;
const LUCES_POR_TRAMO = 6;

/** Cálidas en su mayoría, con rojo y verde de acento: navideño sin ser chillón. */
const COLORES = ["#ffcf6b", "#ff3344", "#fff1cf", "#ffcf6b", "#2fbf71", "#ff3344", "#fff1cf"];

/** Punto de una curva cuadrática: la caída natural de un cable entre dos clavos. */
const enCurva = (x0: number, x1: number, t: number) => {
  const cx = (x0 + x1) / 2;
  const cy = SUJECION_Y + 2 * CAIDA; // con el control al doble, la curva cae CAIDA
  const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t ** 2 * x1;
  const y = (1 - t) ** 2 * SUJECION_Y + 2 * (1 - t) * t * cy + t ** 2 * SUJECION_Y;
  return { x, y };
};

const ANCHO_TRAMO = W / TRAMOS;

const cable = Array.from({ length: TRAMOS }, (_, i) => {
  const x0 = i * ANCHO_TRAMO;
  const x1 = x0 + ANCHO_TRAMO;
  return `M${x0},${SUJECION_Y} Q${(x0 + x1) / 2},${SUJECION_Y + 2 * CAIDA} ${x1},${SUJECION_Y}`;
}).join(" ");

const luces = Array.from({ length: TRAMOS * LUCES_POR_TRAMO }, (_, n) => {
  const tramo = Math.floor(n / LUCES_POR_TRAMO);
  const i = n % LUCES_POR_TRAMO;
  const t = (i + 0.5) / LUCES_POR_TRAMO;
  const x0 = tramo * ANCHO_TRAMO;
  return { ...enCurva(x0, x0 + ANCHO_TRAMO, t), color: COLORES[n % COLORES.length], n };
});

const Guirnalda = () => (
  <svg
    className="nv-guirnalda"
    viewBox={`0 0 ${W} ${H}`}
    preserveAspectRatio="xMidYMin meet"
    aria-hidden="true"
  >
    <defs>
      {[...new Set(COLORES)].map((c) => (
        <radialGradient key={c} id={`nv-halo-${c.slice(1)}`}>
          <stop offset="0%" stopColor={c} stopOpacity="0.85" />
          <stop offset="45%" stopColor={c} stopOpacity="0.28" />
          <stop offset="100%" stopColor={c} stopOpacity="0" />
        </radialGradient>
      ))}
    </defs>

    <path d={cable} fill="none" stroke="#14261c" strokeWidth="3" />
    <path d={cable} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />

    {luces.map(({ x, y, color, n }) => (
      <g
        key={n}
        className="nv-luz"
        // Retraso creciente: la ola recorre la guirnalda de izquierda a derecha.
        style={{ "--retraso": `${(n * 0.13).toFixed(2)}s` } as CSSProperties}
      >
        <circle className="nv-luz__halo" cx={x} cy={y + 17} r="24" fill={`url(#nv-halo-${color.slice(1)})`} />
        <rect x={x - 4} y={y - 1} width="8" height="7" rx="1.5" fill="#3a4a3f" />
        <ellipse className="nv-luz__foco" cx={x} cy={y + 15} rx="6.5" ry="10" fill={color} />
        <ellipse cx={x - 2} cy={y + 11} rx="1.8" ry="3.4" fill="rgba(255,255,255,0.75)" />
      </g>
    ))}
  </svg>
);

export default Guirnalda;
