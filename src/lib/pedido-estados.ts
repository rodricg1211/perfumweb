/**
 * Estados de un pedido: textos, colores y qué puede hacer el personal en cada uno.
 * Lógica pura (sin base de datos).
 *
 *   PENDIENTE / PAGO_ENVIADO --verificar pago--> CONFIRMADO --preparar--> PREPARANDO --entregar--> ENTREGADO
 *   PENDIENTE / PAGO_ENVIADO / CONFIRMADO --cancelar--> CANCELADO (el stock vuelve)
 *   PENDIENTE sin pago a tiempo --> EXPIRADO (lo hace el sistema)
 */
export type EstadoPedidoKey =
  | "PENDIENTE"
  | "PAGO_ENVIADO"
  | "CONFIRMADO"
  | "PREPARANDO"
  | "ENTREGADO"
  | "EXPIRADO"
  | "CANCELADO";

export type AccionPedido = "VERIFICAR_PAGO" | "CANCELAR" | "PREPARAR" | "ENTREGAR";

export const ESTADOS: Record<EstadoPedidoKey, { texto: string; clase: string }> = {
  PENDIENTE: { texto: "Esperando pago", clase: "border-outline-subtle text-on-surface-variant" },
  PAGO_ENVIADO: { texto: "Por verificar", clase: "border-primary bg-primary/15 text-on-surface" },
  CONFIRMADO: { texto: "Confirmado", clase: "border-negro-carbon bg-negro-carbon text-crema-calido" },
  PREPARANDO: { texto: "Preparando", clase: "border-negro-carbon text-on-surface" },
  ENTREGADO: { texto: "Entregado", clase: "border-outline-subtle bg-surface text-on-surface" },
  EXPIRADO: { texto: "Vencido", clase: "border-error text-error" },
  CANCELADO: { texto: "Cancelado", clase: "border-error text-error" },
};

export function estadoVisible(estado: string, vencido: boolean) {
  if (vencido) return ESTADOS.EXPIRADO;
  return ESTADOS[estado as EstadoPedidoKey] ?? ESTADOS.PENDIENTE;
}

export function accionesPermitidas(estado: string): AccionPedido[] {
  switch (estado) {
    case "PENDIENTE":
    case "PAGO_ENVIADO":
      return ["VERIFICAR_PAGO", "CANCELAR"];
    case "CONFIRMADO":
      return ["PREPARAR", "CANCELAR"];
    case "PREPARANDO":
      return ["ENTREGAR"];
    default:
      return []; // ENTREGADO, EXPIRADO, CANCELADO: ya no se tocan
  }
}