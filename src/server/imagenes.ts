/**
 * Fotos de producto en el disco del servidor (carpeta `uploads/productos`, FUERA de `public`).
 *
 * Por qué no `public/`: Next solo sirve los archivos de `public` que existían cuando se hizo el build;
 * una foto subida después no se vería en producción. Aquí se sirven con /media/productos/... (ver route.ts).
 *
 * Si algún día migras a Cloudflare R2/S3, solo cambian las 3 funciones de este archivo.
 */
import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { ARCHIVO_IMAGEN, parsearUrlImagen, urlImagen } from "@/lib/imagen-validacion";

const RAIZ = path.join(process.cwd(), "uploads", "productos");

function rutaArchivo(productoId: number, archivo: string): string | null {
  if (!Number.isInteger(productoId) || productoId <= 0 || !ARCHIVO_IMAGEN.test(archivo)) return null;
  return path.join(RAIZ, String(productoId), archivo);
}

/**
 * Re-codifica la foto: la convierte a WebP, corrige la orientación, limita el tamaño y elimina
 * metadatos (ubicación GPS, cámara). Si el archivo no es una imagen válida, lanza un error.
 */
export async function procesarImagen(bytes: Uint8Array): Promise<Buffer> {
  return sharp(bytes, { limitInputPixels: 50_000_000, failOn: "error" })
    .rotate()
    .resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 90 })
    .toBuffer();
}

/** Guarda la foto ya procesada y devuelve su URL pública. */
export async function guardarImagen(productoId: number, webp: Buffer): Promise<string> {
  const archivo = `${randomUUID()}.webp`;
  const ruta = rutaArchivo(productoId, archivo);
  if (!ruta) throw new Error("Ruta de imagen no válida");
  await mkdir(path.dirname(ruta), { recursive: true });
  await writeFile(ruta, webp, { flag: "wx" }); // nunca sobrescribe
  return urlImagen(productoId, archivo);
}

/** Borra el archivo de una URL nuestra. Si no existe o la URL no es válida, no hace nada. */
export async function borrarImagen(url: string): Promise<void> {
  const p = parsearUrlImagen(url);
  const ruta = p && rutaArchivo(p.productoId, p.archivo);
  if (!ruta) return;
  try {
    await unlink(ruta);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") console.error("No se pudo borrar la imagen", e);
  }
}

/** Lee un archivo para servirlo (null si no existe o los datos no son válidos). */
export async function leerImagen(productoId: number, archivo: string): Promise<Buffer | null> {
  const ruta = rutaArchivo(productoId, archivo);
  if (!ruta) return null;
  try {
    return await readFile(ruta);
  } catch {
    return null;
  }
}