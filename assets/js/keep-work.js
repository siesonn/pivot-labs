/* Keep your work (December 22, 2026). Loaded on every tool, before guided-planner.js or the board tool's start.js.
   Nothing here saves, stores or sends an answer.

   PivotKeep.guard(isDirty, title)
     Asks before a tap on a same-tab link clears what someone typed. Safari on iPhone doesn't show the browser's
     own "Leave this page?" message, so the page shows its own. The browser's message still covers closing or
     refreshing on a computer, and is skipped when someone has already said "Leave" here, so nobody is asked twice.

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

  function guard(isDirty, title) {
    let parts = null;
    let going = null;     // where "Leave" goes
    let leaving = false;  // true once "Leave" is chosen, so the browser doesn't ask again

    document.addEventListener('click', e => {
      const link = leavingLink(e);
      if (!link || !isDirty()) return;
      e.preventDefault();
      if (!parts) {
        parts = buildDialog(title || 'Leave and lose your answers?');
        parts.stay.addEventListener('click', () => parts.dialog.close());
        parts.leave.addEventListener('click', () => {
          leaving = true;
          parts.dialog.close();
          location.href = going;
          // If the next page never loads, go back to protecting this one.
          setTimeout(() => { leaving = false; }, 1500);
        });
      }
      going = link.href;
      parts.dialog.showModal();
      parts.stay.focus();
    });
    // Back can bring this page back with the answers still in it.
    window.addEventListener('pageshow', () => {
      leaving = false;
    });
    window.addEventListener('beforeunload', e => {
      if (!leaving && isDirty()) { e.preventDefault(); e.returnValue = ''; }
    });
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
