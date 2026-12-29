import { randomInt } from "node:crypto";

// Sin caracteres que se confunden al leerlos (0/O, 1/I/L)
const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export const REGEX_CODIGO = /^MN-[A-HJKMNP-Z2-9]{6}$/;

/** Código corto de pedido, por ejemplo MN-7K4QH2  */
export function generarCodigo(): string {
  let c = "";
  for (let i = 0; i < 6; i++) c += ALFABETO[randomInt(ALFABETO.length)];
  return `MN-${c}`;
}