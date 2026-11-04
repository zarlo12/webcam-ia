import { useState } from "react";
import type { ChangeEvent, FormEvent, ReactNode } from "react";
import "./Registro.scss";
import Escena from "../../components/navidad/Escena";
import { Boton } from "../../components/navidad/Boton";
import { Acebo } from "../../components/navidad/Adornos";

export interface RegistroData {
  nombre: string;
  celular: string;
  correo: string;
  empresa: string;
}

interface RegistroProps {
  onSubmit: (data: RegistroData) => void;
}

type Clave = keyof RegistroData;

interface Campo {
  clave: Clave;
  etiqueta: string;
  placeholder: string;
  type: string;
  inputMode?: "text" | "tel" | "email";
  autoComplete: string;
  maxLength: number;
  icono: ReactNode;
  /** Normaliza mientras se escribe (p. ej. solo dígitos en el celular). */
  limpiar?: (v: string) => string;
  validar: (v: string) => string | null;
}

const icono = (d: string) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

const CAMPOS: Campo[] = [
  {
    clave: "nombre",
    etiqueta: "Nombre",
    placeholder: "Su nombre y apellido",
    type: "text",
    autoComplete: "name",
    maxLength: 60,
    icono: icono("M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"),
    validar: (v) => (v.trim().length < 3 ? "Escriba su nombre" : null),
  },
  {
    clave: "celular",
    etiqueta: "Celular",
    placeholder: "3001234567",
    type: "tel",
    inputMode: "tel",
    autoComplete: "tel",
    maxLength: 15,
    icono: icono("M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2"),
    limpiar: (v) => v.replace(/\D/g, ""),
    validar: (v) => (/^\d{7,15}$/.test(v) ? null : "Escriba un celular válido"),
  },
  {
    clave: "correo",
    etiqueta: "Correo",
    placeholder: "nombre@empresa.com",
    type: "email",
    inputMode: "email",
    autoComplete: "email",
    maxLength: 120,
    icono: icono("M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 6l-10 7L2 6"),
    validar: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? null : "Escriba un correo válido"),
  },
  {
    clave: "empresa",
    etiqueta: "Empresa",
    placeholder: "Nombre de su empresa",
    type: "text",
    autoComplete: "organization",
    maxLength: 80,
    icono: icono("M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6M9 10h.01M15 10h.01"),
    validar: (v) => (v.trim().length < 2 ? "Escriba el nombre de su empresa" : null),
  },
];

const VACIO: RegistroData = { nombre: "", celular: "", correo: "", empresa: "" };

/** Pantalla 1 — registro: nombre, celular, correo y empresa. */
const Registro = ({ onSubmit }: RegistroProps) => {
  const [datos, setDatos] = useState<RegistroData>(VACIO);
  const [errores, setErrores] = useState<Partial<Record<Clave, string>>>({});

  const cambiar = (campo: Campo) => (e: ChangeEvent<HTMLInputElement>) => {
    const valor = campo.limpiar ? campo.limpiar(e.target.value) : e.target.value;
    setDatos((prev) => ({ ...prev, [campo.clave]: valor }));
    if (errores[campo.clave]) setErrores((prev) => ({ ...prev, [campo.clave]: undefined }));
  };

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const nuevos: Partial<Record<Clave, string>> = {};
    for (const campo of CAMPOS) {
      const error = campo.validar(datos[campo.clave]);
      if (error) nuevos[campo.clave] = error;
    }
    setErrores(nuevos);
    if (Object.keys(nuevos).length) return;

    onSubmit({
      nombre: datos.nombre.trim(),
      celular: datos.celular,
      correo: datos.correo.trim().toLowerCase(),
      empresa: datos.empresa.trim(),
    });
  };

  return (
    <Escena
      saludo="Feliz Navidad"
      titulo={
        <>
          Su <em>postal</em> navideña
        </>
      }
      subtitulo="Déjenos sus datos y tómese una foto con su equipo"
      className="nv-registro"
    >
      <form className="nv-registro__form" onSubmit={enviar} noValidate>
        <Acebo className="nv-registro__acebo" />
        {CAMPOS.map((campo, i) => (
          <label
            key={campo.clave}
            className={`nv-campo${errores[campo.clave] ? " nv-campo--error" : ""}`}
          >
            <span className="nv-campo__etiqueta">{campo.etiqueta}</span>
            <span className="nv-campo__caja">
              <span className="nv-campo__icono" aria-hidden="true">
                {campo.icono}
              </span>
              <input
                type={campo.type}
                inputMode={campo.inputMode}
                autoComplete={campo.autoComplete}
                maxLength={campo.maxLength}
                placeholder={campo.placeholder}
                value={datos[campo.clave]}
                onChange={cambiar(campo)}
                autoFocus={i === 0}
                aria-invalid={!!errores[campo.clave]}
              />
            </span>
            <span className="nv-campo__error" role={errores[campo.clave] ? "alert" : undefined}>
              {errores[campo.clave]}
            </span>
          </label>
        ))}

        <Boton type="submit" className="nv-registro__enviar">
          Continuar
        </Boton>
      </form>
    </Escena>
  );
};

export default Registro;
