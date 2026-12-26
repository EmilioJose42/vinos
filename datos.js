// PRECIO Y ENVÍO: cambia aquí los números y se actualizan en toda la web.
// Usa punto para los decimales (por ejemplo 10.50).
const DATOS = {
  precio: 10,            // euros por botella
  precioCaja: 85.95,     // euros por caja
  botellasPorCaja: 12,   // cuántas botellas trae la caja
  envio: 5,              // gastos de envío en euros
  envioGratisDesde: 50,  // envío gratis a partir de este importe
  // Enlaces de pago de reserva (solo se usan si falla el pago normal).
  // Si cambias un precio aquí, cámbialo también en estos enlaces de Stripe.
  pagoBotellaConEnvio: "https://buy.stripe.com/cNi7sM8KpbGi95K6QL3gk00",
  pagoBotellaEnvioGratis: "https://buy.stripe.com/cNi7sMf8NaCe2Hmgrl3gk03",
  pagoCaja: "https://buy.stripe.com/7sY8wQgcR6lYdm0fnh3gk01",
  whatsapp: "34661302443" // prefijo del país + número, sin espacios
};
