import type { ReactNode } from "react";
import "./Escena.scss";
import logo from "../../assets/navidad/claro-empresas.png";

interface EscenaProps {
  /** Línea en itálica dorada sobre el titular ("Feliz Navidad"), con su filete. */
  saludo?: string;
  titulo?: ReactNode;
  subtitulo?: ReactNode;
  children: ReactNode;
  /** Franja inferior con los controles. */
  pie?: ReactNode;
  className?: string;
}

/**
 * Armazón común de todas las pantallas del kiosco navideño.
 *
 * Es transparente: el ambiente, el polvo de oro, la cortina de luces y el marco
 * viven en FondoNavideno, una capa que App monta una sola vez detrás de todo. Aquí solo
 * va el contenido de cada pantalla, que entra con un fundido suave.
 *
 * El titular va dentro del cuerpo, no pegado a la cabecera, para que se centre
 * junto con el contenido como un solo bloque.
 */
const Escena = ({ saludo, titulo, subtitulo, children, pie, className }: EscenaProps) => (
  <div className={`escena${className ? ` ${className}` : ""}`}>
    <header className="escena__cabecera">
      <img className="escena__logo" src={logo} alt="Claro empresas" />
    </header>

    <main className="escena__cuerpo">
      {(saludo || titulo || subtitulo) && (
        <div className="escena__encabezado">
          {saludo && (
            <>
              <p className="escena__saludo">{saludo}</p>
              <span className="escena__filete" aria-hidden="true" />
            </>
          )}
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
