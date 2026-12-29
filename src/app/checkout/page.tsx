import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { TiendaShell } from "@/components/layout/TiendaShell";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { db } from "@/lib/db";

export const metadata: Metadata = {
  title: "Confirmar pedido",
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <TiendaShell>
      <div className="bg-surface">
        <div className="container space-y-gutter-xl py-section">
          <h1 className="font-display text-headline-lg-mobile text-on-surface md:text-headline-lg">Confirmar pedido</h1>
          <Suspense fallback={<p className="text-body-md text-on-surface-variant">Cargando…</p>}>
            <Formulario />
          </Suspense>
        </div>
      </div>
    </TiendaShell>
  );
}

async function Formulario() {
  await connection();
  const fila = await db.configuracion.findUnique({ where: { clave: "costo_envio_local_cajamarca" } });
  const costo = Number(fila?.valor ?? "0");
  return <CheckoutForm costoEnvioLocal={Number.isFinite(costo) && costo >= 0 ? costo : 0} />;
}