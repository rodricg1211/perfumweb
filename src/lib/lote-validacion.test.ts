import { test } from "node:test";
import assert from "node:assert/strict";
import { validarAjuste, validarLote } from "./lote-validacion";

test("lote válido (desde un formulario, todo llega como texto)", () => {
  const r = validarLote({ productoId: "3", codigo: " mfk-2612 ", cantidad: "6", mlPorFrasco: "70", costoPorFrasco: "412,50" });
  assert.deepEqual(r, {
    ok: true,
    datos: { productoId: 3, codigo: "MFK-2612", cantidad: 6, mlPorFrasco: 70, precio: null, costoPorFrasco: 412.5 },
  });
});

test("código, precio y costo son opcionales", () => {
  const r = validarLote({ productoId: 1, codigo: "", cantidad: 1, mlPorFrasco: 100, precio: "", costoPorFrasco: "" });
  assert.equal(r.ok && r.datos.codigo, "");
  assert.equal(r.ok && r.datos.precio, null);
  assert.equal(r.ok && r.datos.costoPorFrasco, null);
  const s = validarLote({ productoId: 1, cantidad: 1, mlPorFrasco: 200, precio: "1800" });
  assert.equal(s.ok && s.datos.precio, 1800);
});

test("rechaza datos malos y dice qué campo", () => {
  const r = validarLote({ productoId: "", codigo: "a", cantidad: "0", mlPorFrasco: "2", precio: "-1", costoPorFrasco: "-5" });
  assert.equal(r.ok, false);
  if (!r.ok) assert.deepEqual(Object.keys(r.errores).sort(), ["cantidad", "codigo", "costoPorFrasco", "mlPorFrasco", "precio", "productoId"]);
  assert.equal(validarLote({ productoId: 1, codigo: "AB C", cantidad: 1, mlPorFrasco: 50 }).ok, false);
  assert.equal(validarLote({ productoId: 1, cantidad: 1.5, mlPorFrasco: 50 }).ok, false);
  assert.equal(validarLote({ productoId: 1, cantidad: "abc", mlPorFrasco: 50 }).ok, false);
  assert.equal(validarLote(null).ok, false);
});

test("ajuste de unidades: exige cantidad y motivo", () => {
  assert.deepEqual(validarAjuste({ loteId: "4", unidades: "12", motivo: "  Conteo mal hecho " }), {
    ok: true,
    datos: { loteId: 4, unidades: 12, motivo: "Conteo mal hecho" },
  });
  assert.equal(validarAjuste({ loteId: 4, unidades: 0, motivo: "Se rompió todo" }).ok, true);
  const r = validarAjuste({ loteId: 4, unidades: "-1", motivo: "ab" });
  assert.equal(r.ok, false);
  if (!r.ok) assert.deepEqual(Object.keys(r.errores).sort(), ["motivo", "unidades"]);
  assert.equal(validarAjuste({ loteId: 4, unidades: "", motivo: "xxx" }).ok, false);
});