"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";
import {
  agregar as agregarFn,
  cambiarCantidad as cambiarFn,
  normalizar,
  quitar as quitarFn,
  totalUnidades,
  type LineaCarrito,
} from "@/lib/cart";

const CLAVE = "mn_carrito_v1";
const VACIO: LineaCarrito[] = [];

/* ---- Almacén externo (localStorage + copia en memoria si el navegador lo bloquea) ---- */
let memoria: string | null = null;
let usaMemoria = false;
let cache: { raw: string | null; items: LineaCarrito[] } = { raw: null, items: VACIO };
const oyentes = new Set<() => void>();

function leerRaw(): string | null {
  if (!usaMemoria) {
    try {
      return window.localStorage.getItem(CLAVE);
    } catch {
      usaMemoria = true;
    }
  }
  return memoria;
}

function escribirRaw(valor: string | null) {
  if (!usaMemoria) {
    try {
      if (valor === null) window.localStorage.removeItem(CLAVE);
      else window.localStorage.setItem(CLAVE, valor);
    } catch {
      usaMemoria = true;
    }
  }
  if (usaMemoria) memoria = valor;
}

function getSnapshot(): LineaCarrito[] {
  const raw = leerRaw();
  if (raw === cache.raw) return cache.items; // misma referencia mientras no cambie
  let items = VACIO;
  if (raw) {
    try {
      const n = normalizar(JSON.parse(raw));
      items = n.length ? n : VACIO;
    } catch {
      items = VACIO;
    }
  }
  cache = { raw, items };
  return items;
}

function guardar(items: LineaCarrito[]) {
  escribirRaw(items.length ? JSON.stringify(items) : null);
  oyentes.forEach((fn) => fn());
}

function suscribir(fn: () => void) {
  oyentes.add(fn);
  const onStorage = (e: StorageEvent) => {
    if (e.key === CLAVE || e.key === null) fn(); // otra pestaña cambió el carrito
  };
  window.addEventListener("storage", onStorage);
  return () => {
    oyentes.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

/* ---- Contexto ---- */
interface CartContextValue {
  items: LineaCarrito[];
  cantidadTotal: number;
  agregar: (presentacionId: number, cantidad?: number) => void;
  cambiar: (presentacionId: number, cantidad: number) => void;
  quitar: (presentacionId: number) => void;
  vaciar: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(suscribir, getSnapshot, () => VACIO);

  const agregar = useCallback((id: number, n = 1) => guardar(agregarFn(getSnapshot(), id, n)), []);
  const cambiar = useCallback((id: number, n: number) => guardar(cambiarFn(getSnapshot(), id, n)), []);
  const quitar = useCallback((id: number) => guardar(quitarFn(getSnapshot(), id)), []);
  const vaciar = useCallback(() => guardar([]), []);

  const value = useMemo<CartContextValue>(
    () => ({ items, cantidadTotal: totalUnidades(items), agregar, cambiar, quitar, vaciar }),
    [items, agregar, cambiar, quitar, vaciar],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCarrito(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCarrito debe usarse dentro de <CartProvider>");
  return ctx;
}