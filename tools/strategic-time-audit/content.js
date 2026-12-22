'use strict';
/*
  Strategic Time Audit content: what matters, last week’s hours, what needed you, next week, and the audit page.
  Shared engine: assets/js/guided-planner.js (the steps). No changes to the engine or the shared stylesheet.

  Every prompt describes time, never the person. There is no ideal split and no benchmark by title.
  "Not sure" never counts against anyone. The same answers always give the same audit.
  Nothing is saved or sent anywhere.
  Credit (About this tool only): Peter F. Drucker, The Effective Executive (Harper & Row, 1967), "Know Thy Time".
  Approved copy: December 7, 2026 (project plan, "approved").
*/
const StrategicTimeAudit = (() => {
  const el = GuidedPlanner.el;
  const text = value => (value || '').trim();

  // The five kinds of time, in the order they show. The first is the work that matters most.
  const KINDS = [
    { id: 'priority', name: 'Work on what matters most', hint: 'The things you named in step 1.' },
    { id: 'meetings', name: 'Meetings', hint: 'Scheduled ones, whether you ran them or just attended.' },
    { id: 'messages', name: 'Email and messages', hint: 'Reading, writing and replying.' },
    { id: 'interrupt', name: 'Interruptions and quick questions', hint: 'Drop-ins, pings and urgent asks. These rarely show on a calendar, so think back over the last few days.' },
    { id: 'other', name: 'Other work', hint: 'Everything else that needed doing, like approvals, reports and routine tasks.' }
  ];
  const OTHERS = KINDS.filter(k => k.id !== 'priority');
  const kind = id => KINDS.find(k => k.id === id);

  // Small moves, by where the hours come from. Common practice, in our own words.
  const MOVES = {
    meetings: [
      { value: 'skip', label: "Skip one I don’t need to be in" },
      { value: 'shorter', label: 'Make one shorter' },
      { value: 'less', label: 'Meet less often' },
      { value: 'notes', label: 'Ask for notes instead of attending' }
    ],
    messages: [
      { value: 'set', label: 'Check at set times, not all day' },
      { value: 'alerts', label: 'Turn off alerts for one block' },
      { value: 'once', label: 'Handle one kind of message once a day' }
    ],
    interrupt: [
      { value: 'window', label: 'Set a time for quick questions' },
      { value: 'away', label: 'Work somewhere else for one block' },
      { value: 'wait', label: 'Ask what can wait until a set time' }
    ],
    other: [
      { value: 'handoff', label: 'Hand one piece off' },
      { value: 'less', label: 'Do it less often' },
      { value: 'drop', label: 'Drop one' }
    ]
  };
  const ELSE = { value: 'else', label: 'Something else' };
  const movesFor = id => (MOVES[id] || []).concat([ELSE]);

  const NEED = [
    { value: 'most', label: 'Most of it' },
    { value: 'half', label: 'About half' },
    { value: 'little', label: 'Little of it' },
    { value: 'unsure', label: 'Not sure' }
  ];
  const needLabel = v => (NEED.find(n => n.value === v) || {}).label || '';

  // Numbers: whole or decimal hours. A blank box counts as none.
  function num(value) {
    const s = String(value === undefined || value === null ? '' : value).trim().replace(',', '.');
    if (s === '') return 0;
    return /^\d+(\.\d+)?$/.test(s) ? parseFloat(s) : NaN;
  }
  const fmtHours = n => (Math.round(n * 10) / 10).toString();
  const hoursWord = n => fmtHours(n) + (Math.abs(n - 1) < 0.001 ? ' hour' : ' hours');
  const hoursOf = (a, id) => { const n = num(a['h_' + id]); return isNaN(n) ? 0 : n; };
  const total = a => { const n = num(a.total); return isNaN(n) ? 0 : n; };
  const counted = a => KINDS.reduce((sum, k) => sum + hoursOf(a, k.id), 0);
  const withHours = a => OTHERS.filter(k => hoursOf(a, k.id) > 0);

  // Where the hours come from. A chosen kind with hours wins. "I’m not sure" uses the kind you said
  // little of it needed you (the most hours if more than one), so the plan agrees with the note on the
  // audit page; if you marked none, it uses the kind with the most hours among those not marked
  // "most of it", and a "most of it" kind only if nothing else has hours. Ties go in list order.
  // Nothing chosen yet (or a kind that no longer has hours) gives no source, so the moves wait.
  const mostHours = (a, list) => list.reduce((best, k) => (hoursOf(a, k.id) > hoursOf(a, best.id) ? k : best), list[0]);
  const littleKinds = a => withHours(a).filter(k => a['need_' + k.id] === 'little');
  function source(a) {
    const open = withHours(a);
    if (!open.length) return null;
    if (a.source === 'unsure') {
      const little = littleKinds(a);
      const notMost = open.filter(k => a['need_' + k.id] !== 'most');
      return mostHours(a, little.length ? little : notMost.length ? notMost : open);
    }
    return open.find(k => k.id === a.source) || null;
  }

  // Dates
  function parseDate(value) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text(value));
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  const fmtDate = d => d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  function inAWeek() {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    const pad = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  // A labelled number box with a hint and an error slot, used by the custom fields.
  function numberBox(wrap, api, o) {
    const label = el('label', null, o.label);
    label.htmlFor = 'field-' + o.id;
    const hint = el('p', 'small field-hint', o.hint);
    hint.id = 'hint-' + o.id;
    const input = el('input');
    input.type = 'text';
    input.inputMode = 'decimal';
    input.autocomplete = 'off';
    input.maxLength = 6;
    input.id = 'field-' + o.id;
    input.value = api.answers[o.id] || '';
    input.setAttribute('aria-describedby', 'hint-' + o.id + ' err-' + o.id);
    input.addEventListener('input', () => {
      input.removeAttribute('aria-invalid');
      api.set(o.id, input.value);
      const old = document.getElementById('err-' + o.id);
      if (old) old.hidden = true;
      if (o.onInput) o.onInput();
    });
    wrap.append(label, hint, input, api.errorSlot('err-' + o.id));
    return input;
  }

  // Step 2: last week’s total and the hours in each kind of time.
  const hoursField = {
    id: 'hours',
    type: 'custom',
    render(wrap, api) {
      const a = api.answers;
      const live = el('p', 'planner-note audit-live');
      live.setAttribute('aria-live', 'polite');
      const update = () => {
        const left = total(a) - counted(a);
        // An hours message already showing is checked again when a box or the total changes.
        const slot = wrap.querySelector('#err-hours');
        if (slot && !slot.hidden && counted(a) <= total(a)) {
          slot.hidden = true;
          wrap.querySelectorAll('.audit-row [aria-invalid]').forEach(n => n.removeAttribute('aria-invalid'));
        }
        if (!total(a) || isNaN(num(a.total))) { live.textContent = ''; return; }
        live.textContent = left >= 0
          ? 'Not counted yet: ' + hoursWord(left) + '.'
          : "That’s " + hoursWord(-left) + ' more than your total.';
      };
      numberBox(wrap, api, { id: 'total', label: 'About how many hours did you work last week?',
        hint: 'Count evenings or weekends if you worked them.', onInput: update });

      const set = el('fieldset', 'audit-kinds');
      set.append(el('legend', null, 'How many of those hours went to each of these?'));
      const note = el('p', 'hint', 'Half hours are fine. Leave a box blank for none. Count each hour in one place only. A meeting about one of your priorities can go under either.');
      note.id = 'hint-kinds';
      set.append(note);
      KINDS.forEach(k => {
        const row = el('div', 'audit-row');
        const lab = el('label', null, k.name);
        lab.htmlFor = 'field-h_' + k.id;
        const hint = el('span', 'small audit-hint', k.hint);
        hint.id = 'hint-h_' + k.id;
        const rowText = el('div', 'audit-row-text');
        rowText.append(lab, hint);
        const input = el('input');
        input.type = 'text';
        input.inputMode = 'decimal';
        input.autocomplete = 'off';
        input.maxLength = 6;
        input.id = 'field-h_' + k.id;
        input.value = a['h_' + k.id] || '';
        input.setAttribute('aria-describedby', 'hint-kinds hint-h_' + k.id + ' err-hours');
        input.addEventListener('input', () => {
          input.removeAttribute('aria-invalid');
          api.set('h_' + k.id, input.value);
          const old = document.getElementById('err-hours');
          if (old) old.hidden = true;
          // A source or move picked earlier may no longer fit these hours; the next step asks again.
          update();
        });
        row.append(rowText, input);
        set.append(row);
      });
      set.append(api.errorSlot('err-hours'), live);
      wrap.append(set);
      update();
    },
    validate(a) {
      const t = num(a.total);
      if (text(a.total) === '' || isNaN(t) || t <= 0) {
        return [{ errorId: 'err-total', focusId: 'field-total', message: 'Enter your hours for last week, like 40 or 42.5.' }];
      }
      if (t > 120) {
        return [{ errorId: 'err-total', focusId: 'field-total', message: 'Check this number. The most this tool takes is 120 hours.' }];
      }
      for (const k of KINDS) {
        const n = num(a['h_' + k.id]);
        if (isNaN(n)) return [{ errorId: 'err-hours', focusId: 'field-h_' + k.id, message: 'Use numbers only, like 4 or 4.5.' }];
      }
      if (counted(a) > t) {
        return [{ errorId: 'err-hours', focusId: 'field-h_other', message: 'These add up to more than the hours you worked. Check one of them, or change your total.' }];
      }
      if (!withHours(a).length) {
        return [{ errorId: 'err-hours', focusId: 'field-h_meetings', message: 'Add hours to at least one of meetings, messages, interruptions or other work. If none fit, put them in Other work.' }];
      }
      return [];
    }
  };

  // Step 3: one question for each kind that has hours.
  const needFields = OTHERS.map(k => ({
    id: 'need_' + k.id,
    type: 'choice',
    label: a => 'How much of your time in ' + k.name.toLowerCase() + ' needed you? (' + hoursWord(hoursOf(a, k.id)) + ')',
    showIf: a => hoursOf(a, k.id) > 0,
    options: NEED
  }));

  const trimField = {
    id: 'trim',
    type: 'textarea',
    optional: true,
    maxlength: 400,
    label: "What’s one thing in there you’d shorten, hand off or stop if you could?"
  };

  // Step 4: next week.
  const targetField = {
    id: 'target',
    type: 'custom',
    render(wrap, api) {
      const a = api.answers;
      const note = el('p', 'planner-note');
      note.setAttribute('aria-live', 'polite');
      const update = () => { note.textContent = hoursOf(a, 'priority') > 0 || text(a.h_priority) !== '' ? 'Last week: ' + hoursWord(hoursOf(a, 'priority')) + '.' : ''; };
      // Gentle, never blocking: shown when the target is at least 6 hours more than last week's, and also double it or over half of last week's total.
      const big = el('p', 'planner-note');
      big.setAttribute('aria-live', 'polite');
      const bigUpdate = () => {
        const t = num(a.target), last = hoursOf(a, 'priority');
        const jump = !isNaN(t) && t > 0 && t <= 120 && t - last >= 6 && (t >= 2 * last || (total(a) > 0 && t > total(a) / 2));
        big.textContent = jump ? 'That’s a big step up from last week. A smaller step may be easier to keep. You can keep this number if it feels right.' : '';
      };
      numberBox(wrap, api, { id: 'target', label: 'How many hours would you like to give to what matters most next week?',
        hint: 'Your number, not a rule. Pick one you can reach. A couple more hours is often a big change.', onInput: bigUpdate });
      wrap.append(note, big);
      update();
      bigUpdate();
    },
    validate(a) {
      const n = num(a.target);
      if (!isNaN(n) && n > 120) {
        return [{ errorId: 'err-target', focusId: 'field-target', message: 'That’s more than 120 hours. Check the number and try again.' }];
      }
      if (text(a.target) === '' || isNaN(n) || n <= 0) {
        return [{ errorId: 'err-target', focusId: 'field-target', message: 'Enter a number of hours, like 12.' }];
      }
      return [];
    }
  };

  const sourceField = {
    id: 'source',
    type: 'choice',
    label: 'Where will those hours come from?',
    options: a => withHours(a).map(k => ({ value: k.id, label: k.name })).concat([{ value: 'unsure', label: "I’m not sure" }]),
    note: a => {
      const s = a.source === 'unsure' ? source(a) : null;
      if (!s) return '';
      // A bigger block marked "most of it" was passed over, so don't call this one the biggest of all.
      const passed = withHours(a).some(k => a['need_' + k.id] === 'most' && hoursOf(a, k.id) > hoursOf(a, s.id));
      return "We’ll look at " + s.name.toLowerCase() + (littleKinds(a).length ? ', where you said little of it needed you.'
        : passed ? ', your biggest block of time that didn’t mostly need you.' : ', your biggest block.');
    }
  };

  // The moves depend on the source picked just above, so this field draws its own choices
  // and draws them again whenever the source changes.
  const moveField = {
    id: 'move',
    type: 'custom',
    render(wrap, api) {
      const set = api.el('fieldset');
      const slot = api.errorSlot('err-move');
      function draw() {
        const a = api.answers;
        const s = source(a);
        const moves = s ? movesFor(s.id) : [];
        if (a.move && !moves.some(m => m.value === a.move)) api.set('move', '');
        set.replaceChildren(api.el('legend', null, 'Which move fits?'));
        if (!s) {
          set.append(api.el('p', 'hint', 'Pick where the hours will come from, and the moves that fit will show here.'), slot);
          return;
        }
        const opts = api.el('div', 'guide-options');
        moves.forEach((m, i) => {
          const lab = api.el('label');
          const input = api.el('input');
          input.type = 'radio';
          input.name = 'move';
          input.value = m.value;
          input.id = 'move-' + i;
          input.dataset.answer = 'move';
          input.checked = api.answers.move === m.value;
          lab.append(input, api.el('span', null, m.label));
          opts.append(lab);
        });
        set.append(opts, slot);
      }
      draw();
      wrap.append(set);
      const form = wrap.closest('form') || document;
      form.addEventListener('change', e => {
        if (e.target && e.target.name === 'source' && document.body.contains(wrap)) draw();
      });
    },
    validate(a) {
      if (!withHours(a).length) return [];
      if (a.source !== 'unsure' && !withHours(a).some(k => k.id === a.source)) {
        return [{ errorId: 'err-source', focusId: 'source-0', message: 'Choose where the hours will come from.' }];
      }
      const s = source(a);
      if (!s) return [];
      if (!movesFor(s.id).some(m => m.value === a.move)) {
        return [{ errorId: 'err-move', focusId: 'move-0', message: 'Choose a move to continue.' }];
      }
      return [];
    }
  };

  const steps = [
    {
      id: 'matters',
      title: 'What matters most',
      intro: 'Start with where you want your time to go. Without that, any week can look fine.',
      fields: [
        { id: 'p1', type: 'text', maxlength: 120,
          label: 'What are the one to three things that matter most for you in the next month or two?',
          hint: 'Work that moves something forward, like finishing a plan, helping someone grow or fixing a process.',
          error: 'Name at least one thing to continue.' },
        { id: 'p2', type: 'text', optional: true, maxlength: 120, label: 'A second thing' },
        { id: 'p3', type: 'text', optional: true, maxlength: 120, label: 'A third thing' }
      ]
    },
    {
      id: 'week',
      title: 'Last week',
      intro: "Skim last week’s calendar and your sent messages. Rough hours are fine.",
      fields: [hoursField]
    },
    {
      id: 'need',
      title: 'What needed you',
      intro: "Some meetings and questions are the job. Leading means being available. For each kind of time below, think about whether it needed you in particular. What would have happened if you hadn’t been there? Could someone else have handled it just as well?",
      fields: needFields.concat([trimField])
    },
    {
      id: 'next',
      title: 'Next week',
      intro: 'Pick one small change. One is plenty.',
      fields: [
        targetField,
        sourceField,
        moveField,
        { id: 'protect', type: 'text', maxlength: 120,
          label: 'When will you protect time for what matters most?',
          hint: 'One block. For example: Tuesday 9 to 11.',
          error: 'Name one block to continue.' },
        { id: 'lookAgain', type: 'date', optional: true, label: 'When will you look again?',
          default: () => inAWeek() }
      ]
    }
  ];

  // The audit page
  function section(title, step, api, label) {
    const s = el('section', 'brief-section');
    const head = el('div', 'brief-section-head');
    head.append(el('h3', null, title));
    if (step !== null) {
      const edit = el('button', 'btn brief-edit no-print', 'Edit');
      edit.type = 'button';
      edit.setAttribute('aria-label', 'Edit ' + label);
      edit.addEventListener('click', () => api.goTo(step));
      head.append(edit);
    }
    s.append(head);
    return s;
  }

  function renderResult(container, a, api) {
    const t = total(a);
    const mine = hoursOf(a, 'priority');
    const share = h => Math.round((h / t) * 100) + '%';
    const left = Math.max(0, t - counted(a));

    const head = el('div', 'result-head no-print');
    head.append(el('p', 'eyebrow', 'Your audit'), el('h2', null, 'Where your week went'),
      el('p', null, 'Use Edit to change any part, then copy it, print it or save it as a PDF to keep.'));
    container.append(head);

    const actions = el('div', 'result-actions no-print');
    const print = el('button', 'btn primary', 'Print or save as PDF');
    print.type = 'button';
    print.addEventListener('click', () => window.print());
    const editAll = el('button', 'btn', 'Edit my answers');
    editAll.type = 'button';
    editAll.addEventListener('click', () => api.goTo(0));
    const again = el('button', 'btn', 'Start over');
    again.type = 'button';
    again.addEventListener('click', () => api.restart());
    actions.append(print, editAll, again);
    container.append(actions,
      el('p', 'small no-print', 'In the print window, choose “Save as PDF” to keep a digital copy, and turn off browser headers and footers for a cleaner page.'));

    const doc = el('article', 'brief');
    doc.setAttribute('aria-label', 'Time audit');
    const brand = el('div', 'brief-brand', 'Pivot Labs');
    brand.append(el('span', null, 'Navigating Everyday Leadership'));
    const top = el('div', 'brief-top');
    const titleWrap = el('div');
    titleWrap.append(el('p', 'eyebrow', 'Time audit'), el('h3', 'brief-title', 'Where your week went'));
    top.append(titleWrap);
    doc.append(brand, top);

    // Summary
    const sum = el('section', 'brief-section audit-summary');
    sum.append(el('p', 'audit-big', 'Last week, about ' + fmtHours(mine) + ' of ' + fmtHours(t) + ' hours went to what matters most (' + share(mine) + ').'));
    sum.append(el('p', null, "Next week’s target: " + hoursWord(num(a.target)) + '. This is one week. Another week may look different, and some of this time is the job.'));
    doc.append(sum);

    // Where the time went
    const where = section('Where the time went', 1, api, 'your hours');
    const bar = el('div', 'audit-bar');
    bar.setAttribute('aria-hidden', 'true');
    KINDS.forEach(k => {
      const h = hoursOf(a, k.id);
      if (h <= 0) return;
      const seg = el('span', 'audit-seg audit-seg-' + k.id);
      seg.style.flexGrow = String(h);
      bar.append(seg);
    });
    if (left > 0) { const seg = el('span', 'audit-seg audit-seg-left'); seg.style.flexGrow = String(left); bar.append(seg); }
    where.append(bar);
    // A small color square beside each row name matches the bar. It is decoration; the name carries the meaning.
    const rowHead = (id, name) => {
      const th = el('th');
      const dot = el('span', 'audit-dot audit-dot-' + id);
      dot.setAttribute('aria-hidden', 'true');
      th.append(dot, document.createTextNode(name));
      return th;
    };
    // Each cell carries its column name so a narrow screen can stack the rows.
    const labelCells = tr => ['Hours', 'Share of the week', 'Needed you'].forEach((t, i) => { tr.children[i + 1].dataset.label = t; });
    const table = el('table', 'brief-table audit-table');
    const cap = el('caption', 'visually-hidden', 'Hours last week by kind of time');
    table.append(cap);
    const thead = el('thead');
    const hr = el('tr');
    ['Kind of time', 'Hours', 'Share of the week', 'Needed you'].forEach(h => { const th = el('th', null, h); th.scope = 'col'; hr.append(th); });
    thead.append(hr);
    const tbody = el('tbody');
    KINDS.forEach(k => {
      const h = hoursOf(a, k.id);
      if (h <= 0 && k.id !== 'priority') return;
      const tr = el('tr');
      tr.append(rowHead(k.id, k.name), el('td', null, fmtHours(h)), el('td', null, share(h)),
        el('td', null, k.id === 'priority' ? 'Not asked' : needLabel(a['need_' + k.id])));
      tr.firstChild.scope = 'row';
      labelCells(tr);
      tbody.append(tr);
    });
    if (left > 0) {
      const tr = el('tr');
      tr.append(rowHead('left', 'Not counted'), el('td', null, fmtHours(left)), el('td', null, share(left)), el('td', null, 'Not asked'));
      tr.firstChild.scope = 'row';
      labelCells(tr);
      tbody.append(tr);
    }
    table.append(thead, tbody);
    where.append(table);
    const little = withHours(a).filter(k => a['need_' + k.id] === 'little').map(k => k.name.toLowerCase());
    if (little.length) {
      where.append(el('p', 'audit-note', 'You said little of this needed you: ' + little.join(', ') + ". That’s a good place to look first."));
    }
    doc.append(where);

    // What matters most
    const matters = section('What matters most', 0, api, 'what matters most');
    const ul = el('ul');
    ['p1', 'p2', 'p3'].forEach(id => { if (text(a[id])) ul.append(el('li', null, text(a[id]))); });
    matters.append(ul);
    doc.append(matters);

    // One thing to change
    if (text(a.trim)) {
      const n = section("One thing you’d change", 2, api, "what you’d change");
      n.append(el('p', 'brief-text', text(a.trim)));
      doc.append(n);
    }

    // Next week
    const s = source(a);
    const moveOpt = s ? movesFor(s.id).find(m => m.value === a.move) : null;
    const next = section('Next week', 3, api, 'next week');
    const dl = el('dl');
    const add = (term, value) => { dl.append(el('dt', null, term), el('dd', null, value)); };
    add('Time for what matters most', hoursWord(num(a.target)) + ' (last week: ' + hoursWord(mine) + ')');
    if (s) add('Where it comes from', s.name);
    if (moveOpt) add('The move', moveOpt.label);
    if (text(a.protect)) add('The protected block', text(a.protect));
    next.append(dl);
    doc.append(next);

    // Look back
    const d = parseDate(a.lookAgain);
    const back = section('Look again', 3, api, 'your look-again date');
    back.append(el('p', null, d ? 'Look again on ' + fmtDate(d) + '.' : 'Look again a week from now.'));
    const q = el('ul');
    ['Did the protected block hold?', 'What moved into it?', 'What will you keep, change or drop?'].forEach(x => q.append(el('li', null, x)));
    back.append(q);
    doc.append(back);

    // Notes and footer
    const notes = el('section', 'brief-section');
    notes.append(el('h3', null, 'Notes'));
    notes.append(el('p', 'small no-print', 'Space to write on the printout.'));
    const ruled = el('div', 'brief-lines');
    ruled.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 2; i++) ruled.append(el('div'));
    notes.append(ruled);
    const end = el('div', 'brief-end');
    end.append(notes);
    const foot = el('footer', 'brief-foot');
    foot.append(el('p', null, 'Made with the Pivot Labs Strategic Time Audit · ' +
      new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })));
    end.append(foot);
    doc.append(end);
    container.append(doc);
  }

  function initialAnswers() {
    return { p1: '', p2: '', p3: '', total: '', h_priority: '', h_meetings: '', h_messages: '', h_interrupt: '', h_other: '',
      need_meetings: '', need_messages: '', need_interrupt: '', need_other: '', trim: '',
      target: '', source: '', move: '', protect: '', lookAgain: '' };
  }
  const blankAnswers = JSON.stringify(initialAnswers());
  // The look-again date is filled in for the person, so it alone does not count as work to lose.
  const isDirty = a => JSON.stringify(Object.assign({}, a, { lookAgain: '' })) !== blankAnswers;

  return { steps, initialAnswers, isDirty, renderResult,
    copy: [{ label: 'Copy audit', done: 'Audit copied.' }],
    resultTitle: 'Your audit', finishLabel: 'See my audit',
    // Exposed for testing the numbers and the source rule.
    _test: { num, source, counted, total } };
})();
