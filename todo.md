# Project TODO

- [x] Preservare la versione completa allegata di CHAOS DECK senza ricreare il progetto o alterare backend, grafica, regole e gameplay.
- [x] Correggere i percorsi degli audio MP3 per locale, build statica e iframe CrazyGames usando la base della pagina HTML iniziale.
- [x] Impedire `game.leaveGame` in modalità statica senza backend e pulire lo stato locale prima del ritorno al menu.
- [x] Mantenere invariato il percorso multiplayer reale quando il backend è configurato.
- [x] Eseguire `pnpm check`, suite completa e build CrazyGames.
- [x] Eseguire build production completa con `dist/index.js` e `dist/public`.
- [x] Verificare `dist/public/audio/home.mp3`, `game.mp3` e `lobby.mp3` con risposte HTTP 200.
- [x] Verificare dal browser che gli audio siano richiesti da `/audio/` anche sulla route `/game/1`.
- [x] Verificare dal browser il ritorno al menu senza 403, parsing JSON error o chiamata statica a `game.leaveGame`.

- [x] Sostituire ogni riferimento operativo al provider precedente con `https://chaos-deck-api.onrender.com`.
- [x] Verificare mapping automatico dell’URL base Render verso `https://chaos-deck-api.onrender.com/api/trpc`.
- [x] Generare build Deploy online non-standalone senza eliminare il multiplayer reale.
- [x] Verificare bundle finale senza URL del provider precedente e senza creare la ZIP CrazyGames.

- [x] Separare lo script `build` online da `build:crazygames`, rimuovendo il flag statico dalla build Deploy.
- [x] Rieseguire audit finale pulito di sorgenti, documentazione e bundle senza URL del provider precedente e con host Render presente.

- [x] Generare esclusivamente `npm run build:crazygames` dalla versione corrente.
- [x] Verificare asset, audio, percorsi relativi e assenza di richieste locali/riferimenti vietati nella build CrazyGames.
- [x] Creare `chaos-deck-crazygames-final.zip` con `index.html` direttamente alla root e validare struttura, segreti e contenuto.

- [x] Diagnosticare il 404 segnalato durante il caricamento della ZIP su CrazyGames.
- [x] Verificare entrypoint, base URL, fallback SPA e struttura root-level del pacchetto.
- [x] Applicare solo la correzione minima necessaria e rigenerare/verificare la ZIP CrazyGames.

- [x] Riprodurre il 404 in modo deterministico o ottenere dal portale CrazyGames il file/percorso richiesto.
- [x] Verificare esplicitamente entrypoint e routing SPA del pacchetto finale sulle route `/` e `/game/1`.
- [x] Applicare il fix minimo confermato: pacchetto flat con avvio da `index.html`; nessuna modifica al backend o alle route client-side necessaria.

- [x] Creare variante CrazyGames flat con tutti i file alla root per l’uploader che appiattisce le directory.
- [x] Aggiornare e verificare i riferimenti HTML/JS/CSS/audio della variante flat senza modificare Deploy o Render.
- [x] Testare la variante flat via HTTP e consegnare il pacchetto/file compatibile con upload singolo.

- [x] Creare e validare una nuova ZIP CrazyGames flat con tutti i file direttamente alla root.

- [x] Rinominare i file flat non HTML con nomi chiari e aggiornare tutti i riferimenti interni.
- [x] Verificare che `index.html` punti ai nuovi nomi e che JavaScript, CSS, immagine e audio rispondano dalla root.
- [x] Creare la nuova ZIP flat rinominata e validarla senza modificare Render o Deploy.

- [x] Verificare requisiti ufficiali Poki per giochi HTML5, iframe, asset e SDK.
- [x] Auditare la build CrazyGames flat e la configurazione Render per individuare adattamenti necessari a Poki.
- [x] Adattare solo packaging, integrazione Poki e configurazione multiplayer se richiesto, mantenendo gameplay e backend.
- [x] Eseguire build/test/audit e preparare pacchetto Poki senza node_modules o segreti.
- [x] Documentare passaggi di pubblicazione Poki e variabili Render/frontend necessarie.

- [x] Integrare Poki SDK in modo opzionale con loading/gameplay/ad events e fallback locale sicuro.
- [x] Rimuovere dalla build Poki il caricamento di CrazyGames SDK e font CDN esterni non necessari.
- [x] Proteggere tutti gli accessi applicativi localStorage/sessionStorage per modalità incognito e verificare l’audit senza accessi diretti residui.
- [x] Aggiungere filtro nickname conforme alle linee guida Poki senza cambiare il gameplay, con controllo client e server-side sul flusso guest.
- [x] Documentare privacy statement richiesta dal multiplayer Render e il pacchetto Poki; resta da inserire l’URL definitivo nel portale.

- [ ] Auditare il backend attualmente incluso e identificare i riferimenti alla configurazione vecchia.
- [ ] Aggiornare il backend incluso e la configurazione Render senza alterare gameplay o grafica.
- [ ] Verificare che la build Poki punti al backend Render corrente e non alla configurazione vecchia.
- [ ] Creare e validare la ZIP piatta Poki con `index.html`, `assets/` e `audio/` alla radice.
- [ ] Consegnare ZIP, URL backend da usare e istruzioni di deployment aggiornate.
