# garden-scripts

Scripts for the garden Webflow site, served by jsDelivr.

| File | What |
|---|---|
| `flora-main.js` | loads the plants: runs `flora.js` unchanged in a Web Worker on OffscreenCanvas (the page never waits for the plants); browsers without WebGL2 in workers get `flora.js` on the main thread; `?flora=classic` forces that for comparison |
| `flora.js` | WebGL plants, **built** by `build.mjs` — do not edit by hand; loaded by `flora-main.js` |
| `flora.webp` | plant texture atlas loaded by `flora.js` on desktop (copy of `../webflow-agent/_source/flora.webp`) |
| `flora-2k.webp` | the same atlas at 2048×1536 for screens ≤ 991 px (command in `build.mjs`); remake it when `flora.webp` changes |
| `build.mjs` | builds `flora.js` from `../webflow-agent/_source/flora.js` |
| `flow.js` | automation block in the Process section: the spark that runs along the track and lights the nodes. Plain source, no build |
| `lead-chat.js` | lead chat widget: 4 questions (en / uk), sends the answers to a webhook. Plain source, no build |
| `lead-chat.css` | its styles, loaded by `lead-chat.js` from the same folder |

## Use in Webflow
Site settings → Custom code → Footer code:
```html
<script src="https://cdn.jsdelivr.net/gh/IanaOrlova/garden-scripts@v1.9.0/flora-main.js" defer></script>
<script src="https://cdn.jsdelivr.net/gh/IanaOrlova/garden-scripts@v1.7.0/flow.js" defer></script>
<script src="https://cdn.jsdelivr.net/gh/IanaOrlova/garden-scripts@v1.4.4/lead-chat.js" data-webhook="https://…" defer></script>
<!-- On garden the chat is added by a small loader after the page load instead (sites/garden/code/footer.html); it sets the same src and data-webhook. -->
```
The webhook address lives only in `data-webhook`, not in this repo. For flora, the page needs `<canvas id="gl" aria-hidden="true"></canvas>` and `<canvas id="over" aria-hidden="true"></canvas>` (Embed) and the frozen classes from `webflow-agent/sites/garden/spec.md`.

## Release a new version
1. Flora changed: `node build.mjs v1.0.1` (it also checks that every page selector flora reads is in the `SEL` list of `flora-main.js`, and stops if not) (the texture URL inside points to the same tag). Only the chat changed: skip this step and leave the flora URL in Webflow as it is.
2. Commit, then `git tag v1.0.1`, `git push` and `git push origin v1.0.1` (a plain tag is not pushed by `--follow-tags`).
3. In Webflow change the version in the script URL.

Never move an existing tag: jsDelivr caches tagged files permanently.
