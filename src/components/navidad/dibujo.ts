/**
 * Trazos compartidos por las animaciones de canvas de la postal navideña.
 *
 * Lenguaje de joyería, no de dibujo animado: puntos de luz cálida, destellos
 * finos como el brillo de un diamante y gotas de cristal facetado. Todo en la
 * gama dorada y marfil de la marca.
 */

type Ctx = CanvasRenderingContext2D;

/** Tamaño del halo pre-pintado. Se escala al dibujarlo; al ser difuso no se nota. */
const LADO_HALO = 128;
const halos = new Map<string, HTMLCanvasElement>();

/**
 * Un degradado radial por luz y por cuadro es lo más caro de estas
 * animaciones, y hay cientos. Se pinta una vez por color en un canvas aparte y
 * luego solo se copia, que cuesta casi nada.
 */
const plantillaHalo = (rgb: string) => {
  const hecha = halos.get(rgb);
  if (hecha) return hecha;
  const lienzo = document.createElement("canvas");
  lienzo.width = lienzo.height = LADO_HALO;
  const c = lienzo.getContext("2d");
  if (c) {
    const m = LADO_HALO / 2;
    const g = c.createRadialGradient(m, m, 0, m, m, m);
    g.addColorStop(0, `rgba(${rgb},1)`);
    g.addColorStop(0.35, `rgba(${rgb},0.42)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g;
    c.fillRect(0, 0, LADO_HALO, LADO_HALO);
  }
  halos.set(rgb, lienzo);
  return lienzo;
};

/** Luz difusa de radio `r`. `rgb` va como "255,220,150". */
export const halo = (ctx: Ctx, x: number, y: number, r: number, rgb: string, alfa: number) => {
  if (alfa <= 0.004 || r <= 0) return;
  ctx.globalAlpha = Math.min(1, alfa);
  ctx.drawImage(plantillaHalo(rgb), x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
};

/**
 * Destello de diamante: cuatro rayos finos y afilados, el vertical más largo,
 * con un halo pequeño en el centro.
 */
export const destello = (ctx: Ctx, x: number, y: number, tam: number, alfa: number, giro = 0) => {
  if (alfa <= 0.01) return;
  const grueso = tam * 0.055;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(giro);
  ctx.fillStyle = `rgba(255,246,222,${Math.min(1, alfa)})`;
  for (const [largo, angulo] of [
    [tam, 0],
    [tam * 0.68, Math.PI / 2],
  ]) {
    ctx.save();
    ctx.rotate(angulo);
    ctx.beginPath();
    ctx.moveTo(0, -largo);
    ctx.lineTo(grueso, 0);
    ctx.lineTo(0, largo);
    ctx.lineTo(-grueso, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
  halo(ctx, x, y, tam * 0.5, "255,222,160", alfa * 0.6);
};

/**
 * Gota de cristal facetado colgada de su anilla, como las de un candelabro.
 * Gira despacio sobre el hilo: con `giro` cambian su ancho, la arista que se ve
 * y el reflejo que la cruza; cuando la cara mira al frente, destella.
 *
 * (x, y) es el punto donde se cuelga; `u` es la unidad de medida (1 vmin).
 */
export const gota = (ctx: Ctx, x: number, y: number, u: number, giro: number) => {
  const cos = Math.cos(giro);
  const sen = Math.sin(giro);
  const medio = 1.2 * u * (0.55 + 0.45 * Math.abs(cos));
  const cima = y + 0.55 * u;
  const cintura = y + 1.9 * u;
  const punta = y + 5.4 * u;
  const linea = Math.max(1, 0.09 * u);

  halo(ctx, x, cintura + 0.8 * u, 3.4 * u, "255,214,150", 0.14);

  // Anilla.
  ctx.lineWidth = linea;
  ctx.strokeStyle = "rgba(232,199,122,0.8)";
  ctx.beginPath();
  ctx.arc(x, y + 0.28 * u, 0.26 * u, 0, Math.PI * 2);
  ctx.stroke();

  // Cuerpo: un reflejo marfil que lo cruza según el giro.
  const reflejo = 0.5 + 0.36 * sen;
  const g = ctx.createLinearGradient(x - medio, 0, x + medio, 0);
  g.addColorStop(0, "rgba(184,137,58,0.12)");
  g.addColorStop(Math.max(0, reflejo - 0.2), "rgba(232,199,122,0.2)");
  g.addColorStop(reflejo, "rgba(255,246,222,0.7)");
  g.addColorStop(Math.min(1, reflejo + 0.2), "rgba(232,199,122,0.2)");
  g.addColorStop(1, "rgba(184,137,58,0.12)");
  ctx.beginPath();
  ctx.moveTo(x, cima);
  ctx.lineTo(x + medio, cintura);
  ctx.lineTo(x, punta);
  ctx.lineTo(x - medio, cintura);
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = "rgba(246,227,176,0.9)";
  ctx.stroke();

  // Facetas: la cintura y una arista que se desplaza con el giro.
  const arista = x + sen * medio * 0.7;
  ctx.strokeStyle = "rgba(246,227,176,0.45)";
  ctx.beginPath();
  ctx.moveTo(x - medio, cintura);
  ctx.lineTo(x + medio, cintura);
  ctx.moveTo(x, cima);
  ctx.lineTo(arista, cintura);
  ctx.lineTo(x, punta);
  ctx.stroke();

  // Un destello breve cuando la cara queda de frente.
  const chispa = Math.max(0, sen) ** 14;
  destello(ctx, x + (reflejo - 0.5) * 1.4 * medio, cintura + 0.4 * u, 2.2 * u, chispa);
};
