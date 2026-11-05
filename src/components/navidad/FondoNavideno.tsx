import "./FondoNavideno.scss";
import Particulas from "./Particulas";
import CortinaLuces from "./CortinaLuces";

/**
 * Capa navideña común a TODAS las pantallas: el ambiente de gala, el polvo de
 * oro, la cortina de micro-luces y el filete dorado que enmarca la pantalla.
 *
 * Se monta una sola vez en App, detrás de las pantallas, y no por pantalla:
 * así las luces siguen su curso al cambiar de paso en vez de reiniciarse, y la
 * Navidad se siente también en la cámara.
 */
const FondoNavideno = () => (
  <div className="nv-fondo" aria-hidden="true">
    <div className="nv-fondo__ambiente" />
    <Particulas />
    <CortinaLuces />
    <div className="nv-fondo__marco" />
  </div>
);

export default FondoNavideno;
