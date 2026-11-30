import { SONIDO } from "../../config/ranchera";

/**
 * Sonidos del kiosco, sintetizados con Web Audio: sin archivos que cargar.
 *
 * El navegador solo deja sonar audio después de un toque. `despertar()` se
 * llama en el toque del obturador; los pitidos de la cuenta, que vienen de
 * temporizadores, ya encuentran el audio habilitado.
 */

let ctx: AudioContext | null = null;

const audio = (): AudioContext | null => {
  if (!SONIDO) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null; // sin audio no pasa nada: la foto sigue
  }
};

export const despertar = () => {
  audio();
};

/** Tono corto con ataque y caída suaves. */
const tono = (frecuencia: number, inicio: number, duracion: number, volumen = 0.18, forma: OscillatorType = "sine") => {
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime + inicio;
  const osc = a.createOscillator();
  const gan = a.createGain();
  osc.type = forma;
  osc.frequency.value = frecuencia;
  gan.gain.setValueAtTime(0.0001, t0);
  gan.gain.exponentialRampToValueAtTime(volumen, t0 + 0.012);
  gan.gain.exponentialRampToValueAtTime(0.0001, t0 + duracion);
  osc.connect(gan).connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + duracion + 0.02);
};

/** Pitido de la cuenta regresiva; el último, más agudo. */
export const pitido = (ultimo = false) => tono(ultimo ? 1175 : 784, 0, 0.16, 0.16, "triangle");

/** "Clic" de cámara: un golpe de ruido filtrado y un chasquido grave. */
export const obturador = () => {
  const a = audio();
  if (!a) return;
  const dur = 0.14;
  const buffer = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate);
  const datos = buffer.getChannelData(0);
  for (let i = 0; i < datos.length; i++) {
    datos[i] = (Math.random() * 2 - 1) * (1 - i / datos.length) ** 3;
  }
  const ruido = a.createBufferSource();
  ruido.buffer = buffer;
  const filtro = a.createBiquadFilter();
  filtro.type = "bandpass";
  filtro.frequency.value = 2400;
  filtro.Q.value = 0.8;
  const gan = a.createGain();
  gan.gain.value = 0.5;
  ruido.connect(filtro).connect(gan).connect(a.destination);
  ruido.start();
  tono(140, 0, 0.08, 0.25, "square");
};

/** Dos notas alegres cuando el QR está listo. */
export const listo = () => {
  tono(659, 0, 0.18, 0.14, "triangle");
  tono(988, 0.12, 0.32, 0.14, "triangle");
};
