"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Button, Card } from "@/components/ui";
import { eliminarImagenAction, hacerPrincipalAction, subirImagenAction } from "@/app/actions/imagenes";
import { MAX_BYTES, MAX_IMAGENES } from "@/lib/imagen-validacion";

interface Foto {
  id: number;
  url: string;
  principal: boolean;
}


async function reducir(archivo: File): Promise<File> {
  try {
    const bmp = await createImageBitmap(archivo);
    const escala = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * escala);
    canvas.height = Math.round(bmp.height * escala);
    canvas.getContext("2d")?.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/webp", 0.92));
    return blob ? new File([blob], "foto.webp", { type: "image/webp" }) : archivo;
  } catch {
    return archivo; 
  }
}

export function GaleriaEditor({ productoId, imagenes }: { productoId: number; imagenes: Foto[] }) {
  const router = useRouter();
  const entrada = useRef<HTMLInputElement>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [subiendo, setSubiendo] = useState(false);
  const [pendiente, startTransition] = useTransition();

  async function subir(e: React.ChangeEvent<HTMLInputElement>) {
    const archivos = Array.from(e.target.files ?? []);
    e.target.value = ""; 
    if (archivos.length === 0) return;
    setMensaje(null);
    setSubiendo(true);
    try {
      let subidas = 0;
      for (const original of archivos) {
        if (imagenes.length + subidas >= MAX_IMAGENES) {
          setMensaje(`Máximo ${MAX_IMAGENES} fotos por perfume.`);
          break;
        }
        const archivo = await reducir(original);
        if (archivo.size > MAX_BYTES) {
          setMensaje(`«${original.name}» pesa demasiado. Prueba con una foto más liviana.`);
          continue;
        }
        const fd = new FormData();
        fd.set("productoId", String(productoId));
        fd.set("archivo", archivo);
        const r = await subirImagenAction(fd);
        if (r.ok) subidas++;
        else setMensaje(r.mensaje);
      }
      if (subidas > 0) router.refresh();
    } catch {
      setMensaje("Hubo un problema de conexión. Inténtalo de nuevo.");
    } finally {
      setSubiendo(false);
    }
  }

  function accion(fn: () => Promise<{ ok: boolean; mensaje?: string }>) {
    setMensaje(null);
    startTransition(async () => {
      try {
        const r = await fn();
        if (r.ok) router.refresh();
        else setMensaje(r.mensaje ?? "No se pudo completar la acción.");
      } catch {
        setMensaje("Hubo un problema de conexión. Inténtalo de nuevo.");
      }
    });
  }

  return (
    <Card className="space-y-gutter-md" id="fotos">
      <h2 className="font-display text-title-lg">Fotos</h2>
      <p className="text-body-md text-on-surface-variant">
        La foto <strong>principal</strong> sale en el catálogo y en el inicio. JPG, PNG o WebP; hasta {MAX_IMAGENES} fotos.
      </p>

      {imagenes.length > 0 && (
        <ul className="grid grid-cols-2 gap-gutter-md sm:grid-cols-4" data-testid="fotos">
          {imagenes.map((f) => (
            <li key={f.id} className="space-y-gutter-sm">
              <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-surface-container">
                <Image src={f.url} alt="Foto del perfume" fill sizes="200px" className="object-cover" />
                {f.principal && (
                  <span className="absolute left-1 top-1 rounded-sm bg-primary px-2 py-0.5 font-sans text-label-sm uppercase text-primary-foreground">
                    Principal
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-1">
                {!f.principal && (
                  <Button size="sm" variant="outline" disabled={pendiente} onClick={() => accion(() => hacerPrincipalAction(f.id))}>
                    Principal
                  </Button>
                )}
                <Button size="sm" variant="outline" disabled={pendiente} onClick={() => accion(() => eliminarImagenAction(f.id))}>
                  Eliminar
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <input ref={entrada} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={subir} />
      <Button type="button" variant="outline" loading={subiendo} disabled={imagenes.length >= MAX_IMAGENES} onClick={() => entrada.current?.click()}>
        + Subir fotos
      </Button>
      {mensaje && <p role="alert" className="text-body-md text-error">{mensaje}</p>}
    </Card>
  );
}