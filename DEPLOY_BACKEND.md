# Deploy backend multiplayer CHAOS DECK

## Piattaforma consigliata

Per questa architettura il backend multiplayer è operativo su **Render** all’indirizzo `https://chaos-deck-api.onrender.com`, mentre il database MySQL è separato su **Aiven**. Render esegue il servizio Node/Express+tRPC; Aiven fornisce il database. Il backend usa la stringa di connessione Aiven completa come `DATABASE_URL`.

## Passaggi Render + Aiven

1. Mantieni il servizio backend Render esistente `chaos-deck-api`.
2. Mantieni il database MySQL su Aiven e copia la stringa TLS completa nel valore `DATABASE_URL` del servizio Render.
3. Imposta il Build Command su `npm install && npm run build` e lo Start Command su `npm start`.
4. Inserisci nel servizio backend queste variabili:

```env
DATABASE_URL=<MYSQL_URL del servizio MySQL>
JWT_SECRET=<segreto casuale lungo>
PORT=<porta fornita da Render>
CORS_ORIGINS=https://www.crazygames.com,https://<eventuale-dominio-frontend>,https://<eventuale-origin-poki-personalizzato>
```

Il server usa `process.env.PORT` in produzione e ascolta su `0.0.0.0`. Gli origin HTTPS `*.crazygames.com` e `*.poki.com` sono riconosciuti automaticamente; per origin personalizzati o preview del portale aggiungerli esplicitamente a `CORS_ORIGINS`. Se il provider assegna automaticamente `PORT`, non sovrascriverla con una porta fissa.

5. Esegui la migrazione dello schema sul database con `npm run db:push` da un ambiente che possiede le variabili Aiven, oppure applica le migrazioni secondo la procedura del provider.
6. Controlla `https://chaos-deck-api.onrender.com/health`. La risposta deve contenere `{"ok":true,"service":"chaos-deck","multiplayer":"trpc"}`.

## Build CrazyGames con multiplayer reale

Il backend pubblico operativo è `https://chaos-deck-api.onrender.com`. Crea il frontend online con:

```bash
VITE_MULTIPLAYER_API_URL=https://chaos-deck-api.onrender.com npm run build
```

Il valore è l’URL base del backend; il client aggiunge automaticamente `/api/trpc`, quindi le richieste multiplayer usano `https://chaos-deck-api.onrender.com/api/trpc`. Il risultato destinato a CrazyGames è `dist/public/`. Per il pacchetto root-level:

```bash
cd dist/public
zip -r ../../chaos-deck-crazygames-final.zip index.html assets audio
```

Se `VITE_MULTIPLAYER_API_URL` non è impostata, il frontend non tenta chiamate locali e mostra semplicemente che il multiplayer online non è configurato.

## Backend production

La build completa produce `dist/index.js` e `dist/public/`. Per avviare il backend:

```bash
npm start
```

Variabili minime richieste in produzione: `DATABASE_URL`, `JWT_SECRET` e `PORT`. Non inserire segreti nella ZIP CrazyGames o nel frontend.
