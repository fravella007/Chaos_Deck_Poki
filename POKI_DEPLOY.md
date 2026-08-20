# CHAOS DECK — guida operativa Poki

Questa versione conserva il backend multiplayer Express + tRPC esistente e prepara il client HTML5 per l’inserimento in un iframe Poki. Il gioco può essere caricato come build statica, mentre le stanze online usano il backend Render già operativo.

## Build Poki

Dalla radice del progetto eseguire:

```bash
pnpm install --frozen-lockfile
pnpm run build:poki
```

La build risultante è `dist/public/`. Il pacchetto da consegnare al portale deve avere `index.html` direttamente alla radice del file uploadato, insieme alle cartelle `assets/` e `audio/`. Non includere `node_modules`, file `.env`, segreti, cache o la cartella `dist` come livello intermedio.

La build attuale include:

| Percorso | Funzione |
|---|---|
| `dist/public/index.html` | Entry point HTML5 |
| `dist/public/assets/` | JavaScript, CSS e immagine locale |
| `dist/public/audio/` | `home.mp3`, `lobby.mp3`, `game.mp3` |

## Multiplayer Render

Il frontend Poki è compilato con:

```text
VITE_MULTIPLAYER_API_URL=https://chaos-deck-api.onrender.com
```

Il runtime aggiunge automaticamente `/api/trpc`; le richieste online devono quindi raggiungere:

```text
https://chaos-deck-api.onrender.com/api/trpc
```

Render resta il solo hosting dell’API e Aiven resta il database MySQL. Il client non deve contenere credenziali del database. Per il backend usare il comando previsto dal progetto:

```bash
npm run build
PORT=4175 npm start
```

In produzione Render deve fornire `PORT` dinamicamente. Sono inoltre necessarie le variabili server del backend già documentate in `DEPLOY_BACKEND.md`, tra cui `DATABASE_URL`, `JWT_SECRET` e `CORS_ORIGINS` con il dominio o gli origin autorizzati.

## Poki SDK

Il caricamento del SDK è opzionale e viene effettuato soltanto nella build Poki. Il fallback locale mantiene il gioco funzionante anche quando l’SDK non è disponibile durante sviluppo o anteprima. L’adapter gestisce:

- `gameLoadingStart` e `gameLoadingFinished` durante il caricamento;
- `gameplayStart` e `gameplayStop` durante il ciclo di gioco;
- `commercialBreak` prima dell’avvio della partita;
- `rewardedBreak` come funzione opzionale per future ricompense.

Il client non carica CrazyGames SDK nella build Poki e non usa font CDN esterni.

## Incognito, viewport e audio

Gli accessi a localStorage e sessionStorage del client passano attraverso `client/src/lib/safeStorage.ts`, così il blocco o la disponibilità limitata dello storage non interrompe il gioco. La pagina usa CSS e listener runtime per impedire lo scroll della pagina durante il gioco. I tre MP3 sono locali e i percorsi vengono risolti rispetto alla base dell’iframe, evitando richieste assolute errate.

## Nickname e contenuti generati dagli utenti

La registrazione guest applica un filtro nickname minimo lato client e invita l’utente a scegliere un nome alternativo quando il termine è bloccato. Il filtro non viene applicato al login di account già esistenti, per non impedire il recupero di account validi. Per la submission finale, Poki deve comunque essere informata dell’esistenza della chat lobby e delle funzioni di moderazione disponibili nel prodotto.

## Privacy statement

Poiché il gioco online invia dati di lobby e nickname al backend Render, la submission Poki deve indicare una privacy statement pubblicamente raggiungibile dal dominio definitivo. Non è stato inventato un URL: prima della pubblicazione occorre fornire o pubblicare una pagina che descriva dati trattati, finalità, conservazione, hosting Render/Aiven, contatti del titolare e gestione della chat. Il link va poi inserito nel campo privacy del portale Poki.

## Checklist finale

- [x] `index.html` presente come entry point.
- [x] Asset JavaScript e CSS presenti in `assets/`.
- [x] `home.mp3`, `lobby.mp3` e `game.mp3` presenti in `audio/`.
- [x] Nessun riferimento a Manus, Railway, localhost o CDN font nella build.
- [x] Host Render presente nel bundle.
- [x] Backend multiplayer esistente mantenuto.
- [x] SDK Poki opzionale e fallback sicuro.
- [x] Storage protetto per incognito.
- [x] Filtro nickname minimo integrato.
- [ ] Inserire nel portale l’URL definitivo della privacy statement.
- [ ] Eseguire il test QA Poki sul dominio/iframe fornito dal portale e verificare gli eventi SDK nella console del portale.
