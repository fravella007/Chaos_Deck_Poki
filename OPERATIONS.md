# Operazioni CHAOS DECK

## Sospensione non distruttiva

Per sospendere il sito senza eliminare il progetto, disabilitare la visibilità dal provider di hosting oppure fermare il processo backend. Questa operazione conserva codice, database e versioni; il servizio può essere riattivato dalla stessa impostazione.

Per una sospensione temporanea durante una verifica, usare una preview o un ambiente staging. Per ripristinare una release precedente, usare la cronologia versioni del repository o del provider di hosting.

## Pulizia automatica delle stanze vuote

Il progetto include l’endpoint `POST /api/scheduled/cleanupEmptyRooms`. In produzione deve essere chiamato da un cron esterno ogni cinque minuti, usando un header segreto configurato dal provider e dal server. L’endpoint è idempotente: considera solo stanze in stato `waiting`, verifica che il gioco associato non abbia giocatori e riutilizza la cancellazione a cascata già esistente.

Esempio generico con `curl` e cron:

```cron
*/5 * * * * curl -fsS -X POST https://api.example.com/api/scheduled/cleanupEmptyRooms -H 'x-cleanup-secret: CHANGE_ME' >/dev/null
```

Configura il segreto sul backend e nel job del provider senza inserirlo nel frontend o nella ZIP CrazyGames. Il job deve essere attivato solo dopo che il backend è pubblicamente raggiungibile in HTTPS.
