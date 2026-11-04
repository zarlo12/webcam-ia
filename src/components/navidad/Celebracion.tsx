import { useEffect, useRef, useState } from "react";

interface Pieza {
  x: number;
  y: number;
  vx: number;
  vy: number;
  giro: number;
  vgiro: number;
  tam: number;
  color: string;
  forma: "papel" | "estrella" | "copo";
}

const COLORES = ["#e8c77a", "#f6e3b0", "#e30613", "#ff3344", "#ffffff", "#2fbf71"];
const PIEZAS = 140;
/** Tope por si alguna pieza se queda dando vueltas fuera de pantalla. */
const DURACION_MAX_MS = 4200;

/**
 * Lluvia de confeti dorado, rojo y blanco, con estrellas y copos, disparada
 * desde las dos esquinas inferiores como cañones de fiesta.
 *
 * Es de un solo uso: se lanza al montarse, cae y se desmonta sola. No captura
 * toques, así que se puede seguir usando la pantalla mientras cae.
 *
 * Con "reducir movimiento" no se muestra.
 */
const Celebracion = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activa, setActiva] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    if (!activa) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = window.innerWidth;
    const H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Física proporcional al alto de pantalla: el confeti sube lo mismo en un
    // tótem de 1920 px que en una pantalla más baja.
    const gravedad = H * 0.00042;
    const azar = (a: number, b: number) => a + Math.random() * (b - a);

    const piezas: Pieza[] = Array.from({ length: PIEZAS }, (_, i) => {
      const izquierda = i % 2 === 0;
      const formas: Pieza["forma"][] = ["papel", "papel", "papel", "estrella", "copo"];
      return {
        x: izquierda ? azar(-10, W * 0.08) : azar(W * 0.92, W + 10),
        y: H + azar(0, 40),
        vx: (izquierda ? 1 : -1) * azar(W * 0.004, W * 0.011),
        vy: -azar(H * 0.017, H * 0.026),
        giro: azar(0, Math.PI * 2),
        vgiro: azar(-0.25, 0.25),
        tam: azar(6, 13),
        color: COLORES[Math.floor(Math.random() * COLORES.length)],
        forma: formas[Math.floor(Math.random() * formas.length)],
      };
    });

    const dibujar = (p: Pieza) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.giro);
      ctx.fillStyle = p.color;
      if (p.forma === "papel") {
        // El coseno del giro achata el papel: parece que da vueltas en el aire.
        ctx.fillRect(-p.tam / 2, (-p.tam * 0.7 * Math.abs(Math.cos(p.giro * 2))) / 2, p.tam, p.tam * 0.7 * Math.abs(Math.cos(p.giro * 2)) + 1);
      } else if (p.forma === "estrella") {
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const ang = (Math.PI / 4) * i;
          const r = i % 2 === 0 ? p.tam : p.tam * 0.25;
          ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        ctx.beginPath();
        ctx.arc(0, 0, p.tam * 0.38, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const inicio = performance.now();
    let marco = 0;

    const bucle = (ahora: number) => {
      ctx.clearRect(0, 0, W, H);
      let vivas = 0;
      for (const p of piezas) {
        p.vy += gravedad;
        p.vx *= 0.985;
        p.vy *= p.vy > 0 ? 0.97 : 0.995; // cae como papel: el aire lo frena
        p.x += p.vx + Math.sin(p.giro) * 0.6;
        p.y += p.vy;
        p.giro += p.vgiro;
        if (p.y < H + 30) {
          vivas++;
          dibujar(p);
        }
      }
      if (vivas > 0 && ahora - inicio < DURACION_MAX_MS) {
        marco = requestAnimationFrame(bucle);
      } else {
        setActiva(false);
      }
    };

    marco = requestAnimationFrame(bucle);
    return () => cancelAnimationFrame(marco);
  }, [activa]);

  if (!activa) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ position: "fixed", inset: 0, width: "100%", height: "100%", zIndex: 40, pointerEvents: "none" }}
    />
  );
};

export default Celebracion;
