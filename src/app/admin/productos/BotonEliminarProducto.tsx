"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { eliminarProductoAction } from "@/app/actions/productos";

export function BotonEliminarProducto({ productoId, nombre }: { productoId: number; nombre: string }) {
  const router = useRouter();
  const [confirmando, setConfirmando] = useState(false);
  const [pendiente, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!confirmando) {
    return (
      <Button size="sm" variant="outline" onClick={() => setConfirmando(true)} aria-label={`Eliminar ${nombre}`}>
        🗑 Eliminar
      </Button>
    );
  }

  return (
    <div className="space-y-1">
      <p className="text-body-md">
        ¿Eliminar <strong>{nombre}</strong> con todos sus lotes? No se puede deshacer.
      </p>
      <div className="flex gap-gutter-sm">
        <Button
          size="sm"
          loading={pendiente}
          onClick={() => {
            setError(null);
            startTransition(async () => {
              try {
                const r = await eliminarProductoAction(productoId);
                if (r.ok) router.refresh();
                else setError(r.mensaje);
              } catch {
                setError("Error de conexión");
              }
            });
          }}
        >
          Sí, eliminar
        </Button>
        <Button size="sm" variant="outline" onClick={() => { setConfirmando(false); setError(null); }}>
          Cancelar
        </Button>
      </div>
      {error && <p role="alert" className="text-body-md text-error">{error}</p>}
    </div>
  );
}