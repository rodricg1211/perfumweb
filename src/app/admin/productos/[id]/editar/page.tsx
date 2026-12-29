import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { requerirAdmin } from "@/server/auth/sesion";
import { getProductoEdicion } from "@/server/producto-edicion";
import { db } from "@/lib/db";
import { LotesEditor } from "./LotesEditor";
import { FormularioEdicion } from "./FormularioEdicion";
import { GaleriaEditor } from "./GaleriaEditor";

export const metadata: Metadata = { title: "Editar perfume" };

export default function EditarProductoPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-body-md text-on-surface-variant">Cargando…</p>}>
      <Contenido params={params} />
    </Suspense>
  );
}

async function Contenido({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  await requerirAdmin();
  const { id: idTexto } = await params;
  const id = /^\d{1,9}$/.test(idTexto) ? Number(idTexto) : 0;
  const [producto, marcas] = await Promise.all([
    id > 0 ? getProductoEdicion(id) : null,
    db.marca.findMany({ orderBy: { nombre: "asc" }, select: { id: true, nombre: true } }),
  ]);
  if (!producto) notFound();

  return (
    <div className="mx-auto max-w-4xl space-y-gutter-lg">
      <Link href="/admin/productos" className="font-sans text-label-sm uppercase underline hover:text-primary-foreground">
        ← Volver a productos
      </Link>
      <header>
        <p className="font-sans text-label-sm uppercase text-on-surface-variant">{producto.marca}</p>
        <h1 className="font-display text-headline-lg-mobile text-on-surface md:text-headline-lg">{producto.nombre}</h1>
        <p className="text-body-md text-on-surface-variant">
          {producto.activo ? "Visible en la tienda." : "Oculto en la tienda."} Aquí editas los datos y precios, y gestionas los lotes.
        </p>
      </header>
      <GaleriaEditor productoId={producto.id} imagenes={producto.imagenes} />
      <FormularioEdicion key={`${producto.id}-${JSON.stringify([producto.nombre, producto.frascos, producto.decant10, producto.decant5, producto.destacado])}`} producto={producto} marcas={marcas} />

      <LotesEditor producto={{ id: producto.id, nombre: producto.nombre }} tamanos={producto.tamanos} lotes={producto.lotes} />
    </div>
  );
}