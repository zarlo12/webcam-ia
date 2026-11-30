import { useLienzoAnimado, type Animacion } from "../../hooks/useLienzoAnimado";
import { azar, halo } from "./lienzo";

interface Chispa {
  x: number;
  y: number;
  r: number;
  sube: number;
  deriva: number;
  fase: number;
  /** Altura (fracción de pantalla desde abajo) a la que se apaga. */
  muere: number;
  rgb: string;
}

/** Px² de pantalla por chispa, con topes. */
const AREA_POR_CHISPA = 26000;
const MINIMO = 30;
const MAXIMO = 90;

const TONOS = ["255,181,71", "255,106,31", "255,214,140", "255,140,50"];

/**
 * Chispas de parrilla: suben desde abajo, se mecen con el calor, parpadean y
 * se apagan antes de llegar arriba. Es el fuego del sello de la parrilla del
 * marco, llevado a toda la pantalla, y hace que el kiosco nunca parezca
 * congelado mientras espera a alguien.
 */
const crearBrasas = (): Animacion => {
  let ancho = 0;
  let alto = 0;
  let u = 1;
  let chispas: Chispa[] = [];

  const nueva = (y?: number): Chispa => {
    const grande = Math.random() ** 2.6; // muchas finas, pocas gruesas
    const escala = u / 8;
    return {
      x: Math.random() * ancho,
      y: y ?? alto - Math.random() * alto * 0.7,
      r: (0.7 + grande * 2.2) * escala,
      sube: (0.55 + Math.random() * 1.1) * escala,
      deriva: azar(0.25, 0.8) * escala,
      fase: azar(0, Math.PI * 2),
      muere: azar(0.3, 0.85),
      rgb: TONOS[Math.floor(Math.random() * TONOS.length)],
    };
  };

  return {
    preparar(w, h) {
      ancho = w;
      alto = h;
      u = Math.min(w, h) / 100;
      const cuantas = Math.max(MINIMO, Math.min(MAXIMO, Math.round((w * h) / AREA_POR_CHISPA)));
      chispas = Array.from({ length: cuantas }, () => nueva());
    },

    pintar(ctx, t, dt) {
      for (const c of chispas) {
        c.y -= c.sube * dt;
        c.x += Math.sin(t / 700 + c.fase) * c.deriva * dt;

        const altura = (alto - c.y) / alto; // 0 abajo, 1 arriba
        if (altura > c.muere) {
          Object.assign(c, nueva(alto + c.r * 4));
          continue;
        }
        // Se enciende al nacer y se apaga al acercarse a su altura final.
        const vida = Math.min(1, altura / 0.06) * (1 - (altura / c.muere) ** 3);
        const parpadeo = 0.65 + 0.35 * Math.sin(t / 90 + c.fase * 7);
        const alfa = vida * parpadeo;

        halo(ctx, c.x, c.y, c.r * 6, c.rgb, alfa * 0.4);
        ctx.fillStyle = `rgba(255,236,200,${alfa})`;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  };
};

const Brasas = () => {
  const ref = useLienzoAnimado(crearBrasas);
  return <canvas ref={ref} className="rk-fondo__lienzo" aria-hidden="true" />;
};

export default Brasas;
