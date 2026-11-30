import { QRCodeSVG } from "qrcode.react";
import "./TarjetaQr.scss";
import Icono from "./Icono";
import Sello from "./Sello";
import { enlaceDescarga } from "../../config/ranchera";

export type Subida =
  | { estado: "subiendo" }
  | { estado: "lista"; id: string }
  | { estado: "error"; mensaje: string };

interface TarjetaQrProps {
  subida: Subida;
  onReintentar: () => void;
}

/**
 * La tarjeta del QR: un papel crema con borde de sello y una etiqueta roja
 * de "¡Escanéame!". Mientras la foto sube muestra una espera; si falla,
 * ofrece reintentar sin perder la foto.
 *
 * El código apunta a la página de descarga (/f/<id>), no al JPEG: en el
 * celular eso da un botón de "Guardar foto" en vez de una imagen suelta.
 */
const TarjetaQr = ({ subida, onReintentar }: TarjetaQrProps) => (
  <div className={`rk-qr rk-qr--${subida.estado}`}>
    <div className="rk-qr__papel">
      <div className="rk-qr__codigo">
        {subida.estado === "lista" && (
          <QRCodeSVG
            value={enlaceDescarga(subida.id)}
            className="rk-qr__svg"
            level="M"
            marginSize={2}
            bgColor="#FFFDF5"
            fgColor="#1d0f03"
            title="Código para descargar tu foto"
          />
        )}

        {subida.estado === "subiendo" && (
          <div className="rk-qr__espera" role="status">
            <Icono nombre="herradura" className="rk-qr__herradura" />
            <span>Preparando tu foto…</span>
          </div>
        )}

        {subida.estado === "error" && (
          <div className="rk-qr__error" role="alert">
            <strong>No pudimos guardar tu foto</strong>
            <span>{subida.mensaje}</span>
            <Sello icono="repetir" onClick={onReintentar} className="rk-qr__reintentar">
              Reintentar
            </Sello>
          </div>
        )}
      </div>
    </div>
    {subida.estado === "lista" && <span className="rk-qr__etiqueta">¡Escanéame!</span>}
  </div>
);

export default TarjetaQr;
