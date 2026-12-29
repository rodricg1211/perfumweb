"use client";

import { useRef } from "react";
import { Button } from "@/components/ui";
import { IconChevronLeft, IconChevronRight } from "@/components/icons";

/** Fila horizontal con flechas (carrusel). También se desliza con el dedo o con scroll. */
export function ScrollRow({ heading, children }: { heading: React.ReactNode; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  function mover(dir: 1 | -1) {
    const el = ref.current;
    if (!el) return;
    const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: reducir ? "auto" : "smooth" });
  }

  return (
    <div className="space-y-gutter-lg">
      <div className="flex items-end justify-between gap-gutter-md">
        {heading}
        <div className="flex gap-gutter-sm">
          <Button variant="icon" aria-label="Anterior" onClick={() => mover(-1)} className="border-outline text-on-surface-dark">
            <IconChevronLeft />
          </Button>
          <Button variant="icon" aria-label="Siguiente" onClick={() => mover(1)} className="border-outline text-on-surface-dark">
            <IconChevronRight />
          </Button>
        </div>
      </div>

      <div
        ref={ref}
        tabIndex={0}
        aria-label="Fragancias más vendidas"
        className="-mx-page-margin flex snap-x snap-mandatory gap-gutter-lg overflow-x-auto px-page-margin pb-gutter-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
    </div>
  );
}
