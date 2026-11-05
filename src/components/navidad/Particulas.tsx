import { useLienzoAnimado, type Animacion } from "../../hooks/useLienzoAnimado";
import { destello, halo } from "./dibujo";

interface Mota {
  x: number;
  y: number;
  r: number;
  cae: number;
  deriva: number;
  fase: number;
  alfa: number;
  rgb: string;
}

interface Orbe {
  x: number;
  y: number;
  r: number;
  sube: number;
  fase: number;
  alfa: number;
}

interface Brillo {
  x: number;
  y: number;
  tam: number;
  giro: number;
  vida: number; // 0 → 1
  duracion: number; // en cuadros
}

/** Px² de pantalla por mota, con tope por abajo y por arriba. */
const AREA_POR_MOTA = 14000;
const MOTAS_MIN = 40;
const MOTAS_MAX = 120;
const ORBES = 9;
const BRILLOS = 6;

const TONOS_MOTA = ["246,227,176", "255,250,238", "232,199,122"];

const azar = (a: number, b: number) => a + Math.random() * (b - a);

/**
 * Polvo de oro: motas finas que caen muy despacio y titilan, unos pocos orbes
 * de luz desenfocada que suben, y destellos de diamante que aparecen y se
 * apagan. Todo dorado y marfil, lento y discreto: ambiente de gala, no de
 * tormenta de nieve.
 */
const crearPolvo = (): Animacion => {
  let ancho = 0;
  let alto = 0;
  /** 1 vmin: todas las medidas escalan con la pantalla del kiosco. */
  let u = 1;
  let motas: Mota[] = [];
  let orbes: Orbe[] = [];
  let brillos: Brillo[] = [];

  const nuevaMota = (y?: number): Mota => {
    const grande = Math.random() ** 2.4; // muchas finas, pocas gruesas
    const escala = u / 8;
    return {
      x: Math.random() * ancho,
      y: y ?? Math.random() * alto,
      r: (0.55 + grande * 1.8) * escala,
      cae: (0.2 + grande * 0.25) * escala,
      deriva: azar(0.15, 0.4) * escala,
      fase: azar(0, Math.PI * 2),
      alfa: azar(0.35, 0.85),
      rgb: TONOS_MOTA[Math.floor(Math.random() * TONOS_MOTA.length)],
    };
  };

  const nuevoOrbe = (y?: number): Orbe => ({
    x: Math.random() * ancho,
    y: y ?? Math.random() * alto,
    r: azar(3, 9) * u,
    sube: azar(0.05, 0.13) * (u / 8),
    fase: azar(0, Math.PI * 2),
    alfa: azar(0.035, 0.09),
  });

  const nuevoBrillo = (): Brillo => ({
    x: Math.random() * ancho,
    y: Math.random() * alto,
    tam: azar(1.3, 2.8) * u,
    giro: azar(-0.2, 0.2),
    vida: 0,
    duracion: azar(150, 260),
  });

  return {
    preparar(w, h) {
      ancho = w;
      alto = h;
      u = Math.min(w, h) / 100;
      const cuantas = Math.max(MOTAS_MIN, Math.min(MOTAS_MAX, Math.round((w * h) / AREA_POR_MOTA)));
      motas = Array.from({ length: cuantas }, () => nuevaMota());
      orbes = Array.from({ length: ORBES }, () => nuevoOrbe());
      brillos = Array.from({ length: BRILLOS }, () => {
        const b = nuevoBrillo();
        b.vida = Math.random(); // que no nazcan todos a la vez
        return b;
      });
    },

    pintar(ctx, t, dt) {
      // 1. Orbes, al fondo: suben y respiran.
      for (const o of orbes) {
        o.y -= o.sube * dt;
        o.x += Math.sin(t / 3000 + o.fase) * 0.12 * dt;
        if (o.y + o.r < 0) Object.assign(o, nuevoOrbe(alto + o.r));
        const pulso = 0.7 + Math.sin(t / 1400 + o.fase) * 0.3;
        halo(ctx, o.x, o.y, o.r, "232,199,122", o.alfa * pulso);
      }

      // 2. Polvo de oro.
      for (const m of motas) {
        m.y += m.cae * dt;
        m.x += Math.sin(t / 1900 + m.fase) * m.deriva * dt;
        if (m.y - m.r > alto) Object.assign(m, nuevaMota(-m.r * 3));
        const titila = 0.55 + 0.45 * Math.sin(t / 650 + m.fase * 3);
        halo(ctx, m.x, m.y, m.r * 3.2, m.rgb, m.alfa * titila * 0.45);
        ctx.fillStyle = `rgba(${m.rgb},${m.alfa * titila})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Destellos: nacen, brillan y se apagan; luego reaparecen en otro sitio.
      for (const b of brillos) {
        b.vida += dt / b.duracion;
        if (b.vida >= 1) Object.assign(b, nuevoBrillo());
        const brillo = Math.sin(Math.PI * Math.min(1, b.vida)) ** 2;
        destello(ctx, b.x, b.y, b.tam * (0.7 + brillo * 0.3), brillo * 0.85, b.giro);
      }
    },
  };
};

/** Capa de fondo de toda la app; vive en FondoNavideno. */
const Particulas = () => {
  const ref = useLienzoAnimado(crearPolvo);
  return <canvas ref={ref} className="nv-lienzo" aria-hidden="true" />;
};

export default Particulas;
