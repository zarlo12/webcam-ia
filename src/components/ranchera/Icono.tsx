import type { SVGProps } from "react";

/**
 * Íconos de línea gruesa, dibujados aquí para no depender de una librería ni
 * de internet en el kiosco. Heredan el color del texto.
 */
const TRAZOS = {
  camara: (
    <>
      <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.5-2.2h5.6L16.3 7h2.2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" />
      <circle cx="12" cy="12.8" r="3.4" />
    </>
  ),
  repetir: (
    <>
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" />
      <path d="M4.5 4.5v4h4" />
    </>
  ),
  check: <path d="M4.5 12.5l4.8 4.8L19.5 7" />,
  celular: (
    <>
      <rect x="6.5" y="2.8" width="11" height="18.4" rx="2.2" />
      <path d="M10.5 17.8h3" />
    </>
  ),
  qr: (
    <>
      <rect x="4" y="4" width="6" height="6" rx="1" />
      <rect x="14" y="4" width="6" height="6" rx="1" />
      <rect x="4" y="14" width="6" height="6" rx="1" />
      <path d="M14 14h2.5v2.5H14zM17.5 17.5H20V20h-2.5zM14 19.5h1M19.5 14v1" />
    </>
  ),
  guardar: (
    <>
      <path d="M12 4v11" />
      <path d="M7.5 10.5L12 15l4.5-4.5" />
      <path d="M4.5 16.5v2a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-2" />
    </>
  ),
  flechaArriba: (
    <>
      <path d="M12 20V5" />
      <path d="M5.5 11.5L12 5l6.5 6.5" />
    </>
  ),
  pantallaCompleta: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  girarCamara: (
    <>
      <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.5-2.2h5.6L16.3 7h2.2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" />
      <path d="M9 12.4a3 3 0 0 1 5.4-1.8M14.6 9.2v1.6H13" />
      <path d="M15 13.6a3 3 0 0 1-5.4 1.8M9.4 16.8v-1.6H11" />
    </>
  ),
  escudo: (
    <>
      <path d="M12 3l7 2.8v5.5c0 4.3-2.9 7.9-7 9.7-4.1-1.8-7-5.4-7-9.7V5.8z" />
      <path d="M8.8 12.1l2.2 2.2 4.3-4.5" />
    </>
  ),
} as const;

/** Rellenos (no trazos): estrella y herradura, los adornos del sitio de Ranchera. */
const RELLENOS = {
  estrella: <path d="M12 2.8l2.7 5.9 6.4.7-4.8 4.3 1.4 6.3L12 16.8 6.3 20l1.4-6.3-4.8-4.3 6.4-.7z" />,
  corazon: <path d="M12 20.6s-8-4.8-8-10.6A4.4 4.4 0 0 1 12 7.4 4.4 4.4 0 0 1 20 10c0 5.8-8 10.6-8 10.6z" />,
  herradura: (
    <path
      fillRule="evenodd"
      d="M3.4 3h5.2l.4 8.4a3 3 0 0 0 6 0l.4-8.4h5.2l-.6 9a8 8 0 0 1-16 0zM6.2 4.8a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5zm11.6 0a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5zM6.4 8.6a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5zm11.2 0a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5zM7.4 12.6a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5zm9.2 0a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5z"
    />
  ),
} as const;

export type NombreIcono = keyof typeof TRAZOS | keyof typeof RELLENOS;

interface IconoProps extends SVGProps<SVGSVGElement> {
  nombre: NombreIcono;
}

const Icono = ({ nombre, className, ...props }: IconoProps) => {
  const relleno = nombre in RELLENOS;
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`rk-icono${className ? ` ${className}` : ""}`}
      fill={relleno ? "currentColor" : "none"}
      stroke={relleno ? "none" : "currentColor"}
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {relleno ? RELLENOS[nombre as keyof typeof RELLENOS] : TRAZOS[nombre as keyof typeof TRAZOS]}
    </svg>
  );
};

export default Icono;
