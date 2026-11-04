import "./FondoNavideno.scss";
import Particulas from "./Particulas";
import Guirnalda from "./Guirnalda";
import Esferas from "./Esferas";

/**
 * Capa navideña común a TODAS las pantallas: el ambiente de gala, las
 * partículas, la guirnalda de luces y las esferas colgantes.
 *
 * Se monta una sola vez en App, detrás de las pantallas, y no por pantalla:
 * así la nieve y las luces siguen su curso al cambiar de paso en vez de
 * reiniciarse, y la Navidad se siente también en la cámara.
 */
const FondoNavideno = () => (
  <div className="nv-fondo" aria-hidden="true">
    <div className="nv-fondo__ambiente" />
    <Particulas />
    <Guirnalda />
    <Esferas />
  </div>
);

export default FondoNavideno;
