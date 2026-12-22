/* garden-scripts: flow.js, the automation block in the Process section of the garden site.
   Markup (Webflow): [data-flow] > [data-flow-run] (the moving spark) and [data-flow-node] boxes; styles and the
   node glow (--g) live in the site head CSS. No dependencies, safe on pages without the block. */
(function () {
  /* Process, automation block (from the reference): a spark runs along the track every 6 s and
     lights each node it passes (--g, read by head CSS). Horizontal or vertical, measured from the run box
     with offset* (unlike the reference's getBoundingClientRect, these ignore the run's own transform).
     Runs only while the flow is on screen; off with reduced motion (head CSS lights every node). */
  var flow = document.querySelector('[data-flow]');
  var run = flow && flow.querySelector('[data-flow-run]');
  if (run && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var nodes = Array.prototype.slice.call(flow.querySelectorAll('[data-flow-node]'));
    var T = 6000, E = [], vert = false, going = false, t0 = 0;
    var measure = function () {
      vert = run.offsetHeight > run.offsetWidth;
      var L = vert ? run.offsetHeight : run.offsetWidth, o = vert ? run.offsetTop : run.offsetLeft;
      E = nodes.map(function (n) { return ((vert ? n.offsetTop : n.offsetLeft) - o) / L; });
    };
    var tick = function (now) {
      if (!going) return;
      var t = ((now - t0) % T) / T;
      var f = Math.min(1, Math.max(0, (t - 0.08) / 0.72));
      var fade = t > 0.9 ? Math.max(0, 1 - (t - 0.9) / 0.07) : 1;
      run.style.transform = vert ? 'translateY(' + f * 100 + '%)' : 'translateX(' + f * 100 + '%)';
      nodes.forEach(function (n, i) { n.style.setProperty('--g', (i ? (f >= E[i] ? 1 : 0) : 1) * fade); });
      requestAnimationFrame(tick);
    };
    new IntersectionObserver(function (list) {
      list.forEach(function (x) {
        if (x.isIntersecting && !going) { going = true; measure(); t0 = performance.now(); requestAnimationFrame(tick); }
        else if (!x.isIntersecting) going = false;
      });
    }, { threshold: 0.35 }).observe(flow);
    window.addEventListener('resize', function () { if (going) measure(); });
  }
})();
