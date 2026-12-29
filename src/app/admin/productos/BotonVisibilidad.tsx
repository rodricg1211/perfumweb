"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { cambiarVisibilidadAction } from "@/app/actions/productos";

export function BotonVisibilidad({ productoId, activo }: { productoId: number; activo: boolean }) {
  const router = useRouter();
  const [pendiente, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-1">
      <Button
        size="sm"
        variant="outline"
        loading={pendiente}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            try {
              const r = await cambiarVisibilidadAction(productoId, !activo);
              if (r.ok) router.refresh();
              else setError(r.mensaje);
            } catch {
              setError("Error de conexión");
            }
          });
        }}
      >
        {activo ? "Ocultar" : "Mostrar"}
      </Button>
      {error && <p role="alert" className="text-body-md text-error">{error}</p>}
    </div>
  );
}