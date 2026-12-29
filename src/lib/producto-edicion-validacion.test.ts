import { test } from "node:test";
import assert from "node:assert/strict";
import { validarEdicion } from "./producto-edicion-validacion";

const base = {
  productoId: "5",
  nombre: " Mandarin Sky ",
  marcaId: "2",
  marcaNueva: "",
  genero: "UNISEX",
  categoria: "NICHO",
  etiqueta: "",
  acordes: "",
  descripcion: "",
  momentos: ["DIA"],
  destacado: false,
  frascos: [{ presentacionId: "11", precio: "1050,5", activa: true }],
  vendeDecant: true,
  decant10Precio: "130",
  decant5Precio: "",
};

test("edición válida desde el formulario (todo texto)", () => {
  const r = validarEdicion(base);
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.datos.productoId, 5);
  assert.equal(r.datos.nombre, "Mandarin Sky");
  assert.deepEqual(r.datos.frascos, [{ presentacionId: 11, precio: 1050.5, activa: true }]);
  assert.equal(r.datos.decant5Precio, null);
});

test("decant Sí exige al menos un precio", () => {
  const r = validarEdicion({ ...base, decant10Precio: "" });
  assert.equal(!r.ok && r.errores.decant, "Indica el precio de al menos un decant (10 ml o 5 ml)");
  assert.equal(validarEdicion({ ...base, vendeDecant: false, decant10Precio: "" }).ok, true);
});

test("debe quedar algo a la venta", () => {
  const r = validarEdicion({ ...base, vendeDecant: false, frascos: [{ presentacionId: 11, precio: 100, activa: false }] });
  assert.equal(!r.ok && r.errores.presentaciones, "Deja al menos una presentación a la venta");
});

test("precio de frasco inválido, marca y repetidos", () => {
  const p = validarEdicion({ ...base, frascos: [{ presentacionId: 11, precio: "", activa: true }] });
  assert.equal(!p.ok && p.errores["frascos.0.precio"], "Precio no válido");
  const m = validarEdicion({ ...base, marcaId: "", marcaNueva: "" });
  assert.equal(!m.ok && m.errores.marca, "Elige una marca o escribe una nueva");
  const d = validarEdicion({
    ...base,
    frascos: [
      { presentacionId: 11, precio: 100, activa: true },
      { presentacionId: 11, precio: 200, activa: true },
    ],
  });
  assert.equal(!d.ok && d.errores.frascos, "Presentaciones repetidas");
  assert.equal(validarEdicion({ ...base, genero: "ALIEN" }).ok, false);
  assert.equal(validarEdicion(null).ok, false);
});