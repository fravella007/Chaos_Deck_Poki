# CrazyGames 404 diagnosis

The flat package has `index.html`, all JavaScript/CSS/image files and the three MP3 files at the root. The flat static server returns HTTP 200 for `/`, the JavaScript/CSS files and all audio files.

A direct request to `/game/1` returns HTTP 404 on a simple static server because the app uses client-side routing and the server has no SPA fallback. Normal in-game navigation uses client-side history and does not require that server route. If the CrazyGames preview opens a deep URL rather than the root entrypoint, the portal must be configured to launch `index.html`, or the game needs a hosting-side SPA fallback; this is separate from the root asset layout.
