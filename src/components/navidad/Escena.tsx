import type { ReactNode } from "react";
import "./Escena.scss";
import Nieve from "./Nieve";
import logo from "../../assets/navidad/claro-empresas.png";

interface EscenaProps {
  /** Línea en caligrafía sobre el titular ("Feliz Navidad"). */
  saludo?: string;
  titulo?: ReactNode;
  subtitulo?: ReactNode;
  children: ReactNode;
  /** Franja inferior con los controles. */
  pie?: ReactNode;
  /** Sin nieve: en la cámara distrae y ensucia la vista previa. */
  sinNieve?: boolean;
  className?: string;
}

/**
 * Armazón común de todas las pantallas del kiosco navideño.
 *
 * Capas, de atrás hacia delante: el ambiente (la gala dorada desenfocada), un
 * velo que oscurece los bordes, la nieve en vivo y, encima, el contenido.
 * El titular va dentro del cuerpo, no pegado a la cabecera, para que se centre
 * junto con el contenido como un solo bloque.
 */
const Escena = ({ saludo, titulo, subtitulo, children, pie, sinNieve, className }: EscenaProps) => (
  <div className={`escena${className ? ` ${className}` : ""}`}>
    <div className="escena__ambiente" aria-hidden="true" />
    {!sinNieve && <Nieve />}

    <header className="escena__cabecera">
      <img className="escena__logo" src={logo} alt="Claro empresas" />
    </header>

    <main className="escena__cuerpo">
      {(saludo || titulo || subtitulo) && (
        <div className="escena__encabezado">
          {saludo && <p className="escena__saludo">{saludo}</p>}
          {titulo && <h1 className="escena__titulo">{titulo}</h1>}
          {subtitulo && <p className="escena__subtitulo">{subtitulo}</p>}
        </div>
      )}
      <div className="escena__contenido">{children}</div>
    </main>

    {pie && <div className="escena__pie">{pie}</div>}
  </div>
);

export default Escena;
