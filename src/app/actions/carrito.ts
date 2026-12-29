"use server";

import { cotizar, type Cotizacion } from "@/server/carrito";

/** Pide al servidor los precios y el stock actuales de lo que hay en el carrito. */
export async function cotizarCarritoAction(items: unknown): Promise<Cotizacion> {
  return cotizar(items);
}