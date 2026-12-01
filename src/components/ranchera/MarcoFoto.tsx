import { useState, type Ref } from "react";
import "./MarcoFoto.scss";
import marco from "../../assets/ranchera/marco.webp";
import Webcam, { type EstadoCamara, type LadoCamara, type WebcamHandle } from "../Webcam/Webcam";
import { LADO_MAYOR_CAPTURA, VENTANA_CSS } from "../../config/ranchera";

interface MarcoFotoProps {
  webcamRef: Ref<WebcamHandle>;
  camara: EstadoCamara;
  onCamara: (estado: EstadoCamara) => void;
  lado: LadoCamara;
  onCamaras: (cuantas: number) => void;
  /** URL de la foto ya tomada: tapa el video en la revisión y en el QR. */
  captura?: string;
  /** Número de la cuenta regresiva en pantalla. */
  cuenta?: number | null;
  className?: string;
}

/**
 * La foto con su marco, tal como va a quedar.
 *
 * El video vive en la ventana del marco, con los mismos números que usa el
 * servidor para componer (config/ranchera.ts): lo que se ve aquí es lo que se
 * descarga. La cámara no se apaga al revisar ni al mostrar el QR, para que
 * "repetir" y "nueva foto" sean instantáneos.
 */
const MarcoFoto = ({ webcamRef, camara, onCamara, lado, onCamaras, captura, cuenta, className }: MarcoFotoProps) => {
  // Cambiar la key vuelve a montar la cámara: es el "reintentar".
  const [intento, setIntento] = useState(0);

  return (
    <div className={`rk-foto${className ? ` ${className}` : ""}`}>
      <div className="rk-foto__ventana" style={VENTANA_CSS}>
        <Webcam
          key={intento}
          ref={webcamRef}
          ladoMayor={LADO_MAYOR_CAPTURA}
          lado={lado}
          onEstado={onCamara}
          onCamaras={onCamaras}
        />

        {captura && <img key={captura} src={captura} alt="Tu foto" className="rk-foto__captura" />}

        {!captura && camara === "cargando" && (
          <div className="rk-foto__aviso">
            <span className="rk-foto__girando" aria-hidden="true" />
            Encendiendo la cámara…
          </div>
        )}
        {!captura && camara === "error" && (
          <div className="rk-foto__aviso rk-foto__aviso--error" role="alert">
            <strong>No encontramos la cámara</strong>
            <span>Revisa que esté conectada y que el navegador tenga permiso.</span>
            <button type="button" onClick={() => setIntento((n) => n + 1)}>
              Reintentar
            </button>
          </div>
        )}

        {cuenta != null && cuenta > 0 && (
          <span key={cuenta} className="rk-foto__cuenta" aria-live="assertive">
            <svg className="rk-foto__anillo" viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="46" pathLength={1} />
            </svg>
            <span className="rk-foto__numero">{cuenta}</span>
          </span>
        )}
      </div>

      <img src={marco} alt="" className="rk-foto__marco" draggable={false} />
    </div>
  );
};

export default MarcoFoto;
