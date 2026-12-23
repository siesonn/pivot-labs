/* Settle in as you scroll (D-MOTION, December 12, 2026). Browse pages only: home, Start Here, All Tools,
   Visual Guides, About and the Find pages. Cards below the fold fade up the first time they come into view,
   a few at a time. Anything already on screen when the page opens stays put, so nothing flashes.
   Does nothing when the device asks for less motion. The styles are in pivot-labs.css (.mv-pre, .mv-in). */
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  // Home tells its story (D-MOTION-2, December 13, 2026): "How it works" (the list marked data-story) lights up
  // steps 1, 2, 3 in turn when most of it is in view, and the arrows slide in between them. Styles: .mv-story-wait
  // and .mv-story-go in pivot-labs.css. Its steps skip the plain fade below.
  function story(list) {
    list.classList.add('mv-story-wait');
    var io = new IntersectionObserver(function (l) {
      if (!l[0].isIntersecting) return;
      list.classList.add('mv-story-go');
      list.classList.remove('mv-story-wait');
      io.disconnect();
    }, { threshold: 0.6 });
    io.observe(list);
  }
  // Heading bars draw down once (finishing touches, December 13, 2026). Styles: .mv-edge-wait and .mv-edge-go in
  // pivot-labs.css; they only apply on the tinted browse pages that have a navy bar on the left of the heading.
  function edges() {
    var heads = document.querySelectorAll('body.tinted .group-head, body.tinted .tool-group h2');
    if (!heads.length) return;
    var eo = new IntersectionObserver(function (list) {
      list.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('mv-edge-go');
        en.target.classList.remove('mv-edge-wait');
        eo.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -5% 0px' });
    heads.forEach(function (h) { h.classList.add('mv-edge-wait'); eo.observe(h); });
  }
  function start() {
    edges();
    var told = document.querySelector('[data-story]');
    if (told) story(told);
    var targets = document.querySelectorAll('.tile, .guide-card, .tool-group, .group-head, .about-section, .result-shots, .collage figure, .intro-step, .band, .picker-card');
    var h = window.innerHeight;
    var io = new IntersectionObserver(function (list) {
      list.forEach(function (en) {
        if (!en.isIntersecting) return;
        var t = en.target;
        t.classList.add('mv-in');
        t.classList.remove('mv-pre');
        io.unobserve(t);
        // Once it has settled, hover and focus respond with no delay.
        t.addEventListener('transitionend', function done(e) {
          if (e.target !== t || e.propertyName !== 'opacity') return;
          t.classList.remove('mv-in');
          t.style.removeProperty('--mv-delay');
          t.removeEventListener('transitionend', done);
        });
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    targets.forEach(function (t) {
      if (t.parentNode === told || t.getBoundingClientRect().top < h * 0.92) return;
      var i = Array.prototype.indexOf.call(t.parentNode.children, t);
      t.style.setProperty('--mv-delay', ((i % 3) * 70) + 'ms');
      t.classList.add('mv-pre');
      io.observe(t);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

/* Guide picture peek (December 23, 2026): cards on Visual Guides open with a small picture. Resting the mouse on one
   shows it 2.6 times larger, so the sharper copy (in the same srcset) loads as the mouse arrives. Runs under reduced
   motion too, because the larger picture still shows there. Without this script the peek works, just softer. */
document.querySelectorAll('.guide-card img[srcset]').forEach(function (img) {
  img.addEventListener('pointerenter', function (e) {
    if (e.pointerType === 'mouse' && window.innerWidth > 740) img.sizes = '292px';
  }, { once: true });
});
