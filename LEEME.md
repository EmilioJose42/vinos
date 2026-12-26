# Web de J. Carcelén Vinos y Aceites

Web sencilla, sin WordPress ni base de datos. Los pedidos llegan por WhatsApp.

- **Verla en el ordenador:** abre `index.html` con el navegador.
- **Cambiar precio, envío o número de WhatsApp para pedidos:** edita `datos.js`.
- **Cambiar textos:** edita el archivo `.html` de cada página.
- **Mapa para Google:** `sitemap.xml`. Si añades una página, ponla también ahí.
- **Pago con tarjeta:** `servidor/pagos.js` crea el pago con la cantidad exacta. La clave de Stripe se guarda en Cloudflare como secreto `STRIPE_KEY`; nunca en estos archivos.
