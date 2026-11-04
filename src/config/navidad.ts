import vista1 from "../assets/navidad/diseno-1.jpg";
import vista2 from "../assets/navidad/diseno-2.jpg";
import vista3 from "../assets/navidad/diseno-3.jpg";
import marco1 from "../assets/navidad/marco-1.png";
import marco2 from "../assets/navidad/marco-2.png";
import marco3 from "../assets/navidad/marco-3.png";

/**
 * Las tres escenas navideñas, del lado del kiosco.
 *
 * Son FIJAS: los fondos se generaron una sola vez y viven en el backend. Aquí
 * solo están las vistas previas (la postal real con un grupo de muestra) y el
 * marco, que la cámara pinta sobre el video para que cada quien se acomode.
 *
 * El `id` es lo único que viaja al backend, que es dueño del fondo y del marco
 * en alta, así que no se pueden desincronizar.
 */

export type DisenoId = 1 | 2 | 3;

export interface Diseno {
  id: DisenoId;
  nombre: string;
  descripcion: string;
  vista: string;
  marco: string;
}

export const DISENOS: Diseno[] = [
  {
    id: 1,
    nombre: "Gala Dorada",
    descripcion: "Una cortina de luces doradas entre dos árboles de gala",
    vista: vista1,
    marco: marco1,
  },
  {
    id: 2,
    nombre: "Rojo Claro",
    descripcion: "Esferas brillantes y un árbol de luz, en el rojo de la marca",
    vista: vista2,
    marco: marco2,
  },
  {
    id: 3,
    nombre: "Invierno Mágico",
    descripcion: "Un sendero nevado iluminado por faroles",
    vista: vista3,
    marco: marco3,
  },
];

export const getDiseno = (id: DisenoId): Diseno => DISENOS.find((d) => d.id === id) ?? DISENOS[0];

/** Proporción de la postal (1080×1350). La cámara captura igual. */
export const POSTAL_RATIO = 4 / 5;
