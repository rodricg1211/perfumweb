import Link from "next/link";
import { getTienda } from "@/server/catalog";
import { formatTelefono } from "@/lib/whatsapp";

export async function SiteFooter() {
  const tienda = await getTienda();

  return (
    <footer className="border-t border-outline/20 bg-surface-dark text-on-surface-dark">
      <div className="container grid gap-gutter-xl py-section md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="space-y-gutter-md">
          <p className="font-display text-title-lg tracking-[0.18em] text-primary">MAISON NOIR</p>
          <p className="max-w-xs text-body-md text-on-surface-dark-muted">
            Boutique de perfumería nicho, diseñador y árabe original desde Cajamarca para todo el Perú.
          </p>
        </div>

        <FooterColumn titulo="Navegación">
          <li>
            <Link href="/" className="hover:text-primary">
              Inicio
            </Link>
          </li>
          <li>
            <Link href="/catalogo" className="hover:text-primary">
              Catálogo
            </Link>
          </li>
        </FooterColumn>

        <FooterColumn titulo="Garantías">
          <li>Política de autenticidad</li>
          <li>Envíos y embalaje</li>
        </FooterColumn>

        <FooterColumn titulo="Contacto">
          {tienda.email && <li>{tienda.email}</li>}
          {tienda.whatsapp && <li>{formatTelefono(tienda.whatsapp)}</li>}
          {tienda.puntoEntrega && <li>{tienda.puntoEntrega}</li>}
        </FooterColumn>
      </div>

      <div className="border-t border-outline/20">
        <p className="container py-gutter-lg text-center font-sans text-label-sm uppercase text-on-surface-dark-muted">
          Autenticidad garantizada · Cajamarca, Perú
        </p>
      </div>
    </footer>
  );
}

function FooterColumn({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="space-y-gutter-md">
      <p className="eyebrow">{titulo}</p>
      <ul className="space-y-gutter-sm text-body-md text-on-surface-dark-muted">{children}</ul>
    </div>
  );
}
