import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { ButtonLink } from "@/components/ui";
import { requerirAdmin } from "@/server/auth/sesion";
import { listarProductosAdmin } from "@/server/productos-admin";
import { TablaProductos } from "./TablaProductos";

export const metadata: Metadata = { title: "Productos e Inventario" };

export default function ProductosPage() {
  return (
    <Suspense fallback={<p className="text-body-md text-on-surface-variant">Cargando productos…</p>}>
      <Contenido />
    </Suspense>
  );
}

async function Contenido() {
  await connection();
  await requerirAdmin();
  const productos = await listarProductosAdmin();

  return (
    <div className="space-y-gutter-lg">
            <header className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <h1 className="font-display text-headline-lg-mobile text-on-surface md:text-headline-lg">Productos e Inventario</h1>
          <p className="text-body-md text-on-surface-variant" data-testid="total-productos">
            {productos.length} {productos.length === 1 ? "perfume registrado" : "perfumes registrados"} · Gestión unificada de
            catálogo, precios, stock y lotes
          </p>
        </div>
        <ButtonLink href="/admin/productos/nuevo">+ Nuevo perfume</ButtonLink>
      </header>

      <TablaProductos productos={productos} />
    </div>
  );
}