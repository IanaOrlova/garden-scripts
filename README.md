# garden-scripts

Scripts for the garden Webflow site, served by jsDelivr.

| File | What |
|---|---|
| `flora.js` | WebGL plants, **built** by `build.mjs` — do not edit by hand |
| `flora.webp` | plant texture atlas loaded by `flora.js` (copy of `../webflow-agent/_source/flora.webp`) |
| `build.mjs` | builds `flora.js` from `../webflow-agent/_source/flora.js` |

## Use in Webflow
Site settings → Custom code → Footer code:
```html
<script src="https://cdn.jsdelivr.net/gh/IanaOrlova/garden-scripts@v1.0.0/flora.js" defer></script>
```
The page needs `<canvas id="gl" aria-hidden="true"></canvas>` and `<canvas id="over" aria-hidden="true"></canvas>` (Embed) and the frozen classes from `webflow-agent/sites/garden/spec.md`.

## Release a new version
1. `node build.mjs v1.0.1` (the texture URL inside points to the same tag).
2. Commit, then `git tag v1.0.1`, `git push` and `git push origin v1.0.1` (a plain tag is not pushed by `--follow-tags`).
3. In Webflow change the version in the script URL.

Never move an existing tag: jsDelivr caches tagged files permanently.
