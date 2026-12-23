/* Move menu keys (December 23, 2026). Loaded on the four board tools (Eisenhower Matrix, Team Development Map,
   Stakeholder Map, Role Risk Map), before start.js.

   MoveMenu.onPick(select, pick, say)
     Calls pick(place) once, when someone has chosen a place on a card's Move menu.
     On Windows and Linux, an arrow key on a closed menu picks the next place right away. The card moved on the first
     press and moved back on the next, so a keyboard could only ever reach the first box. Now an arrow key (or a
     letter, Home, End, Page Up or Page Down) opens the list, and the card moves when a place is chosen with Enter.
     Browsers that can't open the list from here keep it closed: the arrows go through the places, say() tells screen
     readers what to press, and Enter moves the card. Leaving the menu without Enter moves nothing.
     Mouse and touch work as before. */
(function () {
  'use strict';

  const KEYS = ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'];
  // showPicker opens the list; :open tells us when it already is, so its own arrow keys are left alone.
  const canOpen = 'showPicker' in HTMLSelectElement.prototype && CSS.supports('selector(:open)');

  function onPick(select, pick, say) {
    let keyed = -Infinity;  // when a browsing key was last pressed
    let held = false;       // a place was browsed to on the closed menu, and is waiting for Enter

    function letGo() {
      if (!held) return;
      held = false;
      select.value = '';  // back to "Move"
    }

    select.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter' && held) {
        e.preventDefault();
        held = false;
        pick(select.value);
        return;
      }
      if (e.key === ' ') letGo();
      if (!KEYS.includes(e.key) && !(e.key.length === 1 && e.key !== ' ')) { keyed = -Infinity; return; }
      if (canOpen) {
        if (select.matches(':open')) return;
        try { select.showPicker(); e.preventDefault(); return; } catch (err) { /* browse the closed menu instead */ }
      }
      keyed = performance.now();
    });
    select.addEventListener('change', () => {
      // A closed menu changes at the key press itself. A choice from an open list comes later, or after Enter.
      if (performance.now() - keyed < 100) {
        held = true;
        say('Press Enter to move it there.');
        return;
      }
      held = false;
      pick(select.value);
    });
    select.addEventListener('pointerdown', letGo);
    select.addEventListener('blur', letGo);
  }

  window.MoveMenu = { onPick };
})();
