import { useLienzoAnimado, type Animacion } from "../../hooks/useLienzoAnimado";
import { gota, halo } from "./dibujo";

interface Luz {
  y: number;
  azar: number;
}

interface Hilo {
  x: number;
  largo: number;
  fase: number;
  luces: Luz[];
  /** Fase de giro de la gota de cristal, si este hilo la lleva. */
  gota?: number;
}

const HILOS_POR_LADO = 8;
/**
 * Pequeñas diferencias de largo, del borde hacia el centro: un telón perfecto
 * parece de plástico. En el lado derecho se invierten, para que no sea un espejo.
 */
const VARIACION = [0, -0.018, 0.012, -0.008, 0.016, -0.012, 0.008, 0];
/** Hilos (contando desde el borde) que terminan en una gota de cristal. */
const CON_GOTA = { izquierda: [1, 4], derecha: [2, 5] };

/**
 * Cortina de micro-luces: hilos finos que cuelgan del filete superior, largos
 * junto a los bordes y cortos hacia el centro, como un telón recogido que
 * enmarca el logo. Luz cálida, casi blanca, sin colores de feria.
 *
 * Un brillo baja por los hilos como una cascada lenta, la cortina se mece
 * apenas y algunas hebras terminan en una gota de cristal que gira.
 *
 * Es la versión de gala del árbol de luces de la escena 1 de la postal.
 */
const crearCortina = (): Animacion => {
  let u = 1;
  let arriba = 0;
  let hilos: Hilo[] = [];

  return {
    preparar(ancho, alto) {
      u = Math.min(ancho, alto) / 100;
      arriba = 2.2 * u; // el filete del marco: los hilos cuelgan de él
      const paso = 2.5 * u;
      hilos = [];

      for (const lado of ["izquierda", "derecha"] as const) {
        const signo = lado === "izquierda" ? 1 : -1;
        for (let i = 0; i < HILOS_POR_LADO; i++) {
          const desdeBorde = 4.6 * u + i * 3.1 * u;
          const cercania = 1 - i / (HILOS_POR_LADO - 1); // 1 junto al borde, 0 al centro
          const largo = alto * (0.055 + 0.3 * cercania ** 1.5 + VARIACION[i] * signo);
          const cuantas = Math.max(2, Math.floor(largo / paso));
          hilos.push({
            x: lado === "izquierda" ? desdeBorde : ancho - desdeBorde,
            largo,
            fase: Math.random() * Math.PI * 2,
            luces: Array.from({ length: cuantas }, (_, j) => ({
              y: arriba + paso * (j + 0.6),
              azar: Math.random() * Math.PI * 2,
            })),
            gota: CON_GOTA[lado].includes(i) ? Math.random() * Math.PI * 2 : undefined,
          });
        }
      }
    },

    pintar(ctx, t) {
      ctx.lineWidth = 1;
      for (const h of hilos) {
        // El extremo se mece y el resto lo sigue en curva: el hilo cuelga, no es una varilla.
        const vaiven = Math.sin(t / 3600 + h.fase) * 0.45 * u;
        const fin = arriba + h.largo;
        const xEn = (y: number) => h.x + vaiven * ((y - arriba) / h.largo) ** 2;

        ctx.strokeStyle = "rgba(232,199,122,0.2)";
        ctx.beginPath();
        ctx.moveTo(h.x, arriba);
        ctx.quadraticCurveTo(h.x, (arriba + fin) / 2, h.x + vaiven, fin);
        ctx.stroke();

        for (const l of h.luces) {
          // Una ola de brillo que baja; el cubo la afila para que sean destellos y no un fundido.
          const ola = 0.5 + 0.5 * Math.sin(t / 650 - (l.y / u) * 0.28 + h.fase);
          const brillo = 0.22 + 0.78 * ola ** 3 * (0.85 + 0.15 * Math.sin(t / 230 + l.azar));
          const x = xEn(l.y);
          halo(ctx, x, l.y, 1.6 * u, "255,212,138", 0.42 * brillo);
          ctx.fillStyle = `rgba(255,247,228,${0.4 + 0.6 * brillo})`;
          ctx.beginPath();
          ctx.arc(x, l.y, 0.22 * u, 0, Math.PI * 2);
          ctx.fill();
        }

        if (h.gota !== undefined) gota(ctx, h.x + vaiven, fin, u, t / 2600 + h.gota);
      }
    },
  };
};

const CortinaLuces = () => {
  const ref = useLienzoAnimado(crearCortina);
  return <canvas ref={ref} className="nv-lienzo" aria-hidden="true" />;
};

export default CortinaLuces;
