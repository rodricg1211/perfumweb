"use client";

import Link from "next/link";
import { IconBag } from "@/components/icons";
import { useCarrito } from "./CartProvider";

/** Ícono del carrito en la cabecera, con la cantidad de unidades. */
export function CartLink() {
  const { cantidadTotal } = useCarrito();
  return (
    <Link
      href="/carrito"
      aria-label={cantidadTotal > 0 ? `Carrito, ${cantidadTotal} ${cantidadTotal === 1 ? "unidad" : "unidades"}` : "Carrito"}
      className="relative flex h-10 w-10 items-center justify-center rounded-sm text-on-surface-dark transition-colors duration-state-change hover:text-primary"
    >
      <IconBag />
      {cantidadTotal > 0 && (
        <span
          data-testid="cart-badge"
          className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 font-sans text-[10px] font-bold leading-none text-primary-foreground"
        >
          {cantidadTotal}
        </span>
      )}
    </Link>
  );
}