import "./Resultado.scss";
import Escena from "../../components/navidad/Escena";
import { Boton, BotonAtras } from "../../components/navidad/Boton";
import Celebracion from "../../components/navidad/Celebracion";

interface ResultadoProps {
  imageUrl: string;
  onSiguiente: () => void;
  onOtraFoto: () => void;
}

/**
 * Pantalla 4 — la postal terminada.
 *
 * Se muestra tal cual la devolvió el servidor: es exactamente lo que se
 * descarga por QR. Entra con un destello que cruza la postal, como al
 * sacarla de un sobre.
 */
const Resultado = ({ imageUrl, onSiguiente, onOtraFoto }: ResultadoProps) => (
  <Escena
    titulo={
      <>
        ¡Su postal está <em>lista!</em>
      </>
    }
    className="nv-resultado"
    pie={
      <>
        <BotonAtras onClick={onOtraFoto}>Otra foto</BotonAtras>
        <Boton onClick={onSiguiente}>Descargar</Boton>
      </>
    }
  >
    {/* La postal sale con una lluvia de oro: es el momento que la gente fotografía. */}
    <Celebracion />
    <div className="nv-resultado__postal">
      <img src={imageUrl} alt="Su postal navideña" />
      <span className="nv-resultado__brillo" aria-hidden="true" />
    </div>
  </Escena>
);

export default Resultado;
