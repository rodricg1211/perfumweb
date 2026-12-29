import type { Metadata } from "next";
import { TiendaShell } from "@/components/layout/TiendaShell";
import { CartView } from "@/components/cart/CartView";

export const metadata: Metadata = {
  title: "Tu carrito",
  robots: { index: false, follow: false },
};

export default function CarritoPage() {
  return (
    <TiendaShell>
      <div className="bg-surface">
        <div className="container space-y-gutter-xl py-section">
          <h1 className="font-display text-headline-lg-mobile text-on-surface md:text-headline-lg">Tu carrito</h1>
          <CartView />
        </div>
      </div>
    </TiendaShell>
  );
}