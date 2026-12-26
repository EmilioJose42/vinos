{
  const euros = n => n.toLocaleString("es-ES", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }) + " €";
  const enlace = t => "https://wa.me/" + DATOS.whatsapp + "?text=" + encodeURIComponent(t);
  const poner = (dato, valor) => document.querySelectorAll(`[data-dato="${dato}"]`).forEach(e => { e.textContent = euros(valor); });
  poner("precio", DATOS.precio);
  poner("caja", DATOS.precioCaja);
  const nBot = DATOS.botellasPorCaja;
  if (nBot) {
    document.querySelectorAll("[data-nombre-caja]").forEach(e => { e.textContent = `Caja de ${nBot} botellas`; });
    document.querySelectorAll("[data-por-caja]").forEach(e => { e.textContent = `por caja de ${nBot} botellas`; });
  }
  poner("envio", DATOS.envio);
  poner("gratis", DATOS.envioGratisDesde);
  document.querySelectorAll("a[data-consulta]").forEach(a => { a.href = enlace("Hola, tengo una consulta sobre vuestro vino."); });

  const form = document.getElementById("pedido");
  if (form) {
    const campo = document.getElementById("cantidad");
    const boton = document.getElementById("pedir");
    const cantidad = () => Math.min(120, Math.max(1, Math.round(Number(campo.value)) || 1));
    const esCaja = () => form.elements.formato.value === "caja";
    let pagoExacto = false; // true cuando el servidor puede crear el pago con la cantidad elegida
    const calcular = () => {
      const n = cantidad();
      const caja = esCaja();
      document.getElementById("foto-botella").hidden = caja;
      document.getElementById("foto-caja").hidden = !caja;
      const vino = n * (caja ? DATOS.precioCaja : DATOS.precio);
      const envio = vino >= DATOS.envioGratisDesde ? 0 : DATOS.envio;
      document.getElementById("t-vino").textContent = euros(vino);
      document.getElementById("t-envio").textContent = envio ? euros(envio) : "Gratis";
      document.getElementById("t-total").textContent = euros(vino + envio);
      // Pago con tarjeta: cada enlace de Stripe empieza con una cantidad distinta
      const mejorCaja = !caja && vino > DATOS.precioCaja;
      const inicial = !caja && !envio ? Math.ceil(DATOS.envioGratisDesde / DATOS.precio) : 1;
      const pagar = document.getElementById("pagar");
      pagar.hidden = mejorCaja;
      pagar.href = caja ? DATOS.pagoCaja : envio ? DATOS.pagoBotellaConEnvio : DATOS.pagoBotellaEnvioGratis;
      document.getElementById("mejor-caja").hidden = !mejorCaja;
      const aviso = document.getElementById("aviso-cantidad");
      aviso.hidden = pagoExacto || mejorCaja || n === inicial;
      aviso.textContent = `Al pagar con tarjeta, cambia la cantidad a ${n} en la página de pago (pulsa «Cant. ${inicial}»).`;
      const unidad = caja ? "caja" : "botella";
      const cuantas = n + " " + unidad + (n === 1 ? "" : "s") + (caja && nBot ? ` (de ${nBot} botellas)` : "");
      boton.href = enlace(`Hola, quiero pedir ${cuantas} de Vino Mencía J. Carcelén.\nVino: ${euros(vino)}\nEnvío: ${envio ? euros(envio) : "gratis"}\nTotal: ${euros(vino + envio)}\n\n¿Cómo hacemos el pago y la entrega?`);
    };
    const sumar = d => { campo.value = Math.min(120, Math.max(1, cantidad() + d)); calcular(); };
    document.getElementById("menos").addEventListener("click", () => sumar(-1));
    document.getElementById("mas").addEventListener("click", () => sumar(1));
    campo.addEventListener("input", calcular);
    campo.addEventListener("change", () => { campo.value = cantidad(); calcular(); });
    form.addEventListener("submit", e => { e.preventDefault(); campo.value = cantidad(); calcular(); });
    form.querySelectorAll("[name=formato]").forEach(r => r.addEventListener("change", () => { campo.value = 1; calcular(); }));
    document.getElementById("elegir-caja").addEventListener("click", () => { form.elements.formato.value = "caja"; campo.value = 1; calcular(); });
    const botonPagar = document.getElementById("pagar");
    fetch("/api/pagar").then(r => r.json()).then(r => { pagoExacto = r.activo === true; calcular(); }).catch(() => {});
    botonPagar.addEventListener("click", async e => {
      if (!pagoExacto) return; // sigue el enlace de pago normal
      e.preventDefault();
      if (botonPagar.dataset.ocupado) return;
      botonPagar.dataset.ocupado = "1";
      botonPagar.textContent = "Abriendo el pago…";
      try {
        const r = await fetch("/api/pagar", { method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ formato: form.elements.formato.value, cantidad: cantidad() }) });
        const { url } = await r.json();
        if (!r.ok || !url) throw new Error();
        location.href = url;
      } catch {
        // Si algo falla, se usa el enlace normal y se avisa si hay que cambiar la cantidad
        pagoExacto = false;
        calcular();
        delete botonPagar.dataset.ocupado;
        botonPagar.textContent = "Pagar con tarjeta";
        if (document.getElementById("aviso-cantidad").hidden) location.href = botonPagar.href;
      }
    });
    window.addEventListener("pageshow", () => { delete botonPagar.dataset.ocupado; botonPagar.textContent = "Pagar con tarjeta"; });
    if (location.hash === "#caja") form.elements.formato.value = "caja";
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
      image: web + "img/mencia-botella-1024.webp",
      brand: { "@type": "Brand", name: "J. Carcelén" },
      offers: [["Botella", DATOS.precio, "vino"], [nBot ? `Caja de ${nBot} botellas` : "Caja", DATOS.precioCaja, "vino#caja"]].map(([name, precio, ruta]) => ({
        "@type": "Offer", name, url: web + ruta, price: precio.toFixed(2), priceCurrency: "EUR",
        availability: "https://schema.org/InStock", seller: { "@type": "Organization", name: "J. Carcelén Vinos y Aceites" } }))
    });
    document.head.append(ficha);
  }
}
