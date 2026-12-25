{
  const euros = n => n.toLocaleString("es-ES", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }) + " €";
  const enlace = t => "https://wa.me/" + DATOS.whatsapp + "?text=" + encodeURIComponent(t);
  const poner = (dato, valor) => document.querySelectorAll(`[data-dato="${dato}"]`).forEach(e => { e.textContent = euros(valor); });
  poner("precio", DATOS.precio);
  poner("envio", DATOS.envio);
  poner("gratis", DATOS.envioGratisDesde);
  document.querySelectorAll("a[data-consulta]").forEach(a => { a.href = enlace("Hola, tengo una consulta sobre vuestro vino."); });

  const form = document.getElementById("pedido");
  if (form) {
    const campo = document.getElementById("cantidad");
    const boton = document.getElementById("pedir");
    const cantidad = () => Math.min(120, Math.max(1, Math.round(Number(campo.value)) || 1));
    const calcular = () => {
      const n = cantidad();
      const vino = n * DATOS.precio;
      const envio = vino >= DATOS.envioGratisDesde ? 0 : DATOS.envio;
      document.getElementById("t-vino").textContent = euros(vino);
      document.getElementById("t-envio").textContent = envio ? euros(envio) : "Gratis";
      document.getElementById("t-total").textContent = euros(vino + envio);
      const botellas = n === 1 ? "1 botella" : n + " botellas";
      boton.href = enlace(`Hola, quiero pedir ${botellas} de Vino Mencía J. Carcelén.\nVino: ${euros(vino)}\nEnvío: ${envio ? euros(envio) : "gratis"}\nTotal: ${euros(vino + envio)}\n\n¿Cómo hacemos el pago y la entrega?`);
    };
    const sumar = d => { campo.value = Math.min(120, Math.max(1, cantidad() + d)); calcular(); };
    document.getElementById("menos").addEventListener("click", () => sumar(-1));
    document.getElementById("mas").addEventListener("click", () => sumar(1));
    campo.addEventListener("input", calcular);
    campo.addEventListener("change", () => { campo.value = cantidad(); calcular(); });
    form.addEventListener("submit", e => { e.preventDefault(); campo.value = cantidad(); calcular(); });
    calcular();
  }

  // Datos del vino para Google (usa el precio de datos.js)
  if (form) {
    const web = "https://jcarcelenvinosyaceites.es/";
    const ficha = document.createElement("script");
    ficha.type = "application/ld+json";
    ficha.textContent = JSON.stringify({
      "@context": "https://schema.org", "@type": "Product",
      name: "Vino Mencía J. Carcelén",
      description: "Vino tinto 100% Mencía de la Ribeira Sacra, 13% vol.",
      image: web + "img/botella-1200.webp",
      brand: { "@type": "Brand", name: "J. Carcelén" },
      offers: { "@type": "Offer", url: web + "vino", price: DATOS.precio.toFixed(2), priceCurrency: "EUR",
        availability: "https://schema.org/InStock", seller: { "@type": "Organization", name: "J. Carcelén Vinos y Aceites" } }
    });
    document.head.append(ficha);
  }
}
