import { useState } from "react";
import { createPortal } from "react-dom";
import "./Celebracion.scss";
import { prefiereQuieto, useLienzoAnimado, type Animacion } from "../../hooks/useLienzoAnimado";
import { destello, halo } from "./dibujo";

type Tipo = "lamina" | "mota" | "destello";

interface Pieza {
  tipo: Tipo;
  x: number;
  y: number;
  cae: number;
  deriva: number;
  fase: number;
  giro: number;
  vgiro: number;
  tam: number;
  rgb: string;
}

const PIEZAS = 110;
const DURACION_MS = 5200;
/** Los últimos ms se desvanece todo junto, en lugar de cortarse. */
const SALIDA_MS = 1000;

const TONOS = ["246,227,176", "232,199,122", "255,244,214", "212,170,92"];

const azar = (a: number, b: number) => a + Math.random() * (b - a);

const tipoAlAzar = (): Tipo => {
  const r = Math.random();
  return r < 0.45 ? "lamina" : r < 0.8 ? "mota" : "destello";
};

/**
 * Lluvia de oro para el momento en que aparece la postal: hojuelas de pan de
 * oro que giran al caer y atrapan la luz, polvo dorado y algunos destellos.
 * Solo dorados y marfil: celebración de gala, no de piñata.
 */
const crearLluvia = (): Animacion => {
  let alto = 0;
  let u = 1;
  let piezas: Pieza[] = [];

  return {
    preparar(w, h) {
      alto = h;
      u = Math.min(w, h) / 100;
      if (piezas.length) return; // al girar la pantalla, la lluvia sigue donde iba
      piezas = Array.from({ length: PIEZAS }, () => {
        const tipo = tipoAlAzar();
        return {
          tipo,
          x: Math.random() * w,
          // Escalonadas por encima de la pantalla: entran como lluvia, no como un bloque.
          y: -azar(0.02, 0.6) * h,
          cae: azar(0.0032, 0.0058) * h,
          deriva: azar(0.2, 0.7) * (u / 8),
          fase: azar(0, Math.PI * 2),
          giro: azar(0, Math.PI * 2),
          vgiro: azar(0.03, 0.09) * (Math.random() < 0.5 ? -1 : 1),
          tam: tipo === "lamina" ? azar(0.55, 0.95) * u : tipo === "mota" ? azar(0.18, 0.4) * u : azar(1, 2.1) * u,
          rgb: TONOS[Math.floor(Math.random() * TONOS.length)],
        };
      });
    },

    pintar(ctx, t, dt) {
      const salida = Math.min(1, Math.max(0, (DURACION_MS - t) / SALIDA_MS));

      for (const p of piezas) {
        p.y += p.cae * dt;
        p.x += Math.sin(t / 520 + p.fase) * p.deriva * dt;
        p.giro += p.vgiro * dt;
        if (p.y < -p.tam * 2 || p.y > alto + p.tam * 2) continue;

        // Se apagan al llegar abajo, donde están los botones.
        const alfa = salida * Math.min(1, Math.max(0, (alto * 0.97 - p.y) / (alto * 0.18)));
        if (alfa <= 0) continue;

        if (p.tipo === "lamina") {
          // Una hojuela que voltea: se ve fina de canto y brilla de frente.
          const cara = Math.cos(p.giro * 1.7);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.giro);
          ctx.scale(1, Math.max(0.12, Math.abs(cara)));
          ctx.fillStyle = `rgba(${p.rgb},${alfa * (0.55 + 0.45 * Math.abs(cara))})`;
          ctx.fillRect(-p.tam / 2, -p.tam * 0.85, p.tam, p.tam * 1.7);
          ctx.restore();
        } else if (p.tipo === "mota") {
          halo(ctx, p.x, p.y, p.tam * 3, "255,222,160", alfa * 0.5);
          ctx.fillStyle = `rgba(${p.rgb},${alfa})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.tam, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const titila = 0.5 + 0.5 * Math.sin(t / 170 + p.fase);
          destello(ctx, p.x, p.y, p.tam, alfa * (0.45 + 0.55 * titila), p.giro * 0.15);
        }
      }

      return t < DURACION_MS;
    },
  };
};

/**
 * Se lanza al montarse, cae una sola vez y se desmonta sola. No captura
 * toques, así que se puede seguir usando la pantalla mientras cae.
 * Con "reducir movimiento" no se muestra.
 */
const Celebracion = () => {
  const [activa, setActiva] = useState(() => !prefiereQuieto());
  if (!activa) return null;
  return <Lluvia alTerminar={() => setActiva(false)} />;
};

/**
 * Va directo a <body>: el cuerpo de cada pantalla entra con una animación de
 * transform, y un ancestro con transform encierra a los position: fixed.
 */
const Lluvia = ({ alTerminar }: { alTerminar: () => void }) => {
  const ref = useLienzoAnimado(crearLluvia, alTerminar);
  return createPortal(<canvas ref={ref} className="nv-celebracion" aria-hidden="true" />, document.body);
};

export default Celebracion;
