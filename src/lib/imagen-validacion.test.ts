import { test } from "node:test";
import assert from "node:assert/strict";
import { ARCHIVO_IMAGEN, detectarFormato, parsearUrlImagen, urlImagen } from "./imagen-validacion";

test("detecta el formato por los bytes, no por el nombre", () => {
  assert.equal(detectarFormato(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0])), "jpeg");
  assert.equal(detectarFormato(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])), "png");
  const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50]);
  assert.equal(detectarFormato(webp), "webp");
  // un .jpg falso que en realidad es texto / HTML / SVG
  assert.equal(detectarFormato(new TextEncoder().encode("<svg onload=alert(1)>")), null);
  assert.equal(detectarFormato(new TextEncoder().encode("<?php echo 1; ?>")), null);
  assert.equal(detectarFormato(new Uint8Array([])), null);
  // RIFF que no es WEBP (p. ej. un .wav)
  assert.equal(detectarFormato(new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x41, 0x56, 0x45])), null);
});

test("solo acepta URLs nuestras y exactas", () => {
  const archivo = "0b6f9c3e-1d2a-4f5b-8c7d-9e0f1a2b3c4d.webp";
  assert.equal(ARCHIVO_IMAGEN.test(archivo), true);
  assert.deepEqual(parsearUrlImagen(urlImagen(12, archivo)), { productoId: 12, archivo });
  assert.equal(parsearUrlImagen(`/media/productos/12/../../../.env`), null);
  assert.equal(parsearUrlImagen(`/media/productos/12/${archivo}/x`), null);
  assert.equal(parsearUrlImagen(`https://evil.com/media/productos/12/${archivo}`), null);
  assert.equal(parsearUrlImagen(`/media/productos/12/${archivo.replace(".webp", ".svg")}`), null);
  assert.equal(parsearUrlImagen(`/media/productos/abc/${archivo}`), null);
  assert.equal(ARCHIVO_IMAGEN.test("../secreto.webp"), false);
});