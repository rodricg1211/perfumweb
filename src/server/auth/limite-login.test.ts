import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_FALLOS, VENTANA_MS, claveLimite, inicioVentana } from "./limite-login";

test("la clave es un hash estable que no revela IP ni correo", () => {
  const k = claveLimite("1.1.1.1", "a@a.com");
  assert.match(k, /^[0-9a-f]{64}$/);
  assert.equal(k, claveLimite("1.1.1.1", "a@a.com"));
  assert.notEqual(k, claveLimite("1.1.1.2", "a@a.com"));
  assert.notEqual(k, claveLimite("1.1.1.1", "b@a.com"));
  assert.equal(k.includes("a@a.com"), false);
});

test("la ventana es de 15 minutos y el tope de 5 fallos", () => {
  assert.equal(MAX_FALLOS, 5);
  assert.equal(inicioVentana(VENTANA_MS + 1000).getTime(), 1000);
});