import { useEffect, useRef, useState } from "react";
import "./Camara.scss";
import Escena from "../../components/navidad/Escena";
import Webcam, { type WebcamHandle } from "../../components/Webcam/Webcam";
import { Boton, BotonAtras } from "../../components/navidad/Boton";
import { getDiseno, type DisenoId } from "../../config/navidad";

interface CamaraProps {
  diseno: DisenoId;
  onCapturar: (foto: Blob) => void;
  onAtras: () => void;
}

/** Segundos de cuenta regresiva: en grupo hace falta tiempo para acomodarse. */
const CUENTA = 3;

/**
 * Pantalla 3 — la foto.
 *
 * El marco del diseño elegido se pinta encima del video en vivo: así cada quien
 * ve dónde caerán el logo y la felicitación y se acomoda para no quedar debajo.
 * El fondo real del evento sí se ve aquí; el navideño se pone en el servidor.
 *
 * El encuadre es 4:5, igual que la postal, y la captura repite ese mismo
 * recorte: las personas quedan exactamente donde se vieron en pantalla.
 */
const Camara = ({ diseno, onCapturar, onAtras }: CamaraProps) => {
  const webcamRef = useRef<WebcamHandle>(null);
  const [foto, setFoto] = useState<Blob | null>(null);
  const [vistaPrevia, setVistaPrevia] = useState("");
  const [cuenta, setCuenta] = useState<number | null>(null);
  const [destello, setDestello] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { marco, nombre } = getDiseno(diseno);

  // Libera la última vista previa al salir de la pantalla.
  useEffect(() => () => {
    if (vistaPrevia) URL.revokeObjectURL(vistaPrevia);
  }, [vistaPrevia]);

  // La cuenta avanza sola; al llegar a cero se toma la foto.
  useEffect(() => {
    if (cuenta === null) return;
    if (cuenta === 0) {
      void capturar();
      return;
    }
    const id = window.setTimeout(() => setCuenta((c) => (c === null ? null : c - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [cuenta]);

  const capturar = async () => {
    try {
      const blob = await webcamRef.current!.capture();
      setDestello(true);
      window.setTimeout(() => setDestello(false), 380);
      setFoto(blob);
      setVistaPrevia(URL.createObjectURL(blob));
      setError(null);
    } catch (e) {
      console.error("Error al capturar:", e);
      setError("No se pudo tomar la foto. Inténtelo de nuevo.");
    } finally {
      setCuenta(null);
    }
  };

  const repetir = () => {
    setVistaPrevia("");
    setFoto(null);
  };

  const contando = cuenta !== null;

  return (
    <Escena
      titulo={foto ? "¿Quedó bien?" : contando ? "¡Sonrían!" : "Júntense para la foto"}
      subtitulo={
        foto
          ? nombre
            ? `Así quedarán en la escena ${nombre}`
            : "Así quedarán en su postal"
          : "Caben todos los que quieran. Miren a la cámara y no se tapen entre ustedes."
      }
      sinNieve
      className="nv-camara"
      pie={
        foto ? (
          <>
            <BotonAtras onClick={repetir}>Repetir</BotonAtras>
            <Boton onClick={() => onCapturar(foto)}>Crear mi postal</Boton>
          </>
        ) : (
          <>
            <BotonAtras onClick={onAtras} disabled={contando} />
            <Boton onClick={() => setCuenta(CUENTA)} disabled={contando}>
              Tomar foto
            </Boton>
          </>
        )
      }
    >
      <div className="nv-camara__marco">
        {vistaPrevia ? (
          <img src={vistaPrevia} alt="Foto tomada" className="nv-camara__captura" />
        ) : (
          <Webcam ref={webcamRef} />
        )}

        {/* El marco de la postal, encima: guía de dónde caen logo y texto. */}
        <img src={marco} alt="" className="nv-camara__guia" draggable={false} />

        {contando && cuenta! > 0 && (
          <span key={cuenta} className="nv-camara__cuenta" aria-live="assertive">
            {cuenta}
          </span>
        )}
        {destello && <span className="nv-camara__destello" aria-hidden="true" />}
      </div>

      {error && (
        <p className="nv-camara__error" role="alert">
          {error}
        </p>
      )}
    </Escena>
  );
};

export default Camara;
