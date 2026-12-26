// Crea el pago en Stripe con la cantidad y el envío exactos.
// Los precios se leen de datos.js; nunca se aceptan los que mande el navegador.
const responder = (datos, estado = 200) =>
  new Response(JSON.stringify(datos), { status: estado, headers: { "content-type": "application/json", "cache-control": "no-store" } });

async function leerDatos(env, origen) {
  const r = await env.ASSETS.fetch(new Request(origen + "/datos.js"));
  if (!r.ok) throw new Error("No se puede leer datos.js");
  const texto = await r.text();
  const numero = nombre => {
    const m = texto.match(new RegExp("^\\s*" + nombre + ":\\s*(\\d+(?:\\.\\d+)?)\\s*,", "m"));
    if (!m) throw new Error("Falta en datos.js: " + nombre);
    return Number(m[1]);
  };
  const centimos = nombre => Math.round(numero(nombre) * 100);
  return { botella: centimos("precio"), caja: centimos("precioCaja"), porCaja: numero("botellasPorCaja"),
    envio: centimos("envio"), gratisDesde: centimos("envioGratisDesde") };
}

async function crearPago(env, campos) {
  const r = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { authorization: "Bearer " + env.STRIPE_KEY, "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(campos).toString()
  });
  return { ok: r.ok, datos: await r.json() };
}

async function pagar(request, env, url) {
  if (request.headers.get("origin") !== url.origin) return responder({ error: "origen" }, 403);
  if (!env.STRIPE_KEY) return responder({ error: "sin configurar" }, 503);
  let pedido;
  try { pedido = await request.json(); } catch { return responder({ error: "pedido" }, 400); }
  const formato = pedido?.formato, cantidad = pedido?.cantidad;
  if (!["botella", "caja"].includes(formato) || !Number.isInteger(cantidad) || cantidad < 1 || cantidad > 120)
    return responder({ error: "pedido" }, 400);

  const d = await leerDatos(env, url.origin);
  const unidad = formato === "caja" ? d.caja : d.botella;
  const vino = unidad * cantidad;
  if (formato === "botella" && vino > d.caja) return responder({ error: "mejor caja" }, 400);
  const envio = vino >= d.gratisDesde ? 0 : d.envio;

  const campos = {
    mode: "payment",
    locale: "es",
    success_url: url.origin + "/gracias",
    cancel_url: url.origin + "/vino" + (formato === "caja" ? "#caja" : ""),
    "line_items[0][quantity]": cantidad,
    "line_items[0][price_data][currency]": "eur",
    "line_items[0][price_data][unit_amount]": unidad,
    "line_items[0][price_data][tax_behavior]": "inclusive",
    "line_items[0][price_data][product_data][name]": formato === "caja" ? `Caja de ${d.porCaja} botellas de Vino Mencía J. Carcelén` : "Botella de Vino Mencía J. Carcelén",
    "shipping_address_collection[allowed_countries][0]": "ES",
    "phone_number_collection[enabled]": "true",
    "shipping_options[0][shipping_rate_data][type]": "fixed_amount",
    "shipping_options[0][shipping_rate_data][display_name]": envio ? "Envío estándar" : "Envío gratis",
    "shipping_options[0][shipping_rate_data][tax_behavior]": "inclusive",
    "shipping_options[0][shipping_rate_data][fixed_amount][currency]": "eur",
    "shipping_options[0][shipping_rate_data][fixed_amount][amount]": envio,
    "custom_text[submit][message]": "Al pagar confirmas que eres mayor de 18 años.",
    "metadata[formato]": formato,
    "metadata[cantidad]": cantidad
  };
  // Casilla para códigos de descuento: solo en la caja
  if (formato === "caja") campos["allow_promotion_codes"] = "true";

  let r = await crearPago(env, { ...campos, "automatic_tax[enabled]": "true" });
  // Si el cálculo de IVA de Stripe no está disponible, se cobra lo mismo sin desglosarlo.
  if (!r.ok && /tax/i.test((r.datos.error?.param || "") + (r.datos.error?.message || ""))) {
    console.warn("Sin IVA automático:", r.datos.error?.message);
    r = await crearPago(env, campos);
  }
  if (!r.ok || !r.datos.url) {
    console.error("Stripe:", r.datos.error?.type, r.datos.error?.code, r.datos.error?.message);
    return responder({ error: "stripe" }, 502);
  }
  return responder({ url: r.datos.url });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/pagar") {
      if (request.method === "GET") return responder({ activo: Boolean(env.STRIPE_KEY) });
      if (request.method !== "POST") return responder({ error: "método" }, 405);
      try { return await pagar(request, env, url); }
      catch (e) { console.error(e.message); return responder({ error: "servidor" }, 500); }
    }
    return env.ASSETS.fetch(request);
  }
};
