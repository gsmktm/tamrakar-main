# FocusList — Puter.js To‑Do App

A zero-backend to-do list built with vanilla HTML/CSS/JavaScript and Puter.js.

## Features

- Add, edit, complete, and delete tasks
- Due dates and low/normal/high priorities
- All / Active / Completed filters
- Search
- Completion, due-today, and high-priority stats
- Local-first persistence with `localStorage`
- Puter account sign-in and per-user cloud sync via `puter.kv`
- Local tasks migrate into Puter on first sign-in if the cloud list is empty
- Responsive UI

## Run locally

Puter.js applications should be served over HTTP rather than opened directly with `file://`.

From this folder, run one of these:

```bash
python3 -m http.server 8080
```

or

```bash
npx serve .
```

Then open:

```text
http://localhost:8080
```

## Puter.js integration

The app loads:

```html
<script src="https://js.puter.com/v2/"></script>
```

Cloud persistence uses one KV key:

```js
const CLOUD_KEY = "focuslist.tasks.v1";
await puter.kv.set(CLOUD_KEY, tasks, { disableSharing: true });
const tasks = await puter.kv.get(CLOUD_KEY);
```

Authentication is explicit from the **Sign in to Puter** button using `puter.auth.signIn()`.

## Files

- `index.html` — app structure and Puter.js CDN
- `style.css` — responsive interface
- `app.js` — task state, local persistence, Puter auth, cloud KV sync

## Deploy

This is a static site, so it can be deployed to Puter Hosting or any static host that serves it over HTTPS/HTTP.

Puter developer docs: https://developer.puter.com
