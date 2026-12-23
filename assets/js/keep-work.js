/* Keep your work (December 22, 2026). Loaded on every tool, before guided-planner.js or the board tool's start.js.
   Nothing here saves, stores or sends an answer.

   PivotKeep.guard(isDirty, title, steps)
     Asks before a tap on a same-tab link, or Back, clears what someone typed. Safari on iPhone doesn't show the browser's
     own "Leave this page?" message, so the page shows its own. The browser's message still covers closing or
     refreshing on a computer, and is skipped when someone has already said "Leave" here, so nobody is asked twice.
     steps (optional) is { current(), go(index) } for a tool with steps: Back then goes to the step before, and asks only
     on the first one. guard() returns { moved }, to call after every move between steps. See "Back" below.

   PivotKeep.text(nodes)
     The finished plan as plain text, read from the page itself, so the copy always matches the plan.

   PivotKeep.copy({ button, text, done, fallbackAfter })
     Makes a Copy button. If the browser won't copy, the text shows in a box to copy by hand.

   PivotKeep.appNote()
     The line under Print for people inside the LinkedIn or Facebook app (.app-note shows it on touch screens only). */
(function () {
  'use strict';

  const APP_NOTE = 'Nothing happened when you tapped Print? It may not work inside apps like LinkedIn or Facebook. ' +
    'Use the Copy button, then paste it into your notes or an email. Do that before you switch browsers, ' +
    'because this page opens empty there.';

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  /* Leaving */
  function buildDialog(title) {
    const dialog = el('dialog');
    dialog.id = 'leave-dialog';
    dialog.setAttribute('aria-labelledby', 'leave-title');
    dialog.setAttribute('aria-describedby', 'leave-text');
    const h = el('h2', null, title);
    h.id = 'leave-title';
    const p = el('p', null, 'Nothing here is saved, so what you’ve entered will be gone. To keep it, stay here, then copy it or print it when you’re done.');
    p.id = 'leave-text';
    const actions = el('div', 'dialog-actions');
    const leave = el('button', 'btn', 'Leave');
    const stay = el('button', 'btn primary', 'Stay here');
    leave.type = stay.type = 'button';
    stay.autofocus = true;
    actions.append(leave, stay);
    dialog.append(h, p, actions);
    // Tab stays between the two buttons.
    dialog.addEventListener('keydown', e => {
      if (e.key !== 'Tab') return;
      e.preventDefault();
      (document.activeElement === stay ? leave : stay).focus();
    });
    document.body.append(dialog);
    return { dialog, leave, stay };
  }

  // The link a click would follow in this tab, or null when the page stays put.
  function leavingLink(e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
    const a = e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a.hasAttribute('download') || (a.target && a.target !== '_self')) return null;
    if (!/^https?:$/.test(a.protocol)) return null;
    const samePage = a.origin === location.origin && a.pathname === location.pathname && a.search === location.search;
    return samePage && a.hash ? null : a;
  }

  /* Back (December 23, 2026)
     Without this, the phone's Back leaves the whole tool from any step. So each step gets its own place in the
     browser's history, with one more place under the first step for the leave message to show from:

       place 0  the page as it opened    place 1  step 1 (or the board)    place 2  step 2 ...

     Places are added only once someone has typed, picked or moved on, so Back still just leaves an untouched tool.
     The browser keeps a place number for each, never an answer. */
  const PLACE = 'pivotPlace';

  function guard(isDirty, title, steps) {
    const step = () => (steps ? steps.current() : 0);
    let parts = null;
    let leave = null;     // what "Leave" does
    let leaving = false;  // true once "Leave" is chosen, so the browser doesn't ask again

    const saved = history.state && history.state[PLACE];
    let place = typeof saved === 'number' ? saved : 0;
    let last = place;       // the highest place the browser still holds
    let traveling = false;  // true while the browser is on its way to a place this script asked for
    let heading = null;     // that place, kept until the browser gets there, however slow the phone is
    let travelTimer;
    // True when the tool was the first page in its tab, so there is no earlier page to go back to.
    const firstInTab = typeof saved === 'number' ? Boolean(history.state.first) : history.length === 1;

    const mark = n => ({ [PLACE]: n, first: firstInTab });
    const wanted = () => (step() > 0 || isDirty() || place > 0 ? step() + 1 : 0);

    function travel(to) {
      if (to === place) return;
      traveling = true;
      heading = to;
      clearTimeout(travelTimer);
      travelTimer = setTimeout(() => { traveling = false; }, 1000);
      history.go(to - place);
    }

    // Line the browser's place up with the step on screen.
    function settle() {
      if (traveling || leaving) return;
      const to = wanted();
      if (to < place) { travel(to); return; }
      if (to > place && place === 0) {
        // This script puts each step at the top itself.
        history.scrollRestoration = 'manual';
        history.replaceState(mark(0), '');
      }
      while (place < to) {
        place += 1;
        last = place;
        history.pushState(mark(place), '');
      }
    }

    // Back was pressed but the page isn't going anywhere, so return to the place for the step on screen.
    function stay() {
      if (leaving) return;
      const to = wanted();
      if (to > place && to <= last) travel(to); else settle();
    }

    function goAway(how) {
      leaving = true;
      how();
      // If the next page never loads, go back to protecting this one.
      setTimeout(() => { leaving = false; }, 1500);
    }

    function ask(how) {
      if (!parts) {
        parts = buildDialog(title || 'Leave and lose your answers?');
        parts.stay.addEventListener('click', () => parts.dialog.close());
        parts.leave.addEventListener('click', () => {
          goAway(leave);
          parts.dialog.close();
        });
        // Stay here, Escape, and Back on Android all close the message.
        parts.dialog.addEventListener('close', stay);
      }
      leave = how;
      parts.dialog.showModal();
      parts.stay.focus();
    }

    const leaveByBack = () => {
      if (firstInTab) location.href = new URL('../index.html', location.href).href;
      else history.back();
    };

    window.addEventListener('popstate', e => {
      const at = e.state && e.state[PLACE];
      if (typeof at !== 'number') {
        if (leaving) { history.back(); return; }
        // A link to a part of this page, such as Skip to main content: the same step at a new address.
        if (place > 0) history.replaceState(mark(place), '');
        return;
      }
      place = at;
      const ours = traveling || at === heading;
      heading = null;
      if (ours) {
        traveling = false;
        clearTimeout(travelTimer);
        settle();
        return;
      }
      if (leaving) return;
      const open = [...document.querySelectorAll('dialog[open]')].pop();
      if (open) {
        // Close it the way Escape would.
        if (open.dispatchEvent(new Event('cancel', { cancelable: true }))) open.close();
        stay();
        return;
      }
      if (at === 0) {
        if (step() > 0) { steps.go(0); stay(); }
        else if (isDirty()) ask(leaveByBack);
        else if (!firstInTab) goAway(leaveByBack);
        return;
      }
      if (at - 1 !== step()) {
        if (steps) steps.go(at - 1);
        stay();
      }
    });

    document.addEventListener('click', e => {
      // An email link opens the mail app and leaves this page alone, but browsers warn about it as if it didn't.
      if (e.target.closest && e.target.closest('a[href^="mailto:"]')) {
        leaving = true;
        setTimeout(() => { leaving = false; }, 500);
        return;
      }
      const link = leavingLink(e);
      if (!link || !isDirty()) return;
      e.preventDefault();
      ask(() => { location.href = link.href; });
    });
    // Browsers skip over places added without a tap or a key, so they are added right after one.
    ['input', 'change', 'click'].forEach(type => document.addEventListener(type, () => setTimeout(settle)));

    window.addEventListener('pageshow', e => {
      leaving = false;
      // Back can bring this page back with the answers still in it.
      if (e.persisted) stay();
    });
    window.addEventListener('beforeunload', e => {
      if (!leaving && isDirty()) { e.preventDefault(); e.returnValue = ''; }
    });
    // After a refresh the tool is empty, so return to the place under step 1. Otherwise Back would walk through old steps.
    if (place > 0) travel(0);
    return { moved: settle };
  }

  /* Copying */
  const SKIP = '.no-print,.screen-only,.brief-brand,.print-brand,.brief-lines,button,svg,img,canvas,input,select,textarea,script,style,[data-no-copy],.count,[aria-hidden="true"],[hidden]';

  function plain(root) {
    const out = [];
    let line = '';
    const flush = () => { const t = line.replace(/\u2060/g, '').replace(/[ \t]+/g, ' ').trim(); if (t) out.push(t); line = ''; };
    const gap = () => { flush(); if (out.length && out[out.length - 1] !== '') out.push(''); };
    // One table row or cell on one line.
    const flat = node => plain(node).split('\n').filter(Boolean).map(t => t.replace(/^- /, '')).join('; ');

    function walk(node) {
      if (node.nodeType === 3) {
        const keepLines = /pre/.test(getComputedStyle(node.parentElement).whiteSpace);
        if (!keepLines) { line += node.data.replace(/\s+/g, ' '); return; }
        node.data.split('\n').forEach((part, i) => { if (i) flush(); line += part; });
        return;
      }
      if (node.nodeType !== 1) return;
      const printOnly = node.classList.contains('print-only');
      if (node !== root && (node.matches(SKIP) || (!printOnly && getComputedStyle(node).display === 'none'))) return;
      const tag = node.tagName;
      if (tag === 'BR') { flush(); return; }
      if (tag === 'TR' && node !== root) {
        flush();
        out.push([...node.cells].map(flat).filter(Boolean).join(' | '));
        return;
      }
      // On the board tools, a group's place line sits above its heading, so the space goes before the group.
      const group = node.classList.contains('quadrant');
      if (group || tag === 'TABLE' || (/^H[1-6]$/.test(tag) && !node.closest('.quadrant'))) gap();
      if (tag === 'DT') {
        // "Label: answer" on one line. A list in the answer starts its own lines.
        flush();
        node.childNodes.forEach(walk);
        line = line.trimEnd();
        if (line) line += /[.?!:]$/.test(line) ? ' ' : ': ';
        return;
      }
      // Words for screen readers sit inside a line ("Done: ..."), though the stylesheet lifts them out of it.
      const hiddenWords = tag === 'SPAN' && node.classList.contains('visually-hidden');
      if (hiddenWords && /^blank/.test(node.textContent)) { line += '______'; return; }
      if (hiddenWords && node.closest('a')) return;
      const block = tag !== 'DD' && !hiddenWords && !/^inline/.test(getComputedStyle(node).display);
      if ((tag === 'LI' || node.classList.contains('task')) && node !== root) {
        flush();
        const list = node.parentElement;
        const at = out.length;
        node.childNodes.forEach(walk);
        flush();
        if (out.length > at) {
          const place = [...list.children].indexOf(node) + (list.start || 1);
          out[at] = (list.tagName === 'OL' ? place + '. ' : '- ') + out[at];
        }
        return;
      }
      if (block) flush();
      node.childNodes.forEach(walk);
      if (block || tag === 'DD') flush();
      if (tag === 'TABLE' || tag === 'UL' || tag === 'OL') gap();
    }
    walk(root);
    flush();
    return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  function text(nodes) {
    return [...nodes].map(plain).filter(Boolean).join('\n\n');
  }

  function copy(options) {
    const button = options.button;
    let box = null;
    function byHand() {
      if (!box) {
        box = el('div', 'copy-fallback no-print');
        const label = el('label', null, 'Copy the text below.');
        const area = el('textarea');
        area.id = button.id ? button.id + '-text' : 'copy-text-' + document.querySelectorAll('.copy-fallback').length;
        label.htmlFor = area.id;
        area.readOnly = true;
        area.rows = 8;
        box.append(label, area);
        options.fallbackAfter.after(box);
      }
      const area = box.querySelector('textarea');
      area.value = options.text();
      area.focus();
      area.select();
    }
    button.addEventListener('click', () => {
      if (!navigator.clipboard) return byHand();
      navigator.clipboard.writeText(options.text()).then(() => options.done(button), byHand);
    });
  }

  function appNote() {
    return el('p', 'small app-note no-print', APP_NOTE);
  }

  window.PivotKeep = { guard, text, copy, appNote };
})();
