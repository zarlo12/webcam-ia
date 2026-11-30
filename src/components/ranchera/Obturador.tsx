import "./Obturador.scss";
import Icono from "./Icono";
import type { EstadoCamara } from "../Webcam/Webcam";

interface ObturadorProps {
  camara: EstadoCamara;
  /** La cuenta regresiva ya arrancó. */
  contando: boolean;
  onDisparar: () => void;
}

const TEXTO: Record<EstadoCamara, string> = {
  cargando: "Encendiendo la cámara…",
  lista: "¡Toca para la foto!",
  error: "Cámara no disponible",
};

/**
 * El botón de la foto: grande, redondo y latiendo, porque es lo único que
 * hay que hacer en esta pantalla. Hasta que la cámara da imagen no se puede
 * tocar, para que nadie dispare una foto negra.
 */
const Obturador = ({ camara, contando, onDisparar }: ObturadorProps) => {
  const listo = camara === "lista" && !contando;
  return (
    <div className={`rk-obturador${listo ? " rk-obturador--listo" : ""}`}>
      <button type="button" className="rk-obturador__boton" onClick={onDisparar} disabled={!listo} aria-label="Tomar foto">
        <span className="rk-obturador__onda" aria-hidden="true" />
        <span className="rk-obturador__onda rk-obturador__onda--2" aria-hidden="true" />
        <span className="rk-obturador__aro">
          <span className="rk-obturador__centro">
            <Icono nombre="camara" className="rk-obturador__icono" />
          </span>
        </span>
      </button>
      <p className="rk-obturador__texto" aria-live="polite">
        {contando ? "¡Ahí va!" : TEXTO[camara]}
      </p>
    </div>
  );
};

export default Obturador;
