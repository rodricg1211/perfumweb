import { test } from "node:test";
import assert from "node:assert/strict";
import { inicioMesLima, nivelStock } from "./dashboard";
import type { LoteStock } from "./stock";

const lote = (p: Partial<LoteStock> = {}): LoteStock => ({
  mlPorFrasco: 100,
  unidadesSelladas: 0,
  unidadesReservadas: 0,
  mlAbierto: 0,
  mlReservado: 0,
  ...p,
});

test("inicio de mes en hora de Lima", () => {
  assert.equal(inicioMesLima(new Date("2026-12-20T15:00:00Z")).toISOString(), "2026-12-01T05:00:00.000Z");
  // 1 de enero 02:00 UTC todavía es 31 de diciembre en Lima
  assert.equal(inicioMesLima(new Date("2027-01-01T02:00:00Z")).toISOString(), "2026-12-01T05:00:00.000Z");
  // 1 de enero 05:00 UTC ya es enero en Lima
  assert.equal(inicioMesLima(new Date("2027-01-01T05:00:00Z")).toISOString(), "2027-01-01T05:00:00.000Z");
});

test("nivel de stock", () => {
  assert.equal(nivelStock([]), "agotado");
  assert.equal(nivelStock([lote({ unidadesSelladas: 2, unidadesReservadas: 2 })]), "agotado");
  assert.equal(nivelStock([lote({ unidadesSelladas: 2 })]), "bajo");
  assert.equal(nivelStock([lote({ unidadesSelladas: 3 })]), "ok");

  // sin frascos sellados pero con ml abierto todavía se puede vender 
  assert.equal(nivelStock([lote({ mlAbierto: 40 })]), "bajo");
});