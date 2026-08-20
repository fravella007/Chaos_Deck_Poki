# CHAOS DECK — avvio in localhost

## Prerequisiti

Servono Node.js 22 o una versione compatibile con il progetto e pnpm 10. Il database MySQL/TiDB è necessario per la persistenza completa delle stanze e delle partite; senza database il progetto può avviarsi in modalità locale limitata, ma le funzioni che richiedono persistenza non sono garantite.

## Installazione

Dopo aver estratto l’archivio, apri un terminale nella cartella del progetto ed esegui:

```bash
pnpm install --frozen-lockfile
```

## Configurazione locale

Crea manualmente un file `.env` nella radice del progetto. Non inserire segreti reali nell’archivio condiviso. Una configurazione minima per l’avvio è:

```env
NODE_ENV=development
PORT=3000
JWT_SECRET=replace-with-a-long-local-secret
```

Per la persistenza completa aggiungi una connessione MySQL/TiDB locale:

```env
DATABASE_URL=mysql://user:password@127.0.0.1:3306/chaos_deck
```

Dopo aver creato il database vuoto, applica lo schema con:

```bash
pnpm db:push
```

Il comando genera le migrazioni Drizzle e le applica al database indicato da `DATABASE_URL`. Senza questo passaggio il server può avviarsi, ma la creazione delle stanze e il flusso multiplayer persistente non sono completi.

Login esterni e analytics non sono necessari per giocare in locale: il gioco usa il login guest first-party e la sessione JWT locale. Eventuali API esterne devono essere aggiunte esplicitamente tramite variabili d’ambiente proprie.

## Avvio sviluppo

Esegui:

```bash
pnpm dev
```

Apri quindi `http://localhost:3000`. Se la porta è occupata, il server potrebbe scegliere una porta libera: usa l’URL mostrato dal terminale.

## Verifica tecnica

Per controllare il progetto prima dell’avvio puoi eseguire:

```bash
pnpm check
pnpm test
pnpm build
```

Per avviare la build di produzione locale:

```bash
pnpm build
pnpm start
```

## Limiti della copia locale

La ZIP contiene codice, test, configurazioni, lockfile, migrazioni e asset necessari, ma non include `node_modules`, segreti o database remoto. L’avvio locale è riproducibile dopo `pnpm install` e la configurazione del database; gli account vengono creati localmente tramite il login guest.
