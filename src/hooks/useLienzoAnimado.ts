import { useEffect, useRef } from "react";

/**
 * Una animación de canvas. Solo sabe dibujar: el lienzo, el ritmo, las pausas y
 * el tamaño los pone useLienzoAnimado.
 */
export interface Animacion {
  /** Al montar y cada vez que cambia el tamaño de la pantalla (px CSS). */
  preparar: (ancho: number, alto: number) => void;
  /**
   * Pinta un cuadro sobre el lienzo ya limpio.
   *
   * @param t  ms desde que arrancó.
   * @param dt cuadros transcurridos a 60 fps (1 ≈ 16,7 ms). Las velocidades se
   *           multiplican por él, así la animación va igual en una pantalla de
   *           60 Hz que en una de 120 Hz. Con "reducir movimiento" vale 0: se
   *           pinta un cuadro quieto y nada avanza.
   * @returns `false` para terminar la animación.
   */
  pintar: (ctx: CanvasRenderingContext2D, t: number, dt: number) => boolean | void;
}

export const prefiereQuieto = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Tope de dt: al volver de una pausa larga, que nada salte media pantalla. */
const DT_MAX = 3;

/**
 * Canvas a pantalla completa con su bucle de animación: ajusta la densidad de
 * píxeles, se redimensiona con la ventana, se detiene con la pestaña oculta y,
 * con "reducir movimiento", pinta un solo cuadro quieto.
 *
 * `crear` y `alTerminar` se leen al montar: la animación vive lo que vive el
 * componente.
 */
export const useLienzoAnimado = (crear: () => Animacion, alTerminar?: () => void) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const crearRef = useRef(crear);
  const alTerminarRef = useRef(alTerminar);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const quieto = prefiereQuieto();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const animacion = crearRef.current();
    let ancho = 0;
    let alto = 0;
    let cuadro = 0;
    let inicio = -1;
    let anterior = 0;
    let terminada = false;

    const pintar = (t: number, dt: number) => {
      ctx.clearRect(0, 0, ancho, alto);
      return animacion.pintar(ctx, t, dt) !== false;
    };

    const ajustar = () => {
      ancho = window.innerWidth;
      alto = window.innerHeight;
      canvas.width = Math.round(ancho * dpr);
      canvas.height = Math.round(alto * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      animacion.preparar(ancho, alto);
      if (quieto) pintar(0, 0);
    };

    const bucle = (ahora: number) => {
      if (inicio < 0) {
        inicio = ahora;
        anterior = ahora;
      }
      const dt = Math.min(DT_MAX, (ahora - anterior) / (1000 / 60));
      anterior = ahora;
      if (!pintar(ahora - inicio, dt)) {
        terminada = true;
        alTerminarRef.current?.();
        return;
      }
      cuadro = requestAnimationFrame(bucle);
    };

    const alCambiarVisibilidad = () => {
      cancelAnimationFrame(cuadro);
      if (document.hidden || quieto || terminada) return;
      anterior = performance.now(); // que la pausa no cuente como movimiento
      cuadro = requestAnimationFrame(bucle);
    };

    ajustar();
    if (!quieto) cuadro = requestAnimationFrame(bucle);

    window.addEventListener("resize", ajustar);
    document.addEventListener("visibilitychange", alCambiarVisibilidad);
    return () => {
      cancelAnimationFrame(cuadro);
      window.removeEventListener("resize", ajustar);
      document.removeEventListener("visibilitychange", alCambiarVisibilidad);
    };
  }, []);

  return ref;
};
