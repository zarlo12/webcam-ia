import type { ButtonHTMLAttributes, CSSProperties } from "react";
import "./Sello.scss";
import Icono, { type NombreIcono } from "./Icono";

interface SelloProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: "rojo" | "crema" | "cafe";
  icono?: NombreIcono;
  /**
   * Si se da, la cara del botón se va vaciando en ese tiempo: avisa que la
   * pantalla volverá sola al inicio. El llamador es dueño del temporizador.
   */
  cuentaAtrasMs?: number;
}

/**
 * Botón de "sello": un brochazo de tinta roja (o crema) con canto grueso,
 * como los botones de ranchera.com.co. Se hunde al tocarlo.
 */
const Sello = ({
  variante = "rojo",
  icono,
  cuentaAtrasMs,
  className,
  children,
  type = "button",
  ...props
}: SelloProps) => (
  <button type={type} className={`rk-sello rk-sello--${variante}${className ? ` ${className}` : ""}`} {...props}>
    <span className="rk-sello__cara">
      {cuentaAtrasMs !== undefined && (
        <span
          className="rk-sello__vaciado"
          style={{ "--duracion": `${cuentaAtrasMs}ms` } as CSSProperties}
          aria-hidden="true"
        />
      )}
      {icono && <Icono nombre={icono} className="rk-sello__icono" />}
      <span className="rk-sello__texto">{children}</span>
    </span>
  </button>
);

export default Sello;
