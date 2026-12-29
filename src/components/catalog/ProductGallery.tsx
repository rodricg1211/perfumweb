"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { ProductImage } from "./ProductImage";

/** Imagen principal + miniaturas. Sin fotos, muestra el marco de la marca. */
export function ProductGallery({
  imagenes,
  nombre,
}: {
  imagenes: { url: string; alt: string }[];
  nombre: string;
}) {
  const [i, setI] = useState(0);
  const actual = imagenes[i];

  return (
    <div className="space-y-gutter-md">
      <div className="relative aspect-[4/5] overflow-hidden rounded-lg border border-outline-subtle bg-surface-container">
        <ProductImage
          src={actual?.url}
          alt={actual?.alt ?? nombre}
          sizes="(min-width: 1024px) 560px, 100vw"
          priority
        />
      </div>

      {imagenes.length > 1 && (
        <ul className="grid grid-cols-3 gap-gutter-md">
          {imagenes.map((img, idx) => (
            <li key={img.url}>
              <button
                type="button"
                aria-label={`Ver imagen ${idx + 1}`}
                aria-current={idx === i}
                onClick={() => setI(idx)}
                className={cn(
                  "relative block aspect-square w-full overflow-hidden rounded-md border bg-surface-container transition-colors duration-state-change",
                  idx === i ? "border-primary" : "border-outline-subtle hover:border-primary",
                )}
              >
                <ProductImage src={img.url} alt={img.alt} sizes="120px" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
