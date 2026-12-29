/** Reglas de las fotos de producto (sin disco ni base de datos). */

export const MAX_BYTES = 4 * 1024 * 1024; // 4 MB por foto (el navegador la reduce antes de subirla)
export const MAX_IMAGENES = 8; // por perfume

export type FormatoImagen = "jpeg" | "png" | "webp";

/** Detecta el formato por los primeros bytes del archivo. La extensión y el tipo que diga el navegador NO sirven: se pueden falsear. */
export function detectarFormato(b: Uint8Array): FormatoImagen | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => b[i] === v)) return "png";
  if (
    b.length >= 12 &&
    [0x52, 0x49, 0x46, 0x46].every((v, i) => b[i] === v) && // "RIFF"
    [0x57, 0x45, 0x42, 0x50].every((v, i) => b[8 + i] === v) // "WEBP"
  ) {
    return "webp";
  }
  return null;
}

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
export const ARCHIVO_IMAGEN = new RegExp(`^${UUID}\\.webp$`);
const URL_IMAGEN = new RegExp(`^/media/productos/(\\d{1,9})/(${UUID}\\.webp)$`);

export function urlImagen(productoId: number, archivo: string): string {
  return `/media/productos/${productoId}/${archivo}`;
}

/** Devuelve el perfume y el nombre de archivo si la URL es EXACTAMENTE una de las nuestras (evita rutas raras como ../). */
export function parsearUrlImagen(url: string): { productoId: number; archivo: string } | null {
  const m = URL_IMAGEN.exec(url);
  return m ? { productoId: Number(m[1]), archivo: m[2] } : null;
}