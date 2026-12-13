/* Results reveal (D-MOTION-4, owner chose bundle B, December 13, 2026). Loaded on every tool and Find page,
   before guided-planner.js and situation-picker.js, which call it when a result appears.
   When a tool's finished plan or a picker's suggestion appears, its parts come in top to bottom, about 0.09 seconds
   apart. Parts that are still below the screen fade up the first time they scroll into view.
   It plays the first time a result appears on each visit. After Edit and back, the result just shows.
   Does nothing when the device asks for less motion. Styles: .mv-rv-* in pivot-labs.css. */
window.PivotReveal = (function () {
  var played = typeof WeakSet === 'function' ? new WeakSet() : null;
  // A picker inside a tool step is drawn fresh each time the step opens, so it is remembered by name too.
  var keys = {};
  var STEP = 90;      // ms between parts
  var MAX_STEPS = 8;  // the last parts on screen share one delay, so nothing waits more than about 0.7 s

  function calm() {
    return !played || !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window) || !window.requestAnimationFrame;
  }

  // The parts that come in one by one: the result's own children, and inside a plan (article.brief) or the
  // "Other options" list, their children.
  function parts(box) {
    var out = [];
    Array.prototype.forEach.call(box.children, function (c) {
      if (c.hidden) return;
      if (c.matches('article.brief, .picker-others')) {
        Array.prototype.forEach.call(c.children, function (k) { if (!k.hidden) out.push(k); });
      } else out.push(c);
    });
    return out;
  }

  function settle(node, cls) {
    node.addEventListener('animationend', function done(e) {
      if (e.target !== node) return;
      node.classList.remove(cls);
      node.style.removeProperty('--mv-rv-delay');
      node.removeEventListener('animationend', done);
    });
  }

  function play(box, key) {
    if (!box || calm()) return;
    if (played.has(box) || (key && keys[key])) { box.classList.add('mv-rv-still'); return; }
    played.add(box);
    if (key) keys[key] = true;
    box.classList.remove('mv-rv-still');
    box.classList.add('mv-rv');
    var items = parts(box);
    items.forEach(function (n) { n.classList.add('mv-rv-wait'); });
    // Wait one frame, so the page has scrolled the result into place before we see what is on screen.
    requestAnimationFrame(function () {
      var h = window.innerHeight;
      var n = 0;
      var io = null;
      items.forEach(function (item) {
        item.classList.remove('mv-rv-wait');
        if (!item.getClientRects().length) return; // print-only and other parts not shown on screen
        if (item.getBoundingClientRect().top < h * 0.95) {
          item.style.setProperty('--mv-rv-delay', (Math.min(n, MAX_STEPS) * STEP) + 'ms');
          item.classList.add('mv-rv-go');
          settle(item, 'mv-rv-go');
          n += 1;
          return;
        }
        if (!io) {
          io = new IntersectionObserver(function (list) {
            list.forEach(function (en) {
              if (!en.isIntersecting) return;
              en.target.classList.remove('mv-rv-later');
              en.target.classList.add('mv-rv-go');
              settle(en.target, 'mv-rv-go');
              io.unobserve(en.target);
            });
          });
        }
        item.classList.add('mv-rv-later');
        io.observe(item);
      });
    });
  }

  // Start over makes a new plan, so its result gets the reveal again.
  function forget(box) {
    if (!box || !played) return;
    played.delete(box);
    keys = {};
    box.classList.remove('mv-rv-still');
  }

  return { play: play, forget: forget };
})();
