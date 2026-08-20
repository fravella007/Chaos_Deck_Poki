# Audit copyright e uso commerciale — CHAOS DECK

> **Avvertenza:** sono un’AI, non un avvocato; questa è un’analisi operativa e non un parere legale formale. Prima di pubblicare o monetizzare, fai verificare i punti critici da un professionista se vuoi una certezza giuridica.

## Esito sintetico

Il progetto non contiene, nella directory applicativa esaminata, immagini raster, font personalizzati o file audio locali. L’interfaccia utilizza principalmente React, CSS/Tailwind e icone della libreria `lucide-react`; la logica, i testi, i test e il design dell’arena risultano sviluppati all’interno del progetto. Questi elementi non presentano, dall’ispezione del repository, riferimenti a un franchise esterno o a un asset copiato.

La **musica ambientale** è invece servita da storage tramite la chiave `chaos-deck-ambient-v2_1f6a4e88.mp3`, definita in `server/_core/storageProxy.ts`. Nel repository non è presente un file sorgente locale né una dichiarazione di licenza, autore, prompt, modello o ricevuta di acquisto. Pertanto non posso certificare che la traccia sia originale o generata con diritti commerciali. Questo è il principale punto da chiarire prima della monetizzazione.

| Area | Risultato dell’ispezione | Rischio operativo | Azione consigliata |
|---|---|---:|---|
| Codice e logica di gioco | Codice del progetto, senza attribuzioni a terzi nel repository | Basso, salvo contributi o codice importato da fonti esterne non documentate | Conservare cronologia e documentazione del lavoro |
| UI, CSS, testi e regole | Realizzati nel progetto; nessun asset grafico raster trovato | Basso | Mantenere una copia del checkpoint e dei file sorgente |
| Icone | `lucide-react`, dipendenza open source con licenza propria | Basso, se usata secondo la licenza | Conservare l’elenco licenze delle dipendenze |
| Font | Nessun font custom, `.woff`, `.woff2` o `.ttf` trovato nell’app | Basso | Verificare eventuali font caricati dal browser o dal template prima del rilascio |
| Immagini e video | Nessun file immagine/video applicativo trovato nell’inventario | Basso | Controllare anche eventuali cover caricate nel portale CrazyGames |
| Musica | Asset remoto `chaos-deck-ambient-v2_1f6a4e88.mp3`; provenienza non documentata | **Alto** | Sostituire con traccia propria o con licenza esplicita commerciale e conservare la prova |
| Dipendenze npm | Licenze miste, tra cui MIT, Apache-2.0, ISC, 0BSD e MPL-2.0 OR Apache-2.0 | Basso/medio | Generare e archiviare un NOTICE/manifest delle dipendenze |

## Cosa risulta generato o prodotto nel progetto

È ragionevole considerare **codice applicativo, CSS, testi dell’interfaccia, regole di gioco e test** come materiali sviluppati nel corso del lavoro sul progetto. Tuttavia, “generato da un’AI” non equivale automaticamente a “libero da qualsiasi diritto di terzi” né garantisce in ogni Paese un copyright pieno sull’output puramente generativo. La protezione può dipendere dal contributo umano creativo, dalla giurisdizione, dai dati di input e dai termini del servizio usato per generare il materiale.

Per le immagini, la musica o altri output generativi, occorre verificare i termini del servizio del generatore specifico applicabili alla data di creazione e al piano utilizzato. In assenza di quella verifica non è corretto dichiarare che un asset sia certamente utilizzabile per profitto. Nel caso di CHAOS DECK, la repository non contiene una prova sufficiente per attribuire la traccia audio a una generazione effettuata in questa sessione.

## Dipendenze e licenze

`package.json` dichiara `MIT` per il progetto, ma tale dichiarazione riguarda il pacchetto del progetto e non sostituisce le licenze delle dipendenze. L’elenco locale prodotto con `pnpm licenses list` mostra, tra le altre, licenze Apache-2.0 per componenti AWS, 0BSD per `tslib`, e una licenza duale MPL-2.0/Apache-2.0 per `dompurify`. Le dipendenze vanno mantenute come componenti separati e distribuite secondo i rispettivi testi di licenza; non è necessario rendere il codice proprietario del gioco open source solo perché usa dipendenze MIT o Apache, ma vanno rispettati gli avvisi richiesti.

## CrazyGames e monetizzazione

La documentazione ufficiale CrazyGames distingue **Basic Launch** e **Full Launch**. In Basic Launch l’SDK è opzionale e la monetizzazione è disabilitata; per la Full Launch l’SDK e gli eventi richiesti diventano necessari e si sbloccano le funzioni di monetizzazione. La documentazione indica inoltre che lo sviluppatore mantiene la proprietà del gioco, purché disponga dei diritti di distribuzione necessari. Le regole pubbliche richiedono anche che non vengano usati annunci esterni nel percorso Basic Launch e che, nella Full Launch, la pubblicità passi dall’SDK CrazyGames.

| Scenario | È possibile monetizzare? | Condizione principale |
|---|---:|---|
| Preview/Basic Launch | No, secondo la documentazione CrazyGames | Usare la fase per QA e verifica tecnica |
| Full Launch | Sì, tramite i meccanismi CrazyGames approvati | Integrare SDK e rispettare requisiti ads/SDK |
| Asset AI senza termini verificati | Non raccomandato | Recuperare i termini del generatore e la prova del piano |
| Audio di provenienza ignota | No, finché non chiarito | Sostituire o documentare licenza/autorizzazione |

## Verdetto operativo

**Non ho trovato un problema evidente di copyright nel codice, nella UI CSS o nelle icone usate tramite dipendenze. Non posso però approvare l’intero gioco per la monetizzazione finché la traccia MP3 non viene documentata.** Il fatto che un asset sia stato caricato nello storage WebDev non dimostra che tu possieda i diritti commerciali.

Prima di caricare il gioco, consiglio di: sostituire la traccia con audio composto da te o acquistato da una fonte che conceda esplicitamente uso commerciale in giochi monetizzati; conservare fattura, licenza, URL, data e nome dell’autore; generare un inventario delle licenze npm; controllare che eventuali cover, icone promozionali e screenshot caricati a CrazyGames siano anch’essi originali o licenziati; non usare loghi, nomi, immagini o testi riconducibili a UNO, CrazyGames o altri marchi oltre agli usi consentiti dalle rispettive regole; e verificare nel portale CrazyGames la transizione da Basic Launch a Full Launch.

## Fonti consultate

1. [CrazyGames — Requirements: Introduction](https://docs.crazygames.com/requirements/intro/): Basic Launch, Full Launch, SDK, monetizzazione, requisiti tecnici e diritti di distribuzione.
2. [CrazyGames — FAQ](https://docs.crazygames.com/faq/): proprietà del gioco, preview, Basic Launch e monetizzazione.
3. [CrazyGames — Terms of Service](https://www.crazygames.com/terms-and-conditions): diritti, contenuti e divieto di violare diritti di terzi.
4. [U.S. Copyright Office — Copyright and Artificial Intelligence](https://www.copyright.gov/ai/): copyrightabilità e contributo umano nelle opere contenenti materiale generato dall’AI.

**Data dell’audit:** 17 agosto 2026.
