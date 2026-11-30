/**
 * Trazos compartidos por las animaciones de canvas (brasas y celebración).
 */

type Ctx = CanvasRenderingContext2D;

const LADO = 128;
const halos = new Map<string, HTMLCanvasElement>();

/**
 * Un degradado radial por partícula y por cuadro es lo más caro de estas
 * animaciones. Se pinta una vez por color en un canvas aparte y luego solo se
 * copia, que en el equipo del kiosco cuesta casi nada.
 */
const plantilla = (rgb: string) => {
  const hecha = halos.get(rgb);
  if (hecha) return hecha;
  const lienzo = document.createElement("canvas");
  lienzo.width = lienzo.height = LADO;
  const c = lienzo.getContext("2d");
  if (c) {
    const m = LADO / 2;
    const g = c.createRadialGradient(m, m, 0, m, m, m);
    g.addColorStop(0, `rgba(${rgb},1)`);
    g.addColorStop(0.3, `rgba(${rgb},0.45)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g;
    c.fillRect(0, 0, LADO, LADO);
  }
  halos.set(rgb, lienzo);
  return lienzo;
};

/** Luz difusa de radio `r`. `rgb` va como "255,181,71". */
export const halo = (ctx: Ctx, x: number, y: number, r: number, rgb: string, alfa: number) => {
  if (alfa <= 0.004 || r <= 0) return;
  ctx.globalAlpha = Math.min(1, alfa);
  ctx.drawImage(plantilla(rgb), x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
};

/** Estrella de cinco puntas, la del sitio de Ranchera. */
export const estrella = (ctx: Ctx, x: number, y: number, r: number, giro: number) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(giro);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = (Math.PI / 5) * i - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
};

export const azar = (a: number, b: number) => a + Math.random() * (b - a);
