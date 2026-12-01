import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { QRCodeSVG } from "qrcode.react";
import "./AvisoDatos.scss";
import Icono from "./Icono";
import Sello from "./Sello";
import { AUTORIZACION, POLITICA_URL } from "../../config/habeasData";
import { ESPERA_AVISO_MS, ESPERA_RECHAZO_MS } from "../../config/ranchera";

/**
 * "falta": quisieron la foto sin haber aceptado → aceptar arranca la cuenta.
 * "leer":  tocaron "Leer autorización" → aceptar solo marca la casilla.
 */
export type ModoAviso = "falta" | "leer";

interface AvisoDatosProps {
  modo: ModoAviso;
  aceptado: boolean;
  onAceptar: () => void;
  onCerrar: () => void;
}

/**
 * El aviso de Habeas Data: una tarjeta de papel crema sobre la pantalla en
 * penumbra, con la autorización completa y el QR de la política. Si no
 * aceptan, en vez de un error sale un "¡Sin problema!" amable y la pantalla
 * vuelve sola a la cámara, sin foto.
 */
const AvisoDatos = ({ modo, aceptado, onAceptar, onCerrar }: AvisoDatosProps) => {
  const [rechazado, setRechazado] = useState(false);

  // Nadie lo atiende: se cierra solo. Tras el "no", dura menos.
  useEffect(() => {
    const id = window.setTimeout(onCerrar, rechazado ? ESPERA_RECHAZO_MS : ESPERA_AVISO_MS);
    return () => window.clearTimeout(id);
  }, [rechazado, onCerrar]);

  useEffect(() => {
    const alTeclado = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", alTeclado);
    return () => window.removeEventListener("keydown", alTeclado);
  }, [onCerrar]);

  return createPortal(
    <div className="rk-aviso" role="dialog" aria-modal="true" aria-labelledby="rk-aviso-titulo">
      <button type="button" className="rk-aviso__penumbra" onClick={onCerrar} aria-label="Cerrar" tabIndex={-1} />

      <div className={`rk-aviso__tarjeta${rechazado ? " rk-aviso__tarjeta--rechazo" : ""}`} key={String(rechazado)}>
        <div className="rk-aviso__papel">
          <span className="rk-aviso__mantel" aria-hidden="true" />
          <span className={`rk-aviso__insignia${rechazado ? " rk-aviso__insignia--corazon" : ""}`} aria-hidden="true">
            <Icono nombre={rechazado ? "corazon" : "escudo"} />
          </span>

          {rechazado ? (
            <div className="rk-aviso__rechazo">
              <h2 id="rk-aviso-titulo" className="rk-aviso__titulo">
                ¡Sin problema!
              </h2>
              <p className="rk-aviso__lead">Sin tu autorización no tomamos la foto ni guardamos nada.</p>
              <p className="rk-aviso__nota">Si cambias de opinión, aquí te esperamos con el marco listo.</p>
              <Sello variante="cafe" onClick={onCerrar} cuentaAtrasMs={ESPERA_RECHAZO_MS}>
                Entendido
              </Sello>
            </div>
          ) : (
            <>
              <p className="rk-aviso__kicker">
                <Icono nombre="estrella" />
                Habeas Data
                <Icono nombre="estrella" />
              </p>
              <h2 id="rk-aviso-titulo" className="rk-aviso__titulo">
                {modo === "falta" ? "¡Antes de la foto!" : "Tu foto, en buenas manos"}
              </h2>
              <p className="rk-aviso__lead">
                {modo === "falta"
                  ? "Para tomarla necesitamos tu autorización. Léela y toca «Acepto»."
                  : "Así cuidamos tu imagen y tus datos."}
              </p>

              <div className="rk-aviso__cuerpo">
                <div className="rk-aviso__legal">
                  <h3>Autorización para el tratamiento de datos personales</h3>
                  {AUTORIZACION.map((parrafo, i) => (
                    <p key={i}>
                      {parrafo.map((trozo, j) =>
                        typeof trozo === "string" ? trozo : <strong key={j}>{trozo.fuerte}</strong>,
                      )}
                    </p>
                  ))}
                </div>

                <figure className="rk-aviso__politica">
                  <div className="rk-aviso__qr">
                    <QRCodeSVG value={POLITICA_URL} level="M" bgColor="#FFFDF5" fgColor="#1d0f03" marginSize={1} />
                  </div>
                  <figcaption>
                    <Icono nombre="celular" />
                    Escanea y lee la política completa
                  </figcaption>
                </figure>
              </div>

              <div className="rk-aviso__botones">
                {modo === "falta" ? (
                  <Sello variante="cafe" onClick={() => setRechazado(true)}>
                    No acepto
                  </Sello>
                ) : (
                  <Sello variante="cafe" onClick={onCerrar}>
                    Cerrar
                  </Sello>
                )}
                {(modo === "falta" || !aceptado) && (
                  <Sello icono="check" onClick={onAceptar}>
                    {modo === "falta" ? "Acepto · ¡a la foto!" : "Acepto"}
                  </Sello>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default AvisoDatos;
