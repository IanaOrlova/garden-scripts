// Builds the Webflow-ready flora.js from the read-only original.
// Usage: node build.mjs v1.0.0   (the tag the texture URL will point to; tag the commit with the same name)
// Source: ../webflow-agent/_source/flora.js (never edited). Output: ./flora.js (served by jsDelivr).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const tag = process.argv[2];
if (!/^v\d+\.\d+\.\d+$/.test(tag ?? '')) {
  console.error('Give the version tag: node build.mjs v1.0.0');
  process.exit(1);
}

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const textureUrl = `https://cdn.jsdelivr.net/gh/IanaOrlova/garden-scripts@${tag}/flora.webp`;
let src = readFileSync(here('../webflow-agent/_source/flora.js'), 'utf8');

// Each fix must match exactly once, so a changed original fails loudly instead of shipping half-fixed.
const fixes = [
  // Absolute texture URL (a relative path breaks on Webflow pages) + CORS, or WebGL rejects the cross-origin image.
  ["im.src='img/flora.webp'", `im.crossOrigin='anonymous';im.src='${textureUrl}'`],
  // Layout modes on the site's breakpoints: mobile ≤ 479, tablet 480–991 (landscape phones get the
  // tablet layout), desktop ≥ 992 (the original uses 768 / 1024).
  ['m=W<=768,tb=!m&&W<=1024', 'm=W<=479,tb=!m&&W<=991'],
  // The vine in the open menu: phone size up to 479.
  ['const s=W<=768?1:1.3', 'const s=W<=479?1:1.3'],
  ['k:(W<=768?.56:.74)', 'k:(W<=479?.56:.74)'],
  // Stack icon: on Webflow it is an <img> (Stack item Icon prop), not an svg inside h3;
  // without img in the selector querySelector returns null and plant() throws.
  ["querySelector('h3 svg,h3 i')", "querySelector('h3 svg,h3 i,img')"],
];
for (const [from, to] of fixes) {
  const count = src.split(from).length - 1;
  if (count !== 1) {
    console.error(`Expected "${from}" once in the original, found ${count}. Update build.mjs.`);
    process.exit(1);
  }
  src = src.replace(from, to);
}

// Work tabs can hide every card (an empty "Workflows" tab). flora reads the first visible card in three
// places (ivy, the #over vine on mobile and on desktop) and throws on an empty list, so all reads go through cards(),
// which falls back to the .grid box itself. Expected exactly three times in the original.
const cardsSel = "$$('.grid article:not([hidden])')";
const cardsCount = src.split(cardsSel).length - 1;
if (cardsCount !== 3) {
  console.error(`Expected the visible-cards selector three times in the original, found ${cardsCount}. Update build.mjs.`);
  process.exit(1);
}
src = src.split(cardsSel).join('cards()');

// Own scope: on Webflow the global $ is jQuery, so flora gets its own $ / $$ and declares no globals.
// Page scripts ask flora to re-measure (e.g. after the project filter) with:
//   document.dispatchEvent(new Event('flora:relayout'))
const out = `/* flora.js ${tag}: built by build.mjs from the original, do not edit by hand */
(() => {
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const cards=()=>{const v=$$('.grid article:not([hidden])');return v.length?v:$$('.grid').slice(0,1)};
${src.trimEnd()}
document.addEventListener('flora:relayout',()=>{if(ok){W=0;size()}});
})();
`;
writeFileSync(here('./flora.js'), out);
console.log(`flora.js built for ${tag}; texture: ${textureUrl}`);
