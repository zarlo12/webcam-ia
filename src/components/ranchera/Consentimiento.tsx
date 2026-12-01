import "./Consentimiento.scss";
import Icono from "./Icono";
import { CASILLA } from "../../config/habeasData";

interface ConsentimientoProps {
  aceptado: boolean;
  /** Durante la cuenta regresiva ya no se puede cambiar. */
  bloqueado?: boolean;
  /**
   * Sube cada vez que alguien quiso la foto sin aceptar y cerró el aviso: la
   * casilla se sacude y brilla para que se vea dónde se acepta.
   */
  llamado: number;
  onCambiar: (aceptado: boolean) => void;
  onLeer: () => void;
}

/**
 * La casilla de Habeas Data, junto al botón de la foto: se ve desde el
 * principio, se marca con un toque, y la autorización completa está a un
 * toque más en "Leer autorización".
 */
const Consentimiento = ({ aceptado, bloqueado = false, llamado, onCambiar, onLeer }: ConsentimientoProps) => (
  <div
    key={llamado}
    className={`rk-datos${aceptado ? " rk-datos--ok" : ""}${llamado > 0 && !aceptado ? " rk-datos--llamado" : ""}`}
  >
    <button
      type="button"
      role="checkbox"
      aria-checked={aceptado}
      className="rk-datos__casilla"
      onClick={() => onCambiar(!aceptado)}
      disabled={bloqueado}
    >
      <span className="rk-datos__caja">
        <Icono nombre="check" className="rk-datos__check" />
      </span>
      <span className="rk-datos__texto">
        {CASILLA}
        <small>Habeas Data · Ley 1581 de 2012</small>
      </span>
    </button>
    <button type="button" className="rk-datos__leer" onClick={onLeer} disabled={bloqueado}>
      <Icono nombre="escudo" />
      Leer autorización
    </button>
  </div>
);

export default Consentimiento;
