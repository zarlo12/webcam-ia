import "./Fondo.scss";
import Brasas from "./Brasas";

/**
 * Fondo del kiosco: café casi negro con el resplandor de una parrilla abajo,
 * chispas que suben, grano de película y un mantel de cuadros con el mismo
 * borde festoneado del marco. Todo cálido y oscuro para que la foto, que es
 * crema y roja, sea lo que más brille.
 */
const Fondo = () => (
  <div className="rk-fondo" aria-hidden="true">
    <div className="rk-fondo__luz" />
    <Brasas />
    <div className="rk-fondo__grano" />
    <div className="rk-fondo__mantel" />
  </div>
);

export default Fondo;
