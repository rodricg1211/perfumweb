"use client";

import { useEffect, useRef, useState } from "react";
import { Button, type ButtonProps } from "@/components/ui";
import { useCarrito } from "@/components/cart/CartProvider";

interface Props extends Omit<ButtonProps, "onClick"> {
  presentacionId?: number;
  cantidad?: number;
  /** false = sin stock */
  disponible?: boolean;
}

/** Botón "Añadir": guarda la presentación en el carrito y confirma un instante. */
export function AddToCartButton({
  presentacionId,
  cantidad = 1,
  disponible = true,
  children = "Añadir",
  disabled,
  ...props
}: Props) {
  const { agregar } = useCarrito();
  const [añadido, setAñadido] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const sinStock = !disponible || presentacionId == null;

  return (
    <Button
      {...props}
      disabled={disabled || sinStock}
      onClick={() => {
        if (presentacionId == null) return;
        agregar(presentacionId, cantidad);
        setAñadido(true);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setAñadido(false), 1600);
      }}
    >
      {!disponible ? "Agotado" : añadido ? "Añadido ✓" : children}
    </Button>
  );
}