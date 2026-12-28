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
const base = `https://cdn.jsdelivr.net/gh/IanaOrlova/garden-scripts@${tag}`;

// Every screen loads flora-2k.webp: the same atlas at 2048×1536 (UVs are normalized), about 3× lighter to
// download and 4× less work to decode, upload and mipmap. Made from flora.webp with:
//   sharp('flora.webp').resize(2048,1536,{kernel:'lanczos3'}).webp({quality:90,alphaQuality:100,effort:6,smartSubsample:true})
// Desktop used the 4K flora.webp until v1.24.0: its upload (texImage2D + mipmaps) froze the main thread for
// ~300 ms right while the hero wisteria grew (1440 @2x). With the 1.25× canvas cap the 2K atlas looks the same
// (~85 ms). flora.webp stays in the repo, unused.
const textureExpr = `'${base}/flora-2k.webp'`;
let src = readFileSync(here('../webflow-agent/_source/flora.js'), 'utf8');

// Each fix must match exactly once, so a changed original fails loudly instead of shipping half-fixed.
const fixes = [
  // Textures: flora first shows the light flora-lo.webp (1024×768), then swaps in the full atlas.
  // Absolute URLs (a relative path breaks on Webflow pages) + CORS on both images, or WebGL rejects them.
  // window.FLORA_IMG / FLORA_IMG_LO still override (not used on the site).
  ["window.FLORA_IMG||'img/flora.webp'", `window.FLORA_IMG||${textureExpr}`],
  ["SRC.replace(/\\.webp(\\?.*)?$/,'-lo.webp$1')", `'${base}/flora-lo.webp'`],
  ['const im=new Image,hi=', "const im=new Image;im.crossOrigin='anonymous';const hi="],
  ["lo.fetchPriority='high'", "lo.crossOrigin='anonymous';lo.fetchPriority='high'"],
  // Texture swap lo → full: the original sets TEXTURE_MAX_LEVEL after generateMipmap, so the full image gets
  // mip levels 1–3 only (the lo limit) while MAX_LEVEL becomes 5: the texture is incomplete and draws black.
  // Set the limit first, then generate.
  ['gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);', 'gl.UNSIGNED_BYTE,im);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,hi?5:3);gl.generateMipmap(gl.TEXTURE_2D);'],
  // WebGL canvas resolution cap: phones and tablets up to 1.5× device pixels, desktop up to 1.25× (the original
  // uses 2×). On Retina desktops 2× meant a ~2880×2450 canvas redrawn every frame: with grown plants wheel
  // scrolling dropped frames (Playwright, 1440 @2x: 15–18 frames over 50 ms vs 6 at 1.25×). The plants are soft
  // shapes; at 1.25× the edges are only slightly softer.
  ['D=Math.min(devicePixelRatio||1,2)*scale', 'D=Math.min(devicePixelRatio||1,W<=991?1.5:1.25)*scale'],
  // Layout modes on the site's breakpoints: mobile ≤ 479, tablet 480–991 (landscape phones get the
  // tablet layout), desktop ≥ 992 (the original uses 768 / 1024).
  // Since the 2026-12-25 original the case-page branch (flora v1.6.0) repeats the same breakpoints: both are fixed.
  ['m=W<=768,tb=!m&&W<=1024', 'm=W<=479,tb=!m&&W<=991', 2],
  // The vine in the open menu: phone size up to 479.
  ['const s=W<=768?1:1.3', 'const s=W<=479?1:1.3'],
  ['k:(W<=768?.56:.74)', 'k:(W<=479?.56:.74)'],
  // Stack icon: on Webflow it is an <img> (Stack item Icon prop), not an svg inside h3;
  // without img in the selector querySelector returns null and plant() throws.
  ["querySelector('h3 svg,h3 i')", "querySelector('h3 svg,h3 i,img')"],
  // The meadow at the bottom starts once the footer socials are on screen (FT = their bottom + 40 px,
  // set by foot() when plant() measures), not only near the very end of the page (user's request).
  // Desktop flowers wait for 'meadow' (home page and case page), phone flowers for dh-70, the grass for its top + 60.
  ['meadow=dh-120*k', 'meadow=Math.min(dh-120*k,FT=foot())', 2],
  ['trig:dh-70', 'trig:Math.min(dh-70,FT)'],
  ['y+VH>G.y+60', 'y+VH>Math.min(G.y+60,FT)'],
  // A case-style page without the bottom meadow (the one-screen 404): <main data-flora="case" data-flora-meadow="off">
  // keeps the wisteria under the menu and skips the grass and meadow flowers.
  ['grass=[makeGrass(W,dh,m?.62:cl(W/1440,.75,1.1),5)];\n   if(m)meadowM(add,dh);else meadowD(add,dh,k,meadow);',
   'const nm=$(\'[data-flora-meadow="off"]\');grass=nm?[]:[makeGrass(W,dh,m?.62:cl(W/1440,.75,1.1),5)];\n   if(nm);else if(m)meadowM(add,dh);else meadowD(add,dh,k,meadow);'],
  // Shaders compile in the background (KHR_parallel_shader_compile): boot no longer waits for the driver
  // (on a mid Android this was most of a 220–350 ms long task at start). The compile / link status checks and the
  // uniform lookups (both block until the link is done) move to frame(), which skips drawing until both programs
  // report COMPLETION_STATUS_KHR. A failed link hides the canvas, as a throw in boot did. Without the extension
  // (some browsers) everything runs synchronously as before.
  ['gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));',
   'gl.compileShader(o);if(!PSC&&!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));'],
  ['gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))',
   'gl.linkProgram(p);if(PSC)return p;if(!gl.getProgramParameter(p,gl.LINK_STATUS))'],
  ['const prog=(v,f,at)=>{', 'PSC=gl.getExtension(\'KHR_parallel_shader_compile\');const prog=(v,f,at)=>{'],
  ["uP={V:gl.getUniformLocation(pP,'uV')};uL={};for(const n of['uV','uG','uZ','uC','uT'])uL[n]=gl.getUniformLocation(pL,n);",
   "UNI=()=>{uP={V:gl.getUniformLocation(pP,'uV')};uL={};for(const n of['uV','uG','uZ','uC','uT'])uL[n]=gl.getUniformLocation(pL,n)};if(!PSC)UNI();"],
  ['function boot(){', 'let PSC=null,UNI=null;function boot(){'],
  ['requestAnimationFrame(frame);if(!ok||!tex||document.hidden)return;',
   'requestAnimationFrame(frame);if(!ok||!tex||document.hidden)return;if(PSC&&UNI){if(!gl.getProgramParameter(pP,PSC.COMPLETION_STATUS_KHR)||!gl.getProgramParameter(pL,PSC.COMPLETION_STATUS_KHR))return;if(!gl.getProgramParameter(pP,gl.LINK_STATUS)||!gl.getProgramParameter(pL,gl.LINK_STATUS)){console.warn(gl.getProgramInfoLog(pP)||gl.getProgramInfoLog(pL));ok=false;cv.hidden=true;return}UNI();UNI=null}'],
  // Phones (≤ 479) keep the light 1024 px texture and never load the 2K atlas: its upload was a 250–290 ms long task
  // on a mid Android, and at phone plant sizes with the 1.5× canvas cap the difference is hard to see.
  ['hi=()=>{if(!im.src)im.src=SRC}', 'hi=()=>{if(!im.src&&document.documentElement.clientWidth>479)im.src=SRC}'],
];
// The third item, when given, is how many times the fix must match (default once).
for (const [from, to, times = 1] of fixes) {
  const count = src.split(from).length - 1;
  if (count !== times) {
    console.error(`Expected "${from}" ${times}× in the original, found ${count}. Update build.mjs.`);
    process.exit(1);
  }
  src = src.split(from).join(to);
}

// Work tabs can hide every card (an empty "Workflows" tab). flora reads the first visible card in three
// places (ivy, the #over vine on mobile and on desktop) and throws on an empty list, so all reads go through cards(),
// which falls back to the .grid box itself. Expected exactly three times in the original.
// Since the 2026-12-24 original, flora filters visible cards itself and falls back to the .grid box
// (`.filter(e=>!e.hidden&&e.getClientRects().length…)` + `||{…grid…}`), so the fix is skipped then.
const cardsSel = "$$('.grid article:not([hidden])')";
const ownFilter = "$$('.grid article')].filter(e=>!e.hidden&&e.getClientRects().length";
const cardsCount = src.split(cardsSel).length - 1;
const ownCount = src.split(ownFilter).length - 1;
if (cardsCount === 3) {
  src = src.split(cardsSel).join('cards()');
} else if (!(cardsCount === 0 && ownCount === 3)) {
  console.error(`Expected the visible-cards selector three times in the original (or flora's own filter three times), found ${cardsCount} / ${ownCount}. Update build.mjs.`);
  process.exit(1);
}

// Growth memory, so plants don't regrow from zero:
// - language switch: a click on a link with hreflang saves how far every plant has grown (the same
//   snapshot plant() takes before re-measuring) and the other language's page starts from it. Kept 60 s, read once.
// - return to a page: leaving a page (pagehide) saves its growth under its own path for the browser tab's
//   session; it is used only when the visitor comes back with Back (navigation type back_forward, also the
//   case page's back link, which calls history.back()). Any other visit, a reload included, grows from
//   scratch, and so does a different window width (other layout, other plants).
const oldStart = 'const old=';
const oldEnd = ',y0=scrollY';
const oi = src.indexOf(oldStart), oe = src.indexOf(oldEnd, oi);
if (src.split(oldStart).length - 1 !== 1 || oe < 0 || src.split('function plant(){').length - 1 !== 1) {
  console.error('Expected one "const old=…,y0=scrollY" snapshot and one plant() in the original. Update build.mjs.');
  process.exit(1);
}
// The services ferns are not in the original snapshot: their growth is added as item 8 and read back
// where plant() builds them (a relayout still prefers the live ferns, as in the original).
let snapshot = src.slice(oi + oldStart.length, oe);
if (!snapshot.endsWith(']')) { console.error('The growth snapshot no longer ends with "]". Update build.mjs.'); process.exit(1); }
snapshot = snapshot.slice(0, -1) + ',ferns?ferns.map(F=>F.g):0]';
src = src.slice(0, oi + oldStart.length) + snapshot + src.slice(oe);
const fernFrom = 'g:st?1:o?o.g:0';
if (src.split(fernFrom).length - 1 !== 1) { console.error('Expected the fern growth "' + fernFrom + '" once in the original. Update build.mjs.'); process.exit(1); }
src = src.replace(fernFrom, 'g:st?1:o?o.g:(old[8]&&old[8][i])||0');
src = src.slice(0, oi) + 'const old=takeGrowth()||' + src.slice(oi + oldStart.length);
src = src.replace('function plant(){', () => `function growthNow(){return ${snapshot}}\nfunction plant(){`);

// Own scope: on Webflow the global $ is jQuery, so flora gets its own $ / $$ and declares no globals.
// Page scripts ask flora to re-measure (e.g. after the project filter) with:
//   document.dispatchEvent(new Event('flora:relayout'))
const out = `/* flora.js ${tag}: built by build.mjs from the original, do not edit by hand */
(() => {
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const cards=()=>{const v=$$('.grid article:not([hidden])');return v.length?v:$$('.grid').slice(0,1)};
const GROWTH='flora:growth',PAGE='flora:page:'+(location.pathname.replace(/[/]+$/,'')||'/'),cw=()=>document.documentElement.clientWidth;let saved=null;
try{const s=JSON.parse(sessionStorage.getItem(GROWTH)||'null');sessionStorage.removeItem(GROWTH);if(s&&Date.now()-s.t<6e4&&s.w===cw())saved=s.g;
else if((performance.getEntriesByType('navigation')[0]||{}).type==='back_forward'){const p=JSON.parse(sessionStorage.getItem(PAGE)||'null');if(p&&p.w===cw())saved=p.g}}catch(_){}
if(!document.getElementById('gl'))return; // no flora canvas on this page: do nothing (the original throws on cv.hidden)
const takeGrowth=()=>{const g=saved;saved=null;return g};
let FT=1e9;const foot=()=>{const e=$('.footer_social');if(!e)return 1e9;return e.getBoundingClientRect().bottom+scrollY+40};
${src.trimEnd()}
document.addEventListener('flora:relayout',()=>{if(ok){W=0;size()}});
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[hreflang]');if(a&&ok)try{sessionStorage.setItem(GROWTH,JSON.stringify({t:Date.now(),w:cw(),g:growthNow()}))}catch(_){}},true);
addEventListener('pagehide',()=>{if(ok)try{sessionStorage.setItem(PAGE,JSON.stringify({w:cw(),g:growthNow()}))}catch(_){}});
})();
`;
// flora-main.js runs this same flora.js in a worker against a snapshot of the page. Every selector flora
// reads must be in its SEL list, every Range target in TEXT, and nothing else from the page may be touched;
// a new page read in the original stops the build here instead of breaking the worker on the site.
{
  const main = readFileSync(here('./flora-main.js'), 'utf8');
  const list = (name) => { const m = main.match(new RegExp(`const ${name} = \\[([\\s\\S]*?)\\];`)); return m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : []; };
  const SEL = list('SEL'), TEXT = list('TEXT');
  const used = new Set([...out.matchAll(/(?:\bR|\bA|\$\$|\$)\('([^']+)'\)/g)].map((m) => m[1]));
  ['#gl', '#over'].forEach((s) => used.delete(s));
  const missing = [...used].filter((s) => !SEL.includes(s));
  const ranges = (out.match(/createRange\(\)/g) || []).length;
  const known = ["querySelector('h3 svg,h3 i,img')"].every((s) => out.includes(s));
  if (missing.length || ranges !== 3 || !known || TEXT.some((s) => !SEL.includes(s))) {
    console.error(`flora-main.js snapshot is out of date: missing selectors ${JSON.stringify(missing)}, createRange() ${ranges} (expected 3: hero title, services titles, case title), stack icon query ${known ? 'ok' : 'changed'}. Update SEL / TEXT / SUB in flora-main.js.`);
    process.exit(1);
  }
}
writeFileSync(here('./flora.js'), out);
console.log(`flora.js built for ${tag}; textures: ${base}/flora.webp, flora-2k.webp (≤ 991)`);
