/** Enlace de WhatsApp. `numero`: solo dígitos con código de país (51976412890). */
export function whatsappUrl(numero: string, mensaje?: string): string {
  const digitos = numero.replace(/\D/g, "");
  const base = `https://wa.me/${digitos}`;
  return mensaje ? `${base}?text=${encodeURIComponent(mensaje)}` : base;
}

/** 51976412890 -> "+51 976 412 890" (si no calza el formato, lo deja tal cual). */
export function formatTelefono(numero: string): string {
  const d = numero.replace(/\D/g, "");
  const m = /^51(\d{3})(\d{3})(\d{3})$/.exec(d);
  return m ? `+51 ${m[1]} ${m[2]} ${m[3]}` : numero;
}
