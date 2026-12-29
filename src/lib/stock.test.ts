import test from "node:test";
import assert from "node:assert/strict";
import { hayStock, frascosDisponibles, mlDisponibles, type LoteStock } from "./stock";

const lote = (p: Partial<LoteStock> = {}): LoteStock => ({
  mlPorFrasco: 100,
  unidadesSelladas: 0,
  unidadesReservadas: 0,
  mlAbierto: 0,
  mlReservado: 0,
  ...p,
});

test("frasco: hay stock con al menos un sellado libre", () => {
  assert.equal(hayStock("FRASCO", 100, [lote({ unidadesSelladas: 1 })]), true);
});

test("frasco: reservado no cuenta como disponible", () => {
  assert.equal(hayStock("FRASCO", 100, [lote({ unidadesSelladas: 2, unidadesReservadas: 2 })]), false);
});

test("frasco: suma varios lotes", () => {
  const lotes = [lote({ unidadesSelladas: 1, unidadesReservadas: 1 }), lote({ unidadesSelladas: 2, unidadesReservadas: 1 })];
  assert.equal(frascosDisponibles(lotes), 1);
});

test("decant: alcanza con ml abierto", () => {
  assert.equal(hayStock("DECANT", 10, [lote({ mlAbierto: 10 })]), true);
  assert.equal(hayStock("DECANT", 10, [lote({ mlAbierto: 9 })]), false);
});

test("decant: se puede abrir un frasco sellado libre", () => {
  assert.equal(hayStock("DECANT", 10, [lote({ unidadesSelladas: 1 })]), true);
});

test("decant: ml reservado se descuenta", () => {
  assert.equal(hayStock("DECANT", 5, [lote({ mlAbierto: 10, mlReservado: 8 })]), false);
});

test("sin lotes no hay stock de nada", () => {
  assert.equal(hayStock("FRASCO", 100, []), false);
  assert.equal(hayStock("DECANT", 5, []), false);
  assert.equal(mlDisponibles([]), 0);
});

test("nunca devuelve negativos si la reserva excede el total", () => {
  const l = lote({ unidadesSelladas: 1, unidadesReservadas: 3, mlAbierto: 5, mlReservado: 20 });
  assert.equal(frascosDisponibles([l]), 0);
  assert.equal(mlDisponibles([l]), 0);
});
