import Link from "next/link";
import { cn } from "@/lib/cn";
import { IconMenu, IconSearch } from "@/components/icons";
import { CartLink } from "@/components/cart/CartLink";
import { Button } from "@/components/ui";

export type NavActiva = "inicio" | "catalogo" | "ninguna";

const NAV = [
  { id: "inicio", label: "Inicio", href: "/" },
  { id: "catalogo", label: "Catálogo", href: "/catalogo" },
  { id: "familias", label: "Familias olfativas", href: "/catalogo#familias" },
  { id: "nosotros", label: "Nosotros", href: "/#nosotros" },
  { id: "contacto", label: "Contacto", href: "/#contacto" },
] as const;

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-3" aria-label="MAISON NOIR, ir al inicio">
      <span
        aria-hidden
        className="flex h-8 w-8 items-center justify-center rounded-sm border border-primary font-display text-title-lg text-primary"
      >
        M
      </span>
      <span className="flex flex-col leading-none">
        <span className="whitespace-nowrap font-display text-[18px] font-semibold tracking-[0.14em] text-on-surface-dark sm:text-title-lg sm:tracking-[0.18em]">
          MAISON NOIR
        </span>
        <span className="mt-1 whitespace-nowrap font-sans text-[9px] font-bold uppercase tracking-[0.2em] text-on-surface-dark-muted">
          Cajamarca · Perú
        </span>
      </span>
    </Link>
  );
}

export function SiteHeader({ activa = "ninguna" }: { activa?: NavActiva }) {
  return (
    <header className="sticky top-0 z-40 border-b border-outline/20 bg-surface-dark text-on-surface-dark">
      <div className="container flex h-16 items-center justify-between gap-gutter-lg">
        <Logo />

        <nav aria-label="Principal" className="hidden items-center gap-gutter-xl md:flex">
          {NAV.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              aria-current={item.id === activa ? "page" : undefined}
              className={cn(
                "font-sans text-label-sm uppercase transition-colors duration-state-change ease-state-change hover:text-primary",
                item.id === activa ? "text-primary" : "text-on-surface-dark",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-gutter-sm">
          <Link
            href="/catalogo"
            aria-label="Buscar fragancias"
            className="flex h-10 w-10 items-center justify-center rounded-sm text-on-surface-dark transition-colors duration-state-change hover:text-primary"
          >
            <IconSearch />
          </Link>
          <CartLink />
          <Link href="/catalogo" className="hidden lg:block">
            <Button size="sm" className="h-9">
              Explorar colección
            </Button>
          </Link>

          {/* Menú móvil sin JavaScript */}
          <details className="group relative md:hidden">
            <summary
              aria-label="Abrir menú"
              className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-sm text-on-surface-dark [&::-webkit-details-marker]:hidden"
            >
              <IconMenu />
            </summary>
            <nav
              aria-label="Menú móvil"
              className="absolute right-0 top-12 flex w-56 flex-col gap-1 rounded-md border border-outline/30 bg-surface-dark-elevated p-gutter-sm shadow-none"
            >
              {NAV.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className={cn(
                    "rounded-sm px-3 py-2 font-sans text-label-sm uppercase hover:bg-surface-dark",
                    item.id === activa ? "text-primary" : "text-on-surface-dark",
                  )}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}