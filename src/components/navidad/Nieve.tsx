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

/** Densidad: copos por cada 10 000 px² de pantalla. */
const DENSIDAD = 0.55;
const MAXIMO = 160;

/**
 * Nieve cayendo detrás del contenido.
 *
 * En canvas, no en CSS: con más de un centenar de elementos animados el DOM
 * se vuelve pesado en el equipo de un kiosco, y un canvas de pantalla completa
 * cuesta lo mismo con 10 copos que con 150.
 *
 * Se detiene cuando la pestaña no está visible y respeta "reducir movimiento":
 * en ese caso pinta la nieve quieta, una sola vez.
 */
const Nieve = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let copos: Copo[] = [];
    let ancho = 0;
    let alto = 0;
    let marco = 0;

    const nuevoCopo = (yInicial?: number): Copo => {
      const r = Math.random() ** 2.2 * 3.4 + 0.7; // muchos pequeños, pocos grandes
      return {
        x: Math.random() * ancho,
        y: yInicial ?? Math.random() * alto,
        r,
        velocidad: 0.25 + r * 0.32,
        deriva: 0.3 + Math.random() * 0.7,
        fase: Math.random() * Math.PI * 2,
        alfa: 0.35 + Math.random() * 0.55,
      };
    };

    const ajustar = () => {
      ancho = window.innerWidth;
      alto = window.innerHeight;
      canvas.width = ancho * dpr;
      canvas.height = alto * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cuantos = Math.min(MAXIMO, Math.round((ancho * alto * DENSIDAD) / 10000));
      copos = Array.from({ length: cuantos }, () => nuevoCopo());
    };

    const pintar = (t: number) => {
      ctx.clearRect(0, 0, ancho, alto);
      for (const c of copos) {
        if (!quieto) {
          c.y += c.velocidad;
          c.x += Math.sin(t / 1600 + c.fase) * c.deriva * 0.35;
          if (c.y - c.r > alto) Object.assign(c, nuevoCopo(-c.r * 2));
        }
        // Los copos grandes, con un halo suave: dan profundidad, como bokeh.
        const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.r * 2.2);
        g.addColorStop(0, `rgba(255,255,255,${c.alfa})`);
        g.addColorStop(0.45, `rgba(255,255,255,${c.alfa * 0.6})`);
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r * 2.2, 0, Math.PI * 2);
        ctx.fill();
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

export default Nieve;
