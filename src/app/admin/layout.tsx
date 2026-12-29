import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { requerirStaff } from "@/server/auth/sesion";
import { cerrarSesionAction } from "@/app/actions/auth";

export const metadata: Metadata = {
  title: { default: "Panel", template: "%s · Panel MAISON NOIR" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  // La sesión se lee por petición (cookies), por eso va dentro de Suspense
  return (
    <Suspense fallback={<p className="p-gutter-xl text-body-md text-on-surface-variant">Cargando panel…</p>}>
      <Marco>{children}</Marco>
    </Suspense>
  );
}

async function Marco({ children }: { children: React.ReactNode }) {
  const usuario = await requerirStaff();

  const enlaces = [
    { href: "/admin", texto: "Panel" },
    { href: "/admin/pedidos", texto: "Pedidos" },
    ...(usuario.rol === "ADMIN"
      ? [
          { href: "/admin/productos", texto: "Productos" },
        ]
      : []),
  ];

  return (
    <div className="min-h-screen bg-surface">
      <header className="border-b border-outline/20 bg-surface-dark text-on-surface-dark">
        <div className="container flex h-14 items-center justify-between gap-gutter-lg">
          <div className="flex items-center gap-gutter-xl">
            <span className="font-display text-title-lg font-semibold tracking-[0.18em]">MAISON NOIR</span>
            <nav aria-label="Panel" className="flex items-center gap-gutter-lg">
              {enlaces.map((e) => (
                <Link key={e.href} href={e.href} className="font-sans text-label-sm uppercase hover:text-primary">
                  {e.texto}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-gutter-md">
            <span className="hidden text-body-md text-on-surface-dark-muted sm:block">
              {usuario.nombre} · {usuario.rol === "ADMIN" ? "Admin" : "Vendedor"}
            </span>
            <form action={cerrarSesionAction}>
              <button type="submit" className="font-sans text-label-sm uppercase underline hover:text-primary">
                Salir
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="container py-section">{children}</main>
    </div>
  );
}