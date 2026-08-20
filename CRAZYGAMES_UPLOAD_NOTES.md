# CrazyGames upload notes

Fonti ufficiali consultate il 19 agosto 2026:

- https://docs.crazygames.com/requirements/technical/
  - CrazyGames richiede percorsi relativi per i file del bundle.
  - Limite massimo Basic Implementation: 250 MB totali, 1500 file; download iniziale massimo 50 MB, 20 MB per mobile homepage.
  - La build deve essere compatibile con Chrome/Edge e con mouse, tastiera e touch quando il mobile è supportato.
- https://docs.crazygames.com/sdk/html5-v2/intro/
  - L'SDK HTML5 può essere incluso nell'head tramite `https://sdk.crazygames.com/crazygames-sdk-v2.js`.
  - Gli ambienti localhost/127.0.0.1 sono `local`; i domini CrazyGames sono `crazygames`; altri domini possono risultare `disabled`.
- https://docs.crazygames.com/resources/html5/common-fixes/
  - La documentazione tratta soprattutto problemi UX di scroll/eventi, non il caricamento ZIP.
- https://developer.crazygames.com/
  - Il Developer Portal riceve i file del gioco e una cover image per la submission.

Diagnosi iniziale: l'archivio locale verificato contiene `index.html` alla root, `assets/` e `audio/`, senza livelli intermedi `dist/` o `public/`. Il 404 del portale potrebbe quindi dipendere dal flusso di upload/preview o dalla selezione dell'entry file, non dalla struttura locale; va verificato se l'utente ha caricato l'archivio ZIP completo oppure file singoli e quale entrypoint è stato selezionato.

Controllo portale effettuato il 19 agosto 2026: `https://developer.crazygames.com/` ha mostrato “Developer Portal is temporarily unavailable” con pulsante Retry. Non è stato possibile accedere alla submission dell’utente né ottenere il file/percorso preciso del 404. Questo impedisce di confermare che il 404 provenga dal bundle; la ZIP locale resta verificata con `index.html` primo elemento, 9 file e audio presenti.
