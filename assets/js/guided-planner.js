'use strict';
/*
  Pivot Labs guided planner engine

  Runs any planner that works through short steps and ends with a printable brief.
  It holds no tool wording. A tool page supplies its content and calls:

    GuidedPlanner.create(config)

  config
    steps            [{ id, title, heading, intro, nextLabel, showIf, fields }]
                     heading (optional) replaces the title above the step; the step list keeps the title.
                     nextLabel (optional) replaces "Continue" on that step's button.
                     showIf(answers) (optional) leaves the step out of the list and the count unless it returns true.
                     Its answers are kept, so the step comes back as it was if it's shown again.
    initialAnswers() the starting answers object (a fresh copy each time)
    resultTitle      label for the last item in the step list, for example "Your brief"
    finishLabel      text of the last step's button (optional, default "Review my brief")
    renderResult(container, answers, api)  builds the finished brief
    isDirty(answers) true when leaving the page would lose work
    copy             (optional) [{ label, done, from }] adds a Copy button after Print for each entry.
                     from is a selector (or a function that returns one) for the parts of the result to copy as text;
                     done is what screen readers hear. Needs keep-work.js. Leave it out if the tool makes its own.

  field
    id        answer key
    type      'text' | 'textarea' | 'date' | 'choice' (radio) | 'multi' (checkboxes) | 'custom'
    label     question or field label
    hint      help text shown under the label (put examples here)
    optional  true to mark "(optional)" and skip the required check
    maxlength for text fields
    placeholder (optional) example text shown inside an empty text field
    options   [{ value, label }] for choice and multi
    default(answers)  value set the first time the step opens, if the answer is still empty
    keepEmpty true to apply default only while the answer is null (start it as null in initialAnswers)
    note(answers)     suggestion shown under the control; updates as answers change
    showIf(answers)   hide the field unless this returns true (its answer is kept)
    after     tip shown with the hint, above the control (one place for help, Gestalt review Dec 20, 2026)
    error     message when a required answer is missing
    render(container, api) and validate(answers) for custom fields;
      validate returns [{ errorId, focusId, message }]

  label, hint, intro, title, after, option labels, and a field's options list can be text (or an array) or a function of the answers.

  Required markup (ids): planner-steps, planner-count, planner-title, planner-intro,
  planner-step-head, planner-form, planner-fields, planner-back, planner-next,
  planner-result, status, undo-bar, undo-label, undo, restart, restart-dialog,
  confirm-restart, cancel-restart.
*/
const GuidedPlanner = (() => {
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }
  const resolve = (value, answers) => (typeof value === 'function' ? value(answers) : value);
  const clone = value => JSON.parse(JSON.stringify(value));
  const isEmpty = value => value === undefined || value === null ||
    (Array.isArray(value) ? value.length === 0 : String(value).trim() === '');

  function errorSlot(id) {
    const p = el('p', 'field-error');
    p.id = id;
    p.hidden = true;
    const icon = el('span', 'field-error-icon');
    icon.setAttribute('aria-hidden', 'true');
    const message = el('span', 'field-error-text');
    p.append(icon, message);
    // The field points here for its description, and a screen reader reads that even while this line is hidden.
    // So it holds words only while it shows: hiding it empties it, however the tool hides it.
    new MutationObserver(() => {
      icon.textContent = p.hidden ? '' : '!';
      if (p.hidden) message.textContent = '';
    }).observe(p, { attributes: true, attributeFilter: ['hidden'] });
    return p;
  }

  function create(cfg) {
    const $ = id => document.getElementById(id);
    const dom = {
      steps: $('planner-steps'), count: $('planner-count'), title: $('planner-title'),
      intro: $('planner-intro'), head: $('planner-step-head'), form: $('planner-form'),
      fields: $('planner-fields'), back: $('planner-back'), next: $('planner-next'),
      result: $('planner-result'), status: $('status'), undoBar: $('undo-bar'),
      undoLabel: $('undo-label'), undo: $('undo'), restart: $('restart'),
      dialog: $('restart-dialog'), confirm: $('confirm-restart'), cancel: $('cancel-restart')
    };
    // The steps shown right now. A step with showIf is left out until its answers call for it.
    const shown = () => cfg.steps.filter(s => !s.showIf || s.showIf(answers));
    let total = cfg.steps.length;
    let answers = cfg.initialAnswers();
    let current = 0;   // step index; total means the finished brief
    let furthest = 0;  // furthest step reached, so the step list can jump back to it
    let undoState = null;
    let keep = null;  // the leave message and Back (keep-work.js)
    let statusTimer;
    let stepTitles = '';  // the step list as last drawn, so it is redrawn only when a title changes
    const doneSeen = new Set();  // steps whose number has already popped as done
    const panel = dom.form.closest('.planner-panel');
    let steps = cfg.steps;
    // Called before anything reads the steps, so the list, the count and the buttons follow the answers.
    function sync() {
      steps = shown();
      total = steps.length;
      if (current > total) current = total;
    }
    const titles = () => { sync(); return steps.map(s => resolve(s.title, answers)).concat(cfg.resultTitle); };

    function announce(message) {
      dom.status.textContent = message;
      clearTimeout(statusTimer);
      statusTimer = setTimeout(() => { dom.status.textContent = ''; }, 5000);
    }

    function hideUndo() {
      undoState = null;
      dom.undoBar.hidden = true;
    }

    // Called whenever an answer changes. Undo for "Start over" ends once new work begins.
    function changed() {
      if (undoState) hideUndo();
      refresh();
    }

    // A small check mark (D-MOTION-3, December 13, 2026). It shows for everyone; only its drawing is motion
    // (.mv-check in pivot-labs.css). Screen readers skip it: the words beside it say what happened.
    function check() {
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('class', 'mv-check');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', 'M5 12.5l4.5 4.5L19 7.5');
      path.setAttribute('pathLength', '1');
      svg.append(path);
      return svg;
    }

    // A Copy button says "Copied" with the check for two seconds, then goes back. Its width stays put.
    function copied(button) {
      if (!button.dataset.label) button.dataset.label = button.textContent;
      button.style.minWidth = button.offsetWidth + 'px';
      button.replaceChildren(check(), 'Copied');
      clearTimeout(button.copiedTimer);
      button.copiedTimer = setTimeout(() => {
        button.textContent = button.dataset.label;
        button.style.minWidth = '';
      }, 2000);
    }

    const api = {
      get answers() { return answers; },
      check,
      copied,
      set(key, value) { answers[key] = value; changed(); },
      errorSlot,
      el,
      announce,
      goTo: index => { sync(); go(typeof index === 'string' ? steps.findIndex(s => s.id === index) : index); },
      restart: () => dom.dialog.showModal(),
      refresh: () => refresh()
    };

    // The top Start over button shows only once something has been typed or picked, or step 1 is behind them.
    function showRestart() {
      dom.restart.hidden = furthest === 0 && !cfg.isDirty(answers);
    }
    // Custom fields can change answers without going through the form handlers, so check after any action.
    ['input', 'change', 'click'].forEach(type => document.addEventListener(type, () => setTimeout(showRestart)));

    // Step list: finished and reached steps are buttons; later steps are plain text.
    function renderSteps() {
      dom.steps.replaceChildren();
      const items = titles();
      stepTitles = items.join('\n');
      items.forEach((title, i) => {
        const li = el('li');
        // furthest can be past the end while steps are hidden; it comes back into range if they're shown again.
        const reached = i <= Math.min(furthest, total);
        const node = el(reached ? 'button' : 'span', reached ? null : 'step-locked');
        if (reached) {
          node.type = 'button';
          node.addEventListener('click', () => go(i));
        }
        if (i === current) node.setAttribute('aria-current', 'step');
        else if (reached && i < Math.min(furthest, total)) {
          node.classList.add('step-done');
          // The number pops once, the first time this step turns done (motion only, in the stylesheet).
          if (!doneSeen.has(i)) { doneSeen.add(i); node.classList.add('mv-just-done'); }
        }
        const num = el('span', 'step-num', i < total ? String(i + 1) : '✓');
        num.setAttribute('aria-hidden', 'true');
        const label = el('span', 'step-title', title);
        const extra = (i < total ? ', step ' + (i + 1) + ' of ' + total : '') + (reached ? '' : ', not reached yet');
        node.append(num, label, el('span', 'visually-hidden', extra));
        li.append(node);
        dom.steps.append(li);
      });
    }

    function standardField(f) {
      const wrap = el('div', 'planner-field');
      wrap.dataset.field = f.id;
      const hintId = 'hint-' + f.id;
      const errId = 'err-' + f.id;
      const described = [];
      const label = resolve(f.label, answers) + (f.optional ? ' (optional)' : '');
      const hint = resolve(f.hint, answers);
      const tip = f.after ? resolve(f.after, answers) : '';
      const tipId = 'tip-' + f.id;
      if (f.type === 'choice' || f.type === 'multi') {
        const set = el('fieldset');
        set.append(el('legend', null, label));
        if (hint) { const h = el('p', 'hint', hint); h.id = hintId; set.append(h); described.push(hintId); }
        if (tip) { const t = el('p', 'hint field-tip', tip); t.id = tipId; set.append(t); described.push(tipId); }
        const opts = el('div', 'guide-options');
        const value = answers[f.id];
        resolve(f.options, answers).forEach((o, i) => {
          const lab = el('label');
          const input = el('input');
          input.type = f.type === 'choice' ? 'radio' : 'checkbox';
          input.name = f.id;
          input.value = o.value;
          input.id = f.id + '-' + i;
          input.dataset.answer = f.id;
          input.checked = f.type === 'choice' ? value === o.value : (value || []).includes(o.value);
          lab.append(input, el('span', null, resolve(o.label, answers)));
          opts.append(lab);
        });
        set.append(opts, errorSlot(errId));
        described.push(errId);
        set.setAttribute('aria-describedby', described.join(' '));
        wrap.append(set);
      } else {
        const id = 'field-' + f.id;
        const lab = el('label', null, label);
        lab.htmlFor = id;
        wrap.append(lab);
        if (hint) { const h = el('p', 'small field-hint', hint); h.id = hintId; wrap.append(h); described.push(hintId); }
        if (tip) { const t = el('p', 'small field-hint field-tip', tip); t.id = tipId; wrap.append(t); described.push(tipId); }
        const input = el(f.type === 'textarea' ? 'textarea' : 'input');
        if (f.type !== 'textarea') input.type = f.type === 'date' ? 'date' : 'text';
        if (f.type === 'text') input.autocomplete = 'off';
        input.id = id;
        input.dataset.answer = f.id;
        if (f.maxlength) input.maxLength = f.maxlength;
        if (f.placeholder) input.placeholder = resolve(f.placeholder, answers);
        input.value = answers[f.id] || '';
        described.push(errId);
        input.setAttribute('aria-describedby', described.join(' '));
        wrap.append(input, errorSlot(errId));
      }
      if (f.note) {
        const note = el('p', 'planner-note');
        note.dataset.note = f.id;
        note.setAttribute('aria-live', 'polite');
        wrap.append(note);
      }
      return wrap;
    }

    function renderStep() {
      const step = steps[current];
      step.fields.forEach(f => {
        // keepEmpty: fill only before the first visit (answer is null), so clearing every box stays cleared.
        const unset = f.keepEmpty ? answers[f.id] === null : isEmpty(answers[f.id]);
        if (f.default && unset) answers[f.id] = f.default(answers);
      });
      dom.count.textContent = 'Step ' + (current + 1) + ' of ' + total;
      dom.title.textContent = resolve(step.heading || step.title, answers);
      const intro = resolve(step.intro, answers);
      dom.intro.textContent = intro || '';
      dom.intro.hidden = !intro;
      dom.fields.replaceChildren();
      step.fields.forEach(f => {
        if (f.type === 'custom') {
          const wrap = el('div', 'planner-field');
          wrap.dataset.field = f.id;
          f.render(wrap, api);
          dom.fields.append(wrap);
        } else dom.fields.append(standardField(f));
      });
      // One speaking tip per step, after the first typed field. voice-tip.js picks the line for the device.
      const firstTyped = dom.fields.querySelector('textarea, input[type="text"]');
      if (firstTyped && window.voiceTipText) {
        const tip = el('p', 'small voice-tip no-print', window.voiceTipText());
        firstTyped.closest('.planner-field').after(tip);
      }
      dom.back.hidden = current === 0;
      refresh();
    }

    function nextLabel() {
      const step = steps[current];
      if (step.nextLabel) return resolve(step.nextLabel, answers);
      return current === total - 1 ? (cfg.finishLabel || 'Review my brief') : 'Continue';
    }

    // Show or hide conditional fields and update suggestion notes without rebuilding inputs.
    // Step titles can depend on answers (for example the chosen approach), so the step list follows.
    function refresh() {
      showRestart();
      if (titles().join('\n') !== stepTitles) renderSteps();
      if (current >= total) return;
      // The step count can change as answers show or hide steps.
      const count = 'Step ' + (current + 1) + ' of ' + total;
      if (dom.count.textContent !== count) dom.count.textContent = count;
      // The button label can depend on answers (for example a stage name typed on this step).
      const label = nextLabel();
      if (dom.next.textContent !== label) dom.next.textContent = label;
      steps[current].fields.forEach(f => {
        const wrap = dom.fields.querySelector('[data-field="' + f.id + '"]');
        if (!wrap) return;
        if (f.showIf) wrap.hidden = !f.showIf(answers);
        const note = wrap.querySelector('[data-note="' + f.id + '"]');
        if (note) note.textContent = f.note(answers) || '';
      });
    }

    function stepErrors(index) {
      const errors = [];
      steps[index].fields.forEach(f => {
        if (f.showIf && !f.showIf(answers)) return;
        if (f.type === 'custom') {
          if (f.validate) errors.push(...f.validate(answers));
          return;
        }
        if (f.optional || !isEmpty(answers[f.id])) return;
        const choice = f.type === 'choice' || f.type === 'multi';
        errors.push({
          errorId: 'err-' + f.id,
          focusId: choice ? f.id + '-0' : 'field-' + f.id,
          fieldId: f.id,
          message: f.error || (choice ? 'Choose an answer to continue.' : 'Fill this in to continue.')
        });
      });
      return errors;
    }

    function clearErrors() {
      dom.fields.querySelectorAll('.field-error').forEach(p => { p.hidden = true; });
      dom.fields.querySelectorAll('[aria-invalid]').forEach(n => n.removeAttribute('aria-invalid'));
    }

    function showErrors(found) {
      clearErrors();
      // Two checks can point at the same message; count it once.
      const errors = found.filter((e, i) => found.findIndex(x => x.errorId === e.errorId) === i);
      errors.forEach(e => {
        const slot = document.getElementById(e.errorId);
        if (slot) { slot.querySelector('.field-error-text').textContent = e.message; slot.hidden = false; }
        const target = e.fieldId
          ? dom.fields.querySelectorAll('[data-answer="' + e.fieldId + '"]')
          : [document.getElementById(e.focusId)];
        target.forEach(n => n && n.setAttribute('aria-invalid', 'true'));
      });
      const first = document.getElementById(errors[0].focusId);
      if (first) first.focus();
      announce(errors.length === 1 ? 'One answer needs attention.' : errors.length + ' answers need attention.');
    }

    function go(index, focus = true) {
      sync();
      if (index < 0 || index > total) return;
      dom.status.textContent = '';
      if (index === total) {
        // Check every step before showing the brief.
        for (let i = 0; i < total; i++) {
          const errors = stepErrors(i);
          if (errors.length) {
            current = i;
            render();
            showErrors(errors);
            return;
          }
        }
      }
      current = index;
      furthest = Math.max(furthest, index);
      render();
      if (keep) keep.moved();
      if (focus) {
        const heading = current === total ? dom.result.querySelector('h2') : dom.title;
        if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
        showTop();
      }
    }

    // Steps differ in height, so the page can end up scrolled past the new step (phones jumped to the footer).
    // Bring the step list and the new step to the top of the screen on every move between steps.
    function showTop() {
      const target = current === total ? dom.result : (dom.steps.closest('nav') || dom.steps);
      target.scrollIntoView({ block: 'start', behavior: 'auto' });
    }

    function render() {
      sync();
      const done = current === total;
      dom.head.hidden = done;
      dom.form.hidden = done;
      dom.result.hidden = !done;
      if (done) {
        dom.result.replaceChildren();
        cfg.renderResult(dom.result, answers, api);
        addKeep();
        // A teal check beside the record's heading. Decorative; hidden in print.
        const h = dom.result.querySelector('h2');
        if (h) { const mark = el('span', 'mv-done-mark', '✓'); mark.setAttribute('aria-hidden', 'true'); h.prepend(mark); }
        // Results reveal: the plan's parts come in one by one, the first time only (assets/js/reveal.js).
        if (window.PivotReveal) window.PivotReveal.play(dom.result);
      } else renderStep();
      // Progress bar on top of the tool panel: empty on step 1, full on the record.
      if (panel) panel.style.setProperty('--mv-progress', (total ? current / total : 1).toFixed(3));
      // Drawn after the step, so titles reflect answers the step sets as it opens.
      renderSteps();
      showRestart();
    }

    // Ways to keep the result besides Print: a Copy button (cfg.copy) and the line for people inside the LinkedIn
    // or Facebook app, where Print may do nothing. See keep-work.js.
    function addKeep() {
      const actions = dom.result.querySelector('.result-actions');
      if (!actions || !window.PivotKeep) return;
      const tip = actions.nextElementSibling;
      const last = tip && tip.matches('p.small') ? tip : actions;
      const note = window.PivotKeep.appNote();
      last.after(note);
      let after = [...actions.querySelectorAll('button')].filter(b => b.textContent.startsWith('Print')).pop();
      (cfg.copy || []).forEach(c => {
        const button = el('button', 'btn', c.label);
        button.type = 'button';
        after.after(button);
        after = button;
        window.PivotKeep.copy({
          button,
          text: () => window.PivotKeep.text(dom.result.querySelectorAll(resolve(c.from || 'article.brief', answers))),
          done: b => { copied(b); announce(c.done); },
          fallbackAfter: note
        });
      });
    }

    // Typing and choosing save answers right away, so Back and the step list keep them.
    function readInput(e) {
      const key = e.target.dataset.answer;
      if (!key) return;
      const field = steps[current].fields.find(f => f.id === key);
      if (field.type === 'multi') {
        answers[key] = [...dom.fields.querySelectorAll('[data-answer="' + key + '"]:checked')].map(n => n.value);
      } else answers[key] = e.target.value;
      const slot = document.getElementById('err-' + key);
      if (slot && !slot.hidden && !isEmpty(answers[key])) {
        slot.hidden = true;
        dom.fields.querySelectorAll('[data-answer="' + key + '"]').forEach(n => n.removeAttribute('aria-invalid'));
      }
      changed();
    }
    dom.form.addEventListener('input', readInput);
    dom.form.addEventListener('change', e => { if (e.target.type === 'radio' || e.target.type === 'checkbox') readInput(e); });
    // After Back, a browser can tick or fill the first step's old answers without telling the page. Start clean instead.
    dom.form.setAttribute('autocomplete', 'off');
    dom.form.addEventListener('submit', e => {
      e.preventDefault();
      sync();
      const errors = stepErrors(current);
      if (errors.length) { showErrors(errors); return; }
      go(current + 1);
    });
    dom.back.addEventListener('click', () => go(current - 1));

    // Start over: confirm first, then offer undo until new answers are entered.
    dom.restart.addEventListener('click', () => dom.dialog.showModal());
    dom.cancel.addEventListener('click', () => dom.dialog.close());
    dom.confirm.addEventListener('click', () => {
      undoState = { answers: clone(answers), current, furthest };
      dom.dialog.close();
      answers = cfg.initialAnswers();
      current = 0;
      furthest = 0;
      doneSeen.clear();
      if (window.PivotReveal) window.PivotReveal.forget(dom.result);
      render();
      dom.undoLabel.textContent = 'Answers cleared.';
      dom.undoBar.hidden = false;
      dom.title.tabIndex = -1;
      dom.title.focus({ preventScroll: true });
      showTop();
      announce('Answers cleared. You can undo this.');
    });
    dom.undo.addEventListener('click', () => {
      if (!undoState) return;
      ({ answers, current, furthest } = undoState);
      hideUndo();
      render();
      const heading = current === total ? dom.result.querySelector('h2') : dom.title;
      if (heading) { heading.tabIndex = -1; heading.focus(); }
      announce('Answers restored.');
    });

    // Keep keyboard focus inside open dialogs.
    document.querySelectorAll('dialog').forEach(dialog => {
      dialog.addEventListener('keydown', event => {
        if (event.key !== 'Tab') return;
        const controls = [...dialog.querySelectorAll('button,input,select,textarea,[tabindex="0"]')]
          .filter(c => !c.matches(':disabled') && c.getClientRects().length);
        const first = controls[0], last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      });
    });

    // Ask before a link, a refresh or closing the page clears the answers. Back on the phone or in the browser goes to
    // the step before, and asks only on the first one. A step this visit hasn't reached can't be opened that way.
    if (window.PivotKeep) {
      keep = window.PivotKeep.guard(() => cfg.isDirty(answers), null, {
        current: () => current,
        go: index => go(Math.min(index, furthest))
      });
    }

    render();
    // The first step is drawn. Show what was held back below it (see .planner-page in the stylesheet).
    document.body.classList.add('planner-ready');
    return api;
  }

  return { create, el, errorSlot };
})();
