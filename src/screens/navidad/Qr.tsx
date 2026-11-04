import { QRCodeSVG } from "qrcode.react";
import "./Qr.scss";
import Escena from "../../components/navidad/Escena";
import { Boton, BotonAtras } from "../../components/navidad/Boton";
import { Mono } from "../../components/navidad/Adornos";

interface QrProps {
  imageUrl: string;
  onAtras: () => void;
  onTerminar: () => void;
}

/**
 * Pantalla 5 — el QR de descarga.
 *
 * Apunta a la URL pública de la postal en Storage: se abre con la cámara del
 * celular y se guarda desde el navegador. Si salieron varias personas, cada
 * una puede escanearlo.
 */
const Qr = ({ imageUrl, onAtras, onTerminar }: QrProps) => (
  <Escena
    saludo="Felices fiestas"
    titulo={
      <>
        Lleve su <em>postal</em>
      </>
    }
    subtitulo="Escanee el código con la cámara de su celular. Todos los que salieron en la foto pueden hacerlo."
    className="nv-qr"
    pie={
      <>
        <BotonAtras onClick={onAtras}>Ver postal</BotonAtras>
        <Boton onClick={onTerminar}>Terminar</Boton>
      </>
    }
  >
    <div className="nv-qr__caja">
      {/* La postal, envuelta para regalo. El moño queda fuera del código, en el borde. */}
      <Mono className="nv-qr__mono" />
      <QRCodeSVG
        value={imageUrl}
        className="nv-qr__codigo"
        level="M"
        marginSize={1}
        bgColor="#FFFFFF"
        fgColor="#0b0d14"
      />
    </div>
  </Escena>
);

export default Qr;
