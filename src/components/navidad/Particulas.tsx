import { useEffect, useRef } from "react";

interface Copo {
  x: number;
  y: number;
  r: number;
  velocidad: number;
  deriva: number;
  fase: number;
  alfa: number;
}

interface Luz {
  x: number;
  y: number;
  r: number;
  sube: number;
  fase: number;
  alfa: number;
  color: string;
}

interface Destello {
  x: number;
  y: number;
  tam: number;
  vida: number; // 0 → 1
  duracion: number; // en cuadros
}

/** Copos por cada 10 000 px² de pantalla. */
const DENSIDAD_NIEVE = 0.55;
const MAX_NIEVE = 160;
const LUCES = 16;
const DESTELLOS = 8;

const TONOS_LUZ = ["255,207,107", "255,226,160", "255,190,90", "255,120,110"];

/**
 * Ambiente animado de toda la app: nieve, luces doradas desenfocadas que suben
 * despacio (el bokeh de un salón de gala) y destellos de cuatro puntas que
 * aparecen y se apagan.
 *
 * Un solo canvas para las tres cosas: con casi doscientos elementos animados,
 * el DOM se volvería pesado en el equipo de un kiosco, y un canvas cuesta lo
 * mismo con diez que con doscientos.
 *
 * Vive detrás de todas las pantallas y no se reinicia al cambiar de paso. Se
 * detiene con la pestaña oculta y respeta "reducir movimiento": en ese caso
 * pinta la escena quieta, una sola vez.
 */
const Particulas = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let ancho = 0;
    let alto = 0;
    let marco = 0;
    let nieve: Copo[] = [];
    let luces: Luz[] = [];
    let destellos: Destello[] = [];

    const azar = (a: number, b: number) => a + Math.random() * (b - a);

    const nuevoCopo = (y?: number): Copo => {
      const r = Math.random() ** 2.2 * 3.4 + 0.7; // muchos pequeños, pocos grandes
      return {
        x: Math.random() * ancho,
        y: y ?? Math.random() * alto,
        r,
        velocidad: 0.25 + r * 0.32,
        deriva: azar(0.3, 1),
        fase: azar(0, Math.PI * 2),
        alfa: azar(0.35, 0.9),
      };
    };

    const nuevaLuz = (y?: number): Luz => ({
      x: Math.random() * ancho,
      y: y ?? Math.random() * alto,
      r: azar(10, 34),
      sube: azar(0.12, 0.38),
      fase: azar(0, Math.PI * 2),
      alfa: azar(0.06, 0.2),
      color: TONOS_LUZ[Math.floor(Math.random() * TONOS_LUZ.length)],
    });

    const nuevoDestello = (): Destello => ({
      x: Math.random() * ancho,
      y: Math.random() * alto,
      tam: azar(5, 13),
      vida: 0,
      duracion: azar(80, 170),
    });

    const ajustar = () => {
      ancho = window.innerWidth;
      alto = window.innerHeight;
      canvas.width = ancho * dpr;
      canvas.height = alto * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cuantos = Math.min(MAX_NIEVE, Math.round((ancho * alto * DENSIDAD_NIEVE) / 10000));
      nieve = Array.from({ length: cuantos }, () => nuevoCopo());
      luces = Array.from({ length: LUCES }, () => nuevaLuz());
      destellos = Array.from({ length: DESTELLOS }, () => {
        const d = nuevoDestello();
        d.vida = Math.random(); // que no nazcan todos a la vez
        return d;
      });
    };

    const circuloDifuso = (x: number, y: number, r: number, rgb: string, alfa: number) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${rgb},${alfa})`);
      g.addColorStop(0.45, `rgba(${rgb},${alfa * 0.55})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };

    /** Destello de cuatro puntas, el mismo motivo que las esquinas de la postal. */
    const estrella = (x: number, y: number, tam: number, alfa: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = `rgba(255,236,190,${alfa})`;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI / 4) * i - Math.PI / 2;
        const rad = i % 2 === 0 ? tam : tam * 0.2;
        ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.closePath();
      ctx.fill();
      circuloDifuso(0, 0, tam * 1.6, "255,220,150", alfa * 0.5);
      ctx.restore();
    };

    const pintar = (t: number) => {
      ctx.clearRect(0, 0, ancho, alto);

      // 1. Luces doradas, al fondo: suben despacio y se mecen.
      for (const l of luces) {
        if (!quieto) {
          l.y -= l.sube;
          l.x += Math.sin(t / 2600 + l.fase) * 0.25;
          if (l.y + l.r < 0) Object.assign(l, nuevaLuz(alto + l.r));
        }
        const pulso = 0.75 + Math.sin(t / 900 + l.fase) * 0.25;
        circuloDifuso(l.x, l.y, l.r, l.color, l.alfa * pulso);
      }

      // 2. Nieve.
      for (const c of nieve) {
        if (!quieto) {
          c.y += c.velocidad;
          c.x += Math.sin(t / 1600 + c.fase) * c.deriva * 0.35;
          if (c.y - c.r > alto) Object.assign(c, nuevoCopo(-c.r * 2));
        }
        circuloDifuso(c.x, c.y, c.r * 2.2, "255,255,255", c.alfa);
      }

      // 3. Destellos: nacen, brillan y se apagan; luego reaparecen en otro sitio.
      for (const d of destellos) {
        if (!quieto) {
          d.vida += 1 / d.duracion;
          if (d.vida >= 1) Object.assign(d, nuevoDestello());
        }
        const brillo = Math.sin(Math.PI * Math.min(1, d.vida));
        if (brillo > 0.02) estrella(d.x, d.y, d.tam * (0.6 + brillo * 0.4), brillo * 0.9);
      }
    };

    const bucle = (t: number) => {
      pintar(t);
      marco = requestAnimationFrame(bucle);
    };

    const alCambiarVisibilidad = () => {
      cancelAnimationFrame(marco);
      if (!document.hidden && !quieto) marco = requestAnimationFrame(bucle);
    };

    ajustar();
    if (quieto) pintar(0);
    else marco = requestAnimationFrame(bucle);

    window.addEventListener("resize", ajustar);
    document.addEventListener("visibilitychange", alCambiarVisibilidad);
    return () => {
      cancelAnimationFrame(marco);
      window.removeEventListener("resize", ajustar);
      document.removeEventListener("visibilitychange", alCambiarVisibilidad);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
    />
  );
};

export default Particulas;
