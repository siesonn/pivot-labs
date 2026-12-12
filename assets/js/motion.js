/* Settle in as you scroll (D-MOTION, December 12, 2026). Browse pages only: home, Start Here, All Tools,
   Visual Guides, About and the Find pages. Cards below the fold fade up the first time they come into view,
   a few at a time. Anything already on screen when the page opens stays put, so nothing flashes.
   Does nothing when the device asks for less motion. The styles are in pivot-labs.css (.mv-pre, .mv-in). */
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  function start() {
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
      if (t.getBoundingClientRect().top < h * 0.92) return;
      var i = Array.prototype.indexOf.call(t.parentNode.children, t);
      t.style.setProperty('--mv-delay', ((i % 3) * 70) + 'ms');
      t.classList.add('mv-pre');
      io.observe(t);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
