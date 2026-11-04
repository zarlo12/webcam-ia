import { useCallback, useState } from "react";
import Swal from "sweetalert2";
import { BotonPantallaCompleta } from "./components/navidad/Boton";
import FondoNavideno from "./components/navidad/FondoNavideno";
import Registro, { type RegistroData } from "./screens/navidad/Registro";
import Disenos from "./screens/navidad/Disenos";
import Camara from "./screens/navidad/Camara";
import Generando from "./screens/navidad/Generando";
import Resultado from "./screens/navidad/Resultado";
import Qr from "./screens/navidad/Qr";
import navidadService from "./services/navidadService";
import type { DisenoId } from "./config/navidad";

/**
 * Claro empresas · Postal navideña
 *
 * Flujo del kiosco:
 *
 *   registro → diseños → cámara → generando → resultado → qr
 *      ↑          ↓          ↓                    ↓         ↓
 *      └──────────┴──────────┘                    └─────────┴──→ registro
 *
 * El paso es el único estado que manda: cada pantalla recibe lo que necesita
 * y avisa qué pasó, sin conocer a las demás.
 */

type Paso = "registro" | "disenos" | "camara" | "generando" | "resultado" | "qr";

const ALERTA = {
  confirmButtonColor: "#E30613",
  background: "#10121a",
  color: "#fbf6ea",
} as const;

function App() {
  const [paso, setPaso] = useState<Paso>("registro");
  const [registro, setRegistro] = useState<RegistroData | null>(null);
  const [diseno, setDiseno] = useState<DisenoId | null>(null);
  const [imageUrl, setImageUrl] = useState("");

  const reiniciar = useCallback(() => {
    setRegistro(null);
    setDiseno(null);
    setImageUrl("");
    setPaso("registro");
  }, []);

  const generar = useCallback(
    async (foto: Blob) => {
      if (!diseno) return;

      setPaso("generando");
      const resultado = await navidadService.generate(foto, diseno, registro);

      if (resultado.success && resultado.imageUrl) {
        setImageUrl(resultado.imageUrl);
        setPaso("resultado");
        return;
      }

      // Se vuelve a la cámara: el registro y la escena siguen siendo válidos,
      // así que solo hay que repetir la foto.
      setPaso("camara");
      await Swal.fire({
        ...ALERTA,
        icon: resultado.codigo === "SIN_PERSONAS" ? "info" : "error",
        title:
          resultado.codigo === "SIN_PERSONAS" ? "No vimos a nadie en la foto" : "No pudimos crear su postal",
        text: resultado.error || "Inténtelo de nuevo.",
        confirmButtonText: "Tomar otra foto",
      });
    },
    [diseno, registro],
  );

  return (
    <>
      {/* Detrás de todo y fuera del cambio de pasos: la nieve, las luces y la
          guirnalda siguen su curso en vez de reiniciarse en cada pantalla. */}
      <FondoNavideno />
      {paso !== "generando" && <BotonPantallaCompleta />}

      {paso === "registro" && (
        <Registro
          onSubmit={(data) => {
            setRegistro(data);
            setPaso("disenos");
          }}
        />
      )}

      {paso === "disenos" && (
        <Disenos
          onElegir={(elegido) => {
            setDiseno(elegido);
            setPaso("camara");
          }}
          onAtras={() => setPaso("registro")}
        />
      )}

      {paso === "camara" && diseno && (
        <Camara diseno={diseno} onCapturar={generar} onAtras={() => setPaso("disenos")} />
      )}

      {paso === "generando" && <Generando />}

      {paso === "resultado" && (
        <Resultado
          imageUrl={imageUrl}
          onSiguiente={() => setPaso("qr")}
          onOtraFoto={() => setPaso("camara")}
        />
      )}

      {paso === "qr" && (
        <Qr imageUrl={imageUrl} onAtras={() => setPaso("resultado")} onTerminar={reiniciar} />
      )}
    </>
  );
}

export default App;
