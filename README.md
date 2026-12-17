# WatchVault website

The WatchVault for Mac website (`index.html`) and the web version of the app (`app/`).
Static files only, ready for GitHub Pages.

## Publish on GitHub Pages

1. In GitHub Desktop: **File → Add Local Repository…** → choose this `WatchVault-Site` folder.
   Commit everything, then **Publish repository** (untick "Keep this code private" if you are on a free
   GitHub plan, since Pages for private repositories needs a paid plan).
2. On github.com, open the repository → **Settings → Pages** → **Source: Deploy from a branch** →
   **Branch: main**, folder **/ (root)** → **Save**.
3. After a minute the site is live at `https://<your-username>.github.io/<repository-name>/`
   and the app at `…/app/`.

## Connect the app to iCloud

1. CloudKit Console → `iCloud.com.vassilis.WatchVault` → **Tokens & Keys** → **API Tokens** → **+**.
2. **Sign In Callback:** postMessage. **Allowed Origins:** `https://<your-username>.github.io`
   (just the origin, without the repository name; add your own domain too if you use one).
3. Paste the token into `apiToken` in `app/config.js`, commit and push.
   The token is meant to be public in web pages; it only works from the origins you allow.
4. `environment` in `app/config.js`: `development` for Xcode builds' data, `production` for the DMG builds'
   (deploy the schema to production in CloudKit Console first).

## Your own domain (optional)

Settings → Pages → **Custom domain**, then add that domain to the token's Allowed Origins.

## Try it on your Mac

In Terminal, inside this folder: `python3 -m http.server 8000`, then open http://localhost:8000
(add `http://localhost:8000` to the token's Allowed Origins to sign in locally).
