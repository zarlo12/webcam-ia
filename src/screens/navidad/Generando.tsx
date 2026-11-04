import { useEffect, useState } from "react";
import "./Generando.scss";
import Escena from "../../components/navidad/Escena";

const MENSAJES = [
  "Recortando con cuidado a cada persona",
  "Llevándolos a la escena navideña",
  "Encendiendo las luces",
  "Agregando la magia",
];

/** La postal tarda unos segundos: los mensajes cambian a ese ritmo. */
const CADA_MS = 1800;

/** Pantalla de espera. */
const Generando = () => {
  const [paso, setPaso] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setPaso((p) => Math.min(p + 1, MENSAJES.length - 1)), CADA_MS);
    return () => window.clearInterval(id);
  }, []);

  return (
    <Escena saludo="Un momento" titulo={<>Creando su <em>postal</em></>} className="nv-generando">
      <div className="nv-adorno" aria-hidden="true">
        <span className="nv-adorno__anillo nv-adorno__anillo--1" />
        <span className="nv-adorno__anillo nv-adorno__anillo--2" />
        {/* Destellos en órbita: tres velocidades, para que nunca se alineen. */}
        <span className="nv-adorno__orbita nv-adorno__orbita--1"><i /></span>
        <span className="nv-adorno__orbita nv-adorno__orbita--2"><i /></span>
        <span className="nv-adorno__orbita nv-adorno__orbita--3"><i /></span>
        <svg className="nv-adorno__estrella" viewBox="0 0 100 100">
          <path d="M50 4 L58 42 L96 50 L58 58 L50 96 L42 58 L4 50 L42 42 Z" />
        </svg>
      </div>

      <p className="nv-generando__mensaje" key={paso} role="status">
        {MENSAJES[paso]}
      </p>
    </Escena>
  );
};

export default Generando;
