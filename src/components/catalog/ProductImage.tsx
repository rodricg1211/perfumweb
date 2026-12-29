import Image from "next/image";
import { cn } from "@/lib/cn";

/**
 * Imagen del producto. Mientras no haya foto, muestra un marco con el
 * monograma de la marca (así el diseño no se rompe).
 *
 * Para fotos en un dominio externo (Cloudflare R2, CDN), agrégalo a
 * `images.remotePatterns` en next.config.ts. Las fotos dentro de /public
 * (por ejemplo "/productos/oud.webp") funcionan sin configurar nada.
 */
export function ProductImage({
  src,
  alt,
  sizes,
  priority = false,
  className,
}: {
  src?: string | null;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  if (!src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn("flex h-full w-full items-center justify-center bg-surface", className)}
      >
        <span aria-hidden className="font-display text-display-lg-mobile text-outline-subtle">
          M
        </span>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority }
      quality={90} // por defecto Next usa 75 y se nota blando en fotos de producto
      className={cn("object-cover", className)}
    />
  );
}
