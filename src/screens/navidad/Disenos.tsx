import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent } from "react";
import "./Disenos.scss";
import Escena from "../../components/navidad/Escena";
import { Boton, BotonAtras } from "../../components/navidad/Boton";
import { DISENOS, type DisenoId } from "../../config/navidad";

interface DisenosProps {
  onElegir: (diseno: DisenoId) => void;
  onAtras: () => void;
}

/** Píxeles de arrastre para cambiar de tarjeta. */
const UMBRAL_DESLIZAR = 45;
const N = DISENOS.length;

/**
 * Posición de cada tarjeta respecto a la activa, con vuelta circular:
 * -1 = izquierda, 0 = centro, 1 = derecha. Con tres diseños siempre hay una a
 * cada lado, así que el carrusel nunca muestra un hueco.
 */
const posicion = (i: number, activa: number) => ((i - activa + N + 1) % N) - 1;

/**
 * Pantalla 2 — elección de escena.
 *
 * Carrusel en 3D: la postal elegida al centro, a buen tamaño, y las otras dos
 * asomando a los lados. En una pantalla vertical, tres tarjetas en fila
 * quedarían demasiado pequeñas para apreciar la escena, y en columna no caben.
 *
 * Las vistas previas son postales reales hechas con una foto de grupo de
 * muestra: el visitante ve exactamente lo que va a recibir.
 *
 * Se cambia deslizando, tocando una tarjeta lateral o con las flechas del
 * teclado; se elige tocando la del centro o el botón.
 */
const Disenos = ({ onElegir, onAtras }: DisenosProps) => {
  const [activa, setActiva] = useState(0);
  const [elegida, setElegida] = useState(false);
  const inicioX = useRef<number | null>(null);

  const mover = useCallback((paso: number) => setActiva((a) => (a + paso + N) % N), []);

  const elegir = useCallback(() => {
    if (elegida) return;
    setElegida(true);
    window.setTimeout(() => onElegir(DISENOS[activa].id), 420);
  }, [activa, elegida, onElegir]);

  useEffect(() => {
    const teclas = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") mover(-1);
      else if (e.key === "ArrowRight") mover(1);
      else if (e.key === "Enter") elegir();
    };
    window.addEventListener("keydown", teclas);
    return () => window.removeEventListener("keydown", teclas);
  }, [mover, elegir]);

  const alPresionar = (e: PointerEvent) => {
    inicioX.current = e.clientX;
  };
  const alSoltar = (e: PointerEvent) => {
    if (inicioX.current === null) return;
    const dx = e.clientX - inicioX.current;
    inicioX.current = null;
    if (Math.abs(dx) > UMBRAL_DESLIZAR) mover(dx < 0 ? 1 : -1);
  };

  const actual = DISENOS[activa];

  return (
    <Escena
      titulo={
        <>
          Elija su <em>escena</em>
        </>
      }
      subtitulo="Deslice para ver las tres"
      className="nv-disenos"
      pie={
        <>
          <BotonAtras onClick={onAtras} disabled={elegida} />
          <Boton onClick={elegir} disabled={elegida}>
            Elegir esta escena
          </Boton>
        </>
      }
    >
      <div
        className={`nv-carrusel${elegida ? " nv-carrusel--elegida" : ""}`}
        onPointerDown={alPresionar}
        onPointerUp={alSoltar}
        onPointerCancel={() => (inicioX.current = null)}
        role="listbox"
        aria-label="Escenas navideñas"
      >
        {DISENOS.map((d, i) => {
          const pos = posicion(i, activa);
          return (
            <button
              key={d.id}
              type="button"
              className={`nv-tarjeta nv-tarjeta--${pos === 0 ? "centro" : pos < 0 ? "izquierda" : "derecha"}`}
              style={{ "--pos": pos } as CSSProperties}
              onClick={() => (pos === 0 ? elegir() : mover(pos))}
              role="option"
              aria-selected={pos === 0}
              aria-label={`${d.nombre}: ${d.descripcion}`}
              tabIndex={pos === 0 ? 0 : -1}
              disabled={elegida}
            >
              <img src={d.vista} alt="" draggable={false} />
            </button>
          );
        })}
      </div>

      {/* La clave fuerza a re-montar el texto, y con ello su animación de entrada. */}
      <div className="nv-disenos__info" key={actual.id} aria-live="polite">
        <h2>{actual.nombre}</h2>
        <p>{actual.descripcion}</p>
      </div>

      <div className="nv-disenos__puntos" aria-hidden="true">
        {DISENOS.map((d, i) => (
          <span key={d.id} className={i === activa ? "activo" : undefined} />
        ))}
      </div>
    </Escena>
  );
};

export default Disenos;
