import { useState } from "react";
import { createPortal } from "react-dom";
import { prefiereQuieto, useLienzoAnimado, type Animacion } from "../../hooks/useLienzoAnimado";
import { azar, estrella } from "./lienzo";

type Forma = "papel" | "estrella";

interface Pieza {
  forma: Forma;
  x: number;
  y: number;
  vx: number;
  vy: number;
  giro: number;
  vgiro: number;
  tam: number;
  color: string;
}

const PIEZAS = 120;
const DURACION_MS = 4200;
/** Al final se desvanece todo junto, en lugar de cortarse. */
const SALIDA_MS = 900;

/** Rojo, crema y ámbar de la marca. Nada de arcoíris. */
const COLORES = ["#d6121a", "#fc331d", "#f4f4e8", "#ffffff", "#ffb547", "#e9c46a"];

/**
 * Celebración cuando aparece el QR: papelitos rojos y crema y estrellas
 * doradas (la estrella de ranchera.com.co) que salen disparados de las dos
 * esquinas de abajo, como cañones de feria, y caen girando.
 */
const crearConfeti = (): Animacion => {
  let ancho = 0;
  let alto = 0;
  let u = 1;
  let piezas: Pieza[] = [];

  return {
    preparar(w, h) {
      ancho = w;
      alto = h;
      u = Math.min(w, h) / 100;
      if (piezas.length) return;
      piezas = Array.from({ length: PIEZAS }, (_, i) => {
        const izquierda = i % 2 === 0;
        const forma: Forma = Math.random() < 0.25 ? "estrella" : "papel";
        return {
          forma,
          x: izquierda ? azar(-0.02, 0.06) * w : azar(0.94, 1.02) * w,
          y: h * azar(0.92, 1.02),
          vx: (izquierda ? 1 : -1) * azar(0.004, 0.012) * w,
          vy: -azar(0.016, 0.026) * h,
          giro: azar(0, Math.PI * 2),
          vgiro: azar(-0.25, 0.25),
          tam: forma === "estrella" ? azar(1.1, 2) * u : azar(0.8, 1.5) * u,
          color: COLORES[Math.floor(Math.random() * COLORES.length)],
        };
      });
    },

    pintar(ctx, t, dt) {
      const salida = Math.min(1, Math.max(0, (DURACION_MS - t) / SALIDA_MS));
      ctx.globalAlpha = salida;

      for (const p of piezas) {
        p.vy += alto * 0.00045 * dt; // gravedad
        p.vx *= 0.99 ** dt; // el aire frena
        p.vy *= 0.995 ** dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.giro += p.vgiro * dt;
        if (p.y > alto + p.tam * 4 || p.x < -ancho * 0.1 || p.x > ancho * 1.1) continue;

        ctx.fillStyle = p.color;
        if (p.forma === "estrella") {
          estrella(ctx, p.x, p.y, p.tam, p.giro * 0.4);
        } else {
          // Un papelito que voltea: fino de canto, ancho de frente.
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.giro);
          ctx.scale(1, Math.max(0.15, Math.abs(Math.cos(p.giro * 1.6))));
          ctx.fillRect(-p.tam / 2, -p.tam * 0.8, p.tam, p.tam * 1.6);
          ctx.restore();
        }
      }

      ctx.globalAlpha = 1;
      return t < DURACION_MS;
    },
  };
};

/**
 * Se lanza al montarse y se desmonta sola. No captura toques. Va directo a
 * <body> para cubrir toda la pantalla aunque algún ancestro tenga transform.
 * Con "reducir movimiento" no se muestra.
 */
const Celebracion = () => {
  const [activa, setActiva] = useState(() => !prefiereQuieto());
  if (!activa) return null;
  return <Confeti alTerminar={() => setActiva(false)} />;
};

const Confeti = ({ alTerminar }: { alTerminar: () => void }) => {
  const ref = useLienzoAnimado(crearConfeti, alTerminar);
  return createPortal(
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{ position: "fixed", inset: 0, zIndex: 40, width: "100%", height: "100%", pointerEvents: "none" }}
    />,
    document.body,
  );
};

export default Celebracion;
