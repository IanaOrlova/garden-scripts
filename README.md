# garden-scripts

Scripts for the garden Webflow site, served by jsDelivr.

| File | What |
|---|---|
| `flora-main.js` | **experimental, not used on the site** (scrolling jittered on iPhone, reverted to `flora.js` v1.8.0 on 2026-12-22). Loads the plants: runs `flora.js` unchanged in a Web Worker on OffscreenCanvas (the page never waits for the plants); browsers without WebGL2 in workers get `flora.js` on the main thread; `?flora=classic` forces that for comparison |
| `flora.js` | WebGL plants, **built** by `build.mjs` — do not edit by hand; the site loads it directly (tag `v1.11.0`) |
| `flora.webp` | plant texture atlas loaded by `flora.js` on desktop (copy of `../webflow-agent/_source/flora.webp`) |
| `flora-2k.webp` | the same atlas at 2048×1536 for screens ≤ 991 px (command in `build.mjs`); remake it when `flora.webp` changes |
| `flora-lo.webp` | the same atlas at 1024×768, loaded first so plants appear sooner; `flora.js` then swaps in the full atlas (from the original `img/flora-lo.webp`) |
| `build.mjs` | builds `flora.js` from `../webflow-agent/_source/flora.js` |
| `flow.js` | automation block in the Process section: the spark that runs along the track and lights the nodes. Plain source, no build |
| `lead-chat.js` | lead chat widget: 4 questions (en / uk), sends the answers to a webhook. Plain source, no build |
| `lead-chat.css` | its styles, loaded by `lead-chat.js` from the same folder |

## Use in Webflow
Site settings → Custom code → Footer code:
```html
<script src="https://cdn.jsdelivr.net/gh/IanaOrlova/garden-scripts@v1.11.0/flora.js" defer></script>
<script src="https://cdn.jsdelivr.net/gh/IanaOrlova/garden-scripts@v1.7.0/flow.js" defer></script>
<script src="https://cdn.jsdelivr.net/gh/IanaOrlova/garden-scripts@v1.4.4/lead-chat.js" data-webhook="https://…" defer></script>
<!-- On garden the chat is added by a small loader after the page load instead (sites/garden/code/footer.html); it sets the same src and data-webhook. -->
```
The webhook address lives only in `data-webhook`, not in this repo. Optional `data-analytics="https://…"` (the page analytics webhook): the chat sends its funnel there as `widget_action` events (answers per step, name-only contact, restart, close, `chat_submitted` once per lead, `chat_failed`; list in the header of `lead-chat.js`), never the answers. For flora, the page needs `<canvas id="gl" aria-hidden="true"></canvas>` and `<canvas id="over" aria-hidden="true"></canvas>` (Embed) and the frozen classes from `webflow-agent/sites/garden/spec.md`.

## Release a new version
1. Flora changed: `node build.mjs v1.0.1` (it also checks that every page selector flora reads is in the `SEL` list of the experimental `flora-main.js`, and stops if not) (the texture URL inside points to the same tag). Only the chat changed: skip this step and leave the flora URL in Webflow as it is.
2. Commit, then `git tag v1.0.1`, `git push` and `git push origin v1.0.1` (a plain tag is not pushed by `--follow-tags`).
3. In Webflow change the version in the script URL.

Never move an existing tag: jsDelivr caches tagged files permanently.
