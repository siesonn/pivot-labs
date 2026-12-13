/* Cards glide into place (D-MOTION-3, owner chose G, December 13, 2026). Board tools only: Eisenhower Matrix,
   Team Development Map, Stakeholder Map and Role Risk Map. When you move a card (Move menu, drag, Guide me, Undo),
   it slides from where it was to its new spot, and a new card fades up. Those tools rebuild every card on each
   change, and each card keeps its data-id, so this notes where every card is just before a change (capture phase)
   and slides each one from there on the next frame. Does nothing when the device asks for less motion.
   The z-index rule is .mv-gliding in pivot-labs.css. Print is unchanged (the printout is a copy without motion). */
(function () {
  'use strict';
  if (!window.matchMedia || !('animate' in document.documentElement)) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  // Only the cards on the board and in the tray, never the copy made for printing.
  const CARDS = '#board .task[data-id], #inbox .task[data-id]';
  let before = null;

  function where(card) {
    const r = card.getBoundingClientRect();
    return { x: r.left + window.scrollX, y: r.top + window.scrollY };
  }

  function note() {
    if (before || still.matches) return;
    before = new Map();
    document.querySelectorAll(CARDS).forEach(function (c) { before.set(c.dataset.id, where(c)); });
    requestAnimationFrame(play);
  }

  function play() {
    const was = before;
    before = null;
    document.querySelectorAll(CARDS).forEach(function (c) {
      const from = was.get(c.dataset.id);
      if (!from) {
        c.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
          { duration: 260, easing: 'ease-out' });
        return;
      }
      const to = where(c);
      const dx = from.x - to.x;
      const dy = from.y - to.y;
      if (Math.abs(dx) + Math.abs(dy) < 2) return;
      const dist = Math.sqrt(dx * dx + dy * dy);
      c.classList.add('mv-gliding');
      const a = c.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }],
        { duration: Math.min(560, 280 + dist / 4), easing: 'cubic-bezier(.2,.7,.2,1)' });
      a.onfinish = a.oncancel = function () { c.classList.remove('mv-gliding'); };
    });
  }

  ['click', 'change', 'drop', 'submit'].forEach(function (type) {
    document.addEventListener(type, note, true);
  });
})();
