# Fonti hosting consultate

- Render Node/Express: https://render.com/docs/deploy-node-express-app — documenta la creazione di un Web Service Node, Build Command e Start Command.
- Render MySQL: https://render.com/docs/deploy-mysql — riferimento per il servizio MySQL gestito separatamente quando necessario.
- Aiven MySQL: https://aiven.io/docs/products/mysql — riferimento per il database MySQL esterno usato da questa architettura.

La release separa i servizi: **Render** ospita il backend Node/Express+tRPC all’indirizzo `https://chaos-deck-api.onrender.com`; **Aiven** ospita il database MySQL; il frontend viene compilato e distribuito separatamente. Il client usa `VITE_MULTIPLAYER_API_URL` come URL base e aggiunge automaticamente `/api/trpc`.
