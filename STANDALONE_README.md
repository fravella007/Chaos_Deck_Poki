# CHAOS DECK — Standalone

Questa copia è pensata per essere eseguita autonomamente in locale. Il gioco non usa portali di login proprietari, analytics proprietari, storage proprietario o plugin runtime proprietari. Il login del player è guest e la sessione è firmata localmente dal server.

## Prerequisiti

Sono necessari Node.js 20 o superiore, pnpm e un database MySQL/TiDB raggiungibile dal computer. Per un avvio solo frontend è possibile aprire il progetto dopo l’installazione; per creare stanze e giocare in multiplayer è necessario configurare il database.

## Installazione

```bash
pnpm install --frozen-lockfile
```

Crea nell’hosting backend un file `.env` o configura le variabili del provider. Sono necessarie `DATABASE_URL`, `JWT_SECRET` e `PORT`; `CORS_ORIGINS` è consigliata per il dominio del frontend se non è un dominio CrazyGames:

```env
DATABASE_URL=mysql://user:password@db-host:3306/chaos_deck
JWT_SECRET=use-a-long-random-production-secret
PORT=8080
CORS_ORIGINS=https://www.crazygames.com,https://game.example.com
```

Il server accetta automaticamente origini HTTPS `crazygames.com` e `*.crazygames.com`. Per domini frontend aggiuntivi, inseriscili in `CORS_ORIGINS` separati da virgola. In produzione `PORT` è obbligatoria e il processo ascolta su `0.0.0.0`; non viene scelta una porta alternativa.

Crea il database vuoto e applica lo schema:

```bash
pnpm db:push
```

## Build standalone per CrazyGames

Per creare il frontend che può essere aperto direttamente da `index.html`, esegui:

```bash
pnpm run build
```

`pnpm build:crazygames` è un alias equivalente per la sola parte Vite. La build ufficiale produce anche il bundle server in `dist/`, ma CrazyGames deve caricare esclusivamente `dist/public`.

Il risultato frontend è `dist/public`. La modalità statica avvia una partita locale contro bot, usa un nickname guest persistito in `localStorage`, non effettua chiamate a `/api/trpc`, non richiede database o login e mostra un avviso informativo per il multiplayer online. Le tracce MP3 `audio/home.mp3`, `audio/lobby.mp3` e `audio/game.mp3` sono incluse nella build e funzionano senza API audio. Per il pacchetto CrazyGames usa esclusivamente il contenuto di `dist/public`, con `index.html` alla radice e la cartella `assets/` accanto:

```bash
cd dist/public
zip -r ../../chaos-deck-crazygames.zip index.html assets
```

Per abilitare il multiplayer reale, costruisci il frontend con l’URL pubblico HTTPS del backend Express+tRPC, senza slash finale:

```bash
VITE_MULTIPLAYER_API_URL=https://api.example.com npm run build
```

Il comando genera entrambi gli output richiesti: `dist/public/` per il frontend CrazyGames e `dist/index.js` per il backend production. Per eseguire il backend esterno:

```bash
npm start
```

Il backend deve ricevere `PORT`, `DATABASE_URL` e `JWT_SECRET`; CrazyGames deve caricare solo `dist/public`, mentre l’URL configurato nel bundle deve puntare al backend esterno.

Il backend di questo progetto mantiene il contratto multiplayer esistente in `server/gameRouter.ts` e viene composto da `server/routers.ts`; l’entrypoint production è `server/_core/index.ts`. Copre creazione e accesso alle stanze, lobby, chat, ready, avvio, stato, turni, pesca, giocata, uscita/rientro, host ed espulsione. In assenza di `VITE_MULTIPLAYER_API_URL`, il gioco resta intenzionalmente offline e mostra che il multiplayer online non è configurato, senza richieste a localhost o API inesistenti. Il codice production non usa OAuth, storage o analytics proprietari.

## Avvio

Per sviluppo locale:

```bash
pnpm dev
```

Apri `http://localhost:3000`. Per la build e l’avvio production del backend:

```bash
VITE_MULTIPLAYER_API_URL=https://api.example.com npm run build
PORT=8080 DATABASE_URL=mysql://user:password@db-host:3306/chaos_deck JWT_SECRET=use-a-long-random-production-secret npm start
```

Il player usa l’autenticazione guest first-party del backend; non sono richiesti account esterni.

## Verifica

```bash
pnpm check
pnpm test -- --run
pnpm build
```

Le API del gioco sono servite dallo stesso processo Express tramite `/api/trpc`. Eventuali servizi esterni futuri devono essere aggiunti esplicitamente tramite variabili d’ambiente generiche; nessun segreto o database remoto è incluso nella ZIP.
