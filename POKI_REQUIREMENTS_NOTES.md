# Poki requirements audit

Fonti ufficiali consultate:

- https://sdk.poki.com/new-requirements.html
- https://sdk.poki.com/html5.html
- https://developers.poki.com/

Requisiti rilevanti per CHAOS DECK:

- Supporto desktop, mobile e tablet; viewport responsive e proporzione widescreen 16:9.
- Compatibilità incognito: localStorage deve essere protetto da try/catch.
- Richieste esterne bloccate per default; il multiplayer con server esterno è un'eccezione, ma richiede una privacy statement aggiornata.
- SDK Poki richiesto per eventi gameplay e pubblicazione: inizializzazione, gameLoadingFinished, gameplayStart, gameplayStop e commercialBreak dove appropriato.
- File iniziale consigliato sotto 8 MB; build pulita senza strumenti di sviluppo o artefatti di test.
- Niente splash screen o pubblicità esterne; solo monetizzazione Poki.
- La pagina deve impedire lo scrolling del viewport durante il gioco.
- Per giochi multiplayer con nickname è richiesto un filtro profanity.
- La build attuale include audio locali e multiplayer Render, ma deve ancora essere auditata per SDK Poki, richieste CDN esterne, localStorage incognito, viewport 16:9, filtro nickname, privacy statement e ad events.

Nota: il backend Render `https://chaos-deck-api.onrender.com` è un server esterno necessario al multiplayer e va mantenuto come eccezione documentata. Aiven resta il database separato.
