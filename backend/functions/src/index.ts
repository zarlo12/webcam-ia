import * as dotenv from "dotenv";

// Load environment variables
dotenv.config();

import { setGlobalOptions } from "firebase-functions/v2";

// Configure global options
setGlobalOptions({
  maxInstances: 10,
  region: "us-central1",
});

// Ranchera · Foto con marco (sin IA, sin registro)
export {
  rancheraSubirFoto,
  rancheraFoto,
  rancheraHealthCheck,
} from "./controllers/rancheraController";

// Claro empresas · Postal navideña
export {
  generateNavidadImage,
  navidadHealthCheck,
  listNavidadParticipantes,
} from "./controllers/navidadController";

// Claro media · DATA TECH — "15 minutos"
export {
  generateDatatechImage,
  datatechHealthCheck,
  listDatatechParticipantes,
} from "./controllers/datatechController";

// Claro Tech Summit 2026 · Soluciones Digitales
export {
  generateSummitImage,
  summitHealthCheck,
  getSummitStatus,
  listSummitParticipantes,
} from "./controllers/summitController";

// Campaña Claro · "Antioquia nos enseña a llegar lejos" (Feria de las Flores)
export {
  generateFeriaImage,
  feriaHealthCheck,
  getFeriaStatus,
} from "./controllers/feriaController";

// Export the CIRCUS functions (project-specific)
export {
  generateCircusImage,
  circusHealthCheck,
  getCircusStatus,
} from "./controllers/circusController";

// Export the general functions (for other projects)
export {
  generateAIImage,
  getProcessingStatus,
  healthCheck,
  sendToVTEX,
} from "./controllers/imageController";

// Legacy endpoint for backwards compatibility (if needed)
export { generateAIImage as processWebcamImage } from "./controllers/imageController";
