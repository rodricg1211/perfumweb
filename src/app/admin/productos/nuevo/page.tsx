import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { requerirAdmin } from "@/server/auth/sesion";
import { db } from "@/lib/db";
import { FormularioProducto } from "./FormularioProducto";

export const metadata: Metadata = { title: "Nuevo perfume" };

export default function NuevoProductoPage() {
  return (
    <Suspense fallback={<p className="text-body-md text-on-surface-variant">Cargando…</p>}>
      <Contenido />
    </Suspense>
  );
}

async function Contenido() {
  await connection();
  await requerirAdmin();
  const marcas = await db.marca.findMany({ orderBy: { nombre: "asc" }, select: { id: true, nombre: true } });

  return (
    <div className="mx-auto max-w-3xl space-y-gutter-lg">
      <Link href="/admin/productos" className="font-sans text-label-sm uppercase underline hover:text-primary-foreground">
        ← Volver a productos
      </Link>
      <header>
        <h1 className="font-display text-headline-lg-mobile text-on-surface md:text-headline-lg">Nuevo perfume</h1>
        <p className="text-body-md text-on-surface-variant">
          Si ingresas unidades queda <strong>visible</strong> en la tienda; sin unidades nace <strong>oculto</strong>.
        </p>
      </header>
      <FormularioProducto marcas={marcas} />
    </div>
  );
}