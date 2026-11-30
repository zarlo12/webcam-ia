import { lazy, Suspense } from "react";
import { ID_VALIDO } from "./config/ranchera";

/**
 * Ranchera · Foto con marco
 *
 * Un mismo sitio, dos caras:
 *   /           el kiosco (cámara → marco → QR)
 *   /f/<id>     la página del celular para guardar la foto
 *
 * Se cargan por separado: quien escanea el QR baja solo la página de
 * descarga, no la cámara ni las animaciones del kiosco.
 */
const Kiosko = lazy(() => import("./screens/ranchera/Kiosko"));
const Descarga = lazy(() => import("./screens/ranchera/Descarga"));

const idDeLaRuta = () => {
  const id = window.location.pathname.match(/^\/f\/([^/]+)\/?$/)?.[1]?.toLowerCase();
  return id && ID_VALIDO.test(id) ? id : null;
};

function App() {
  const enDescarga = window.location.pathname.startsWith("/f/");
  const id = idDeLaRuta();

  return (
    <Suspense fallback={null}>
      {enDescarga ? <Descarga id={id} /> : <Kiosko />}
    </Suspense>
  );
}

export default App;
