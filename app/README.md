# WatchVault for the web

The website version of WatchVault. It signs in with Apple and reads and writes the same private iCloud
collection as the Mac app (container `iCloud.com.vassilis.WatchVault`), so changes made here appear on the Mac
and the other way round. There is no server of its own: these are static files.

## Screens

Overview · All Watches (grid and list, search, sort, filters) · each watch's page (photos, specifications,
valuation, ownership, service history, accuracy, wear, documents, notes) · Cabinet · each Watch Box (arrange by
drag and drop or by clicking a compartment, table surface, new/edit/delete box) · Wishlist · Sold & Traded ·
Wear Diary · Insights · Settings (Dark/Light, the five colour themes, currency, hide values, private display).

You can add and edit watches and their photos, record valuations, services and accuracy readings, log wear,
mark watches sold or traded, manage boxes and the wishlist.

## Connect it to iCloud (one time)

1. Open CloudKit Console (icloud.developer.apple.com) → the `iCloud.com.vassilis.WatchVault` container →
   **Tokens & Keys** → **API Tokens** → **+**.
2. Name it "Website", set **Sign In Callback** to **postMessage**, and under **Allowed Origins** add the
   website's address (for example `https://watchvault.app`, plus `http://localhost:8000` for testing).
3. Copy the token into `apiToken` in `config.js`.
4. `environment` in `config.js`:
   - `development` — the data of WatchVault builds run from Xcode.
   - `production` — the data of the notarised DMG builds. Before switching, deploy the schema to
     production in CloudKit Console (**Schema** → **Deploy Schema Changes**).

## Run it locally

From this folder: `python3 -m http.server 8000`, then open http://localhost:8000.

## Publish

Upload the folder as-is to any static host (the same site that offers the DMG download works).
It must be served over HTTPS.

## Files

- `index.html` — page shell and sign-in screen
- `config.js` — iCloud settings
- `css/app.css` — the app's palette, type scale and layout
- `js/store.js` — CloudKit JS: sign-in, fetching and saving Core Data's mirrored `CD_` records
- `js/model.js` — relationships, totals and the actions (same rules as the Mac app)
- `js/textures.js` — box and table materials
- `js/views/` — the screens
