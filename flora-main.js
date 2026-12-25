/* flora-main.js: runs the unchanged flora.js inside a Web Worker on OffscreenCanvas, so the plants
   never block the page (scroll, taps, Lighthouse TBT). Load it instead of flora.js:
     <script src="https://cdn.jsdelivr.net/gh/IanaOrlova/garden-scripts@vX.Y.Z/flora-main.js" defer></script>
   How it works:
   - The worker gets both canvases (#gl, #over) and a fake page: a snapshot of every box flora measures
     (sections, cards, rows, text widths), refreshed on resize, body height change and 'flora:relayout'.
   - Every frame the page sends scroll, page height, menu state, mouse, and the lit / spin state of the rows.
   - flora sets canvas styles (transform, size, cssText, hidden) in the worker; they are applied here.
   - A browser without WebGL2 in workers (Safari < 17) gets the classic flora.js on the main thread.
   SEL must list every selector flora reads: an unknown one stops the worker and falls back to the classic file. */
(() => {
  const me = document.currentScript;
  const base = me ? me.src.replace(/[^/]*$/, '') : '';
  const GROWTH = 'flora:growth';
  const SEL = ['.hero', '.hero h1', '.hero h1 span:last-child', '.hero .cta', '.grid', '.grid article:not([hidden])', '.grid article',
    '.serv', '.serv li', '.serv li p', '.serv li h3', '.proc', '.proc .plot', '.about', '.about h2', '.about .say',
    '.facts', '.stack', '.stack li', '.exp', '.faq', '.faq .side', '.mail', '#brief',
    '[data-flora="case"]', 'h1', // case pages (flora v1.6.0): the page marker and the title
    '.footer_social', // build.mjs: the meadow starts when the footer socials are on screen
    '[data-flora-meadow="off"]']; // build.mjs: case-style page without the bottom meadow (404)
  const TEXT = ['.hero h1 span:last-child', '.serv li h3', 'h1']; // flora measures the text inside these (Range)
  const SUB = { '.stack li': 'h3 svg,h3 i,img' };              // and this child of each stack item

  let gl = document.getElementById('gl'), over = document.getElementById('over');
  if (!gl || !over) return;

  const classic = () => {
    // Fresh canvases: a canvas handed to a worker can't be used here any more.
    // #over stays hidden until flora places it (its cssText replaces the inline style), so no layout shift.
    for (const c of [gl, over]) { const n = c.cloneNode(false); n.style.visibility = c === over ? 'hidden' : ''; c.replaceWith(n); }
    gl = over = null;
    const s = document.createElement('script');
    s.src = base + 'flora.js';
    document.body.appendChild(s);
  };
  // ?flora=classic forces the main-thread version (to compare the two on a phone).
  if (/[?&]flora=classic\b/.test(location.search)) { classic(); return; }
  let can = false;
  // Cheap checks only: creating a test WebGL context here would block the page; the worker tests WebGL2 itself.
  try { can = typeof Worker === 'function' && typeof OffscreenCanvas === 'function' && 'transferControlToOffscreen' in gl; } catch (_) {}
  if (!can) { classic(); return; }

  const box = (r, y) => ({ l: r.left, t: r.top + y, w: r.width, h: r.height });
  const els = {};
  const snap = () => {
    const y = scrollY, q = {};
    for (const s of SEL) {
      els[s] = [...document.querySelectorAll(s)];
      q[s] = els[s].map((e) => {
        const o = { r: box(e.getBoundingClientRect(), y), cls: [...e.classList], hid: e.hidden };
        if (TEXT.includes(s)) { const g = document.createRange(); g.selectNodeContents(e); o.tr = box(g.getBoundingClientRect(), y); }
        if (SUB[s]) { const i = e.querySelector(SUB[s]); o.sub = i ? box(i.getBoundingClientRect(), y) : null; }
        return o;
      });
    }
    return { y, q, vw: document.documentElement.clientWidth, vh: innerHeight, body: document.body.scrollHeight, dpr: devicePixelRatio || 1 };
  };
  const frameState = () => ({
    y: scrollY, doc: document.documentElement.scrollHeight, hidden: document.hidden, mn: !!(window.MN && window.MN.on),
    lit: (els['.serv li'] || []).map((e) => !!e.lit),
    st: (els['.stack li'] || []).map((e) => [!!e.lit, e.spin || 0]),
  });

  const src = `(${workerMain})()`;
  const w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
  let dead = false;
  const fail = (why) => { if (dead) return; dead = true; w.terminate(); console.warn('flora worker:', why); classic(); };
  w.onerror = (e) => { e.preventDefault(); fail(e.message); };

  const cvs = { gl, over };
  let pending = null;
  w.onmessage = ({ data: m }) => {
    if (m.t === 's') { const c = cvs[m.id]; if (m.k === 'cssText') c.style.cssText = m.v; else c.style[m.k] = m.v; }
    else if (m.t === 'h') cvs[m.id].hidden = m.v;
    else if (m.t === 'ss') { try { m.v === null ? sessionStorage.removeItem(m.k) : sessionStorage.setItem(m.k, m.v); } catch (_) {} if (pending && m.k === GROWTH) pending(); }
    else if (m.t === 'fail') fail(m.v);
  };

  let saved = null;
  try { saved = sessionStorage.getItem(GROWTH); } catch (_) {}
  // #over gets its place (cssText) from the worker a moment later: hidden until then, so it doesn't count as a layout shift.
  over.style.visibility = 'hidden';
  const og = gl.transferControlToOffscreen(), oo = over.transferControlToOffscreen();
  w.postMessage({
    t: 'init', gl: og, over: oo, snap: snap(), f: frameState(), saved, url: base + 'flora.js',
    reduced: matchMedia('(prefers-reduced-motion:reduce)').matches, hover: matchMedia('(hover:hover)').matches,
  }, [og, oo]);

  // Re-measure: window resize, body height change, page scripts (Work filter) asking for a relayout.
  const relayout = (kind) => { if (!dead) w.postMessage({ t: 'snap', snap: snap(), f: frameState(), kind }); };
  addEventListener('resize', () => relayout('resize'));
  let bh = document.body.scrollHeight;
  new ResizeObserver(() => { const h = document.body.scrollHeight; if (h !== bh) { bh = h; relayout('body'); } }).observe(document.body);
  document.addEventListener('flora:relayout', () => relayout('relayout'));
  document.addEventListener('visibilitychange', () => { if (!dead) w.postMessage({ t: 'f', f: frameState() }); });

  if (matchMedia('(hover:hover)').matches) {
    addEventListener('pointermove', (e) => { if (!dead) w.postMessage({ t: 'm', x: e.clientX, y: e.clientY }); }, { passive: true });
    document.addEventListener('pointerleave', () => { if (!dead) w.postMessage({ t: 'm', x: -1e4, y: -1e4 }); });
  }

  // Language switch: flora saves how far the plants have grown; the worker answers before the page leaves.
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[hreflang]');
    if (!a || dead || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    let gone = false;
    const go = () => { if (!gone) { gone = true; pending = null; location.href = a.href; } };
    pending = go; setTimeout(go, 250);
    w.postMessage({ t: 'click' });
  }, true);

  const tick = () => { if (dead) return; w.postMessage({ t: 'f', f: frameState() }); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);

  /* ---------- worker side: a fake page for flora.js, then flora.js itself (importScripts) ---------- */
  function workerMain() {
    let S = null, F = null, GL = null, OV = null;
    const post = (m) => postMessage(m);
    const P = {};
    const rect = (d) => {
      const y = F.y;
      return d ? { left: d.l, right: d.l + d.w, top: d.t - y, bottom: d.t + d.h - y, width: d.w, height: d.h, x: d.l, y: d.t - y } : null;
    };
    const proxy = (s, i) => {
      const list = (P[s] = P[s] || []);
      const p = list[i] || (list[i] = {
        lit: false, spin: 0,
        classList: { contains: (c) => p._d.cls.includes(c) },
        get hidden() { return !!p._d.hid; },
        getClientRects: () => (p._d.r.w || p._d.r.h ? [rect(p._d.r)] : []),
        getBoundingClientRect: () => rect(p._d.r),
        querySelector: () => (p._d.sub ? { getBoundingClientRect: () => rect(p._d.sub) } : null),
      });
      p._d = S.q[s][i];
      return p;
    };
    const target = () => {
      const L = {};
      return {
        addEventListener(t, f) { (L[t] = L[t] || []).push(f); },
        removeEventListener() {},
        emit(t, e) { (L[t] || []).forEach((f) => f(e)); },
      };
    };
    const doc = target();
    Object.assign(doc, {
      querySelectorAll(s) {
        if (s === '#gl') return [GL];
        if (s === '#over') return [OV];
        if (!S.q[s]) throw new Error('no snapshot for selector ' + s);
        return S.q[s].map((_, i) => proxy(s, i));
      },
      querySelector(s) { return doc.querySelectorAll(s)[0] || null; },
      createRange() { let el = null; return { selectNodeContents(e) { el = e; }, getBoundingClientRect: () => rect(el._d.tr) }; },
      body: { get scrollHeight() { return S.body; } },
      documentElement: { get clientWidth() { return S.vw; }, get scrollHeight() { return F.doc; } },
    });
    Object.defineProperty(doc, 'hidden', { get: () => F.hidden });

    const styled = (c, id) => {
      c.style = new Proxy({}, { set(o, k, v) { if (o[k] !== v) { o[k] = v; post({ t: 's', id, k, v }); } return true; } });
      Object.defineProperty(c, 'hidden', { get: () => false, set: (v) => post({ t: 'h', id, v }) });
      return c;
    };

    const store = {};
    const ROs = [];
    let reduced = false, hover = false;
    const def = (k, get) => Object.defineProperty(self, k, { get, configurable: true });
    self.window = self;
    self.document = doc;
    self.MN = { on: false };
    def('scrollY', () => F.y);
    def('innerHeight', () => S.vh);
    def('devicePixelRatio', () => S.dpr);
    self.matchMedia = (q) => ({ matches: /reduced-motion/.test(q) ? reduced : /hover/.test(q) ? hover : false, addEventListener() {}, addListener() {} });
    self.sessionStorage = {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); post({ t: 'ss', k, v: String(v) }); },
      removeItem: (k) => { delete store[k]; post({ t: 'ss', k, v: null }); },
    };
    self.ResizeObserver = class { constructor(f) { ROs.push(f); } observe() {} disconnect() {} };
    // flora loads its texture with new Image(); here a decoded ImageBitmap stands in for it.
    class Img {
      set src(u) {
        this._s = u;
        fetch(u, { mode: 'cors' }).then((r) => r.blob())
          .then((b) => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'default' }))
          .then((bm) => { this.bm = bm; this.width = bm.width; this.height = bm.height; if (this.onload) this.onload(); })
          .catch((e) => console.warn('flora: texture', e));
      }
      get src() { return this._s; }
    }
    self.Image = Img;
    const t2 = WebGL2RenderingContext.prototype.texImage2D;
    WebGL2RenderingContext.prototype.texImage2D = function (...a) { const i = a.length - 1; if (a[i] instanceof Img) a[i] = a[i].bm; return t2.apply(this, a); };
    if (typeof requestAnimationFrame !== 'function') self.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 16);

    const applyFrame = (f) => {
      F = f;
      self.MN.on = f.mn;
      (P['.serv li'] || []).forEach((p, i) => { p.lit = !!f.lit[i]; });
      (P['.stack li'] || []).forEach((p, i) => { const s = f.st[i]; if (s) { p.lit = s[0]; p.spin = s[1]; } });
    };
    const ev = (type, props) => { const e = new Event(type); for (const k in props) Object.defineProperty(e, k, { value: props[k] }); return e; };

    onmessage = ({ data: m }) => {
      if (m.t === 'f') applyFrame(m.f);
      else if (m.t === 'm') dispatchEvent(ev('pointermove', { clientX: m.x, clientY: m.y }));
      else if (m.t === 'snap') {
        S = m.snap; applyFrame(m.f);
        for (const s in P) P[s].forEach((p, i) => { if (S.q[s] && S.q[s][i]) p._d = S.q[s][i]; });
        if (m.kind === 'resize') dispatchEvent(new Event('resize'));
        else if (m.kind === 'body') ROs.forEach((f) => f([]));
        else doc.emit('flora:relayout', new Event('flora:relayout'));
      } else if (m.t === 'click') doc.emit('click', { target: { closest: () => ({}) } });
      else if (m.t === 'init') {
        S = m.snap; applyFrame(m.f); reduced = m.reduced; hover = m.hover;
        if (m.saved !== null) store['flora:growth'] = m.saved;
        GL = styled(m.gl, 'gl'); OV = styled(m.over, 'over');
        let ok2 = false;
        try { ok2 = !!new OffscreenCanvas(1, 1).getContext('webgl2'); } catch (_) {}
        if (!ok2) { post({ t: 'fail', v: 'no WebGL2 in workers' }); return; }
        try { importScripts(m.url); } catch (e) { post({ t: 'fail', v: String(e && e.message || e) }); }
      }
    };
  }
})();
