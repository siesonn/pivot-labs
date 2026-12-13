'use strict';
/*
  Training Evaluation Planner content: the result you want, what changes at work, the end of the session,
  and a plan of what to check, when, and who to ask. The step engine is shared: assets/js/guided-planner.js.

  Research: builds/evaluation-planner/research.md in the project files (December 12, 2026).
  - Four questions most methods share, planned from the result back. They come from Donald L. Kirkpatrick's
    work on evaluating training. Starting from the result, a few behaviors, and support after the session
    come from James D. and Wendy Kayser Kirkpatrick's 2016 update.
  - TRADEMARKS: Kirkpatrick Partners holds "Kirkpatrick Four Levels" and "Blended Evaluation Plan" (registered)
    and filed "New World Kirkpatrick Model" (2024). Never use those phrases, never number the questions as
    levels. "Return On Expectations" (a claimed service mark) appears only in About this tool, with the
    not-endorsed line. ROI and Phillips are left out (owner card, December 12: "Leave money out").
  - End-of-session questions ask about use, not enjoyment (Blume and colleagues 2010; Sitzmann and colleagues 2008).
  - "Now and before" self-ratings: Howard (1980), response-shift bias.
  - Look for stories: Brinkerhoff, The Success Case Method (2003).
  - A number to track and the same check before and after (owner's idea, December 13, 2026, D-MEASURE). Pairing
    "can they" (a check) with "are they" (at work) comes from Alliger and colleagues (1997): learning measures and
    behavior measures are only loosely linked. Tracking a number and pre/post checks are common practice.
    The readings land on the Training Follow-Through Planner's calendar at 30, 60 and 90 days.
  - The rest is common practice.
  The check methods match the Learning Objective Writer's "How you'll know" lines, so the two tools fit together.

  Bias Check: nothing here rates a person. Behaviors are things anyone could see, and the plan asks more than
  one view (manager, the people they lead, peers, the people themselves). The same answers always give the
  same result.
*/
const TrainingEvaluationPlanner = (() => {
  const el = GuidedPlanner.el;
  const text = value => (value || '').trim();
  const MAX_DO = 3;
  const MAX_OBJ = 5;
  const MAX_ASK = 3;

  // A sentence typed by someone, ending with one stop.
  const stop = value => {
    const s = text(value);
    return s && !/[.!?]$/.test(s) ? s + '.' : s;
  };

  // A capital letter to start, for lines that print on their own.
  const cap = value => value ? value.charAt(0).toUpperCase() + value.slice(1) : value;

  // Step 2: who could notice
  const noticers = [
    { value: 'manager', label: 'Their manager', phrase: 'their manager' },
    { value: 'team', label: 'The people they lead', phrase: 'the people they lead' },
    { value: 'peers', label: 'Their peers', phrase: 'their peers' },
    { value: 'self', label: 'The people themselves', phrase: 'the people themselves' },
    { value: 'others', label: 'Customers or other teams', phrase: 'customers or other teams' }
  ];
  function joinList(items) {
    if (items.length < 2) return items.join('');
    if (items.length === 2) return items[0] + ' and ' + items[1];
    return items.slice(0, -1).join(', ') + ', and ' + items.at(-1);
  }
  function whoToAsk(row) {
    const picked = noticers.filter(n => (row.who || []).includes(n.value)).map(n => n.phrase);
    return picked.length ? joinList(picked) : 'someone who sees them at work';
  }

  const whens = [
    { value: 'one', label: 'About a month after', heading: 'About a month after' },
    { value: 'two', label: 'About two months after', heading: 'About two months after' },
    { value: 'three', label: 'About three months after', heading: 'About three months after' }
  ];
  const when = a => whens.find(w => w.value === a.when) || whens[0];

  const supports = [
    { value: 'checkin', label: 'A check-in with their manager soon after' },
    { value: 'aid', label: 'A reminder or a one-page job aid' },
    { value: 'chance', label: 'A real chance to use it in the first week or two' },
    { value: 'followup', label: 'A follow-up session' },
    { value: 'partner', label: 'A partner to practice with' }
  ];

  // Step 3: ways to check, matching the Learning Objective Writer's levels.
  const checks = [
    { value: 'list', label: 'Ask them to list or name it without notes.' },
    { value: 'explain', label: 'Ask them to explain it in their own words.' },
    { value: 'watch', label: 'Watch them do it on a real or practice example.' },
    { value: 'case', label: 'Give them a case to sort out.' },
    { value: 'choose', label: 'Ask them to choose between options and say why.' },
    { value: 'make', label: 'Ask them to make one, then look at it together.' },
    { value: 'unsure', label: 'Not sure yet' }
  ];
  const checkLine = value => value === 'unsure'
    ? 'Pick a way to check this before the session.'
    : (checks.find(c => c.value === value) || {}).label;

  const questions = [
    { value: 'first', label: 'What will you use first?' },
    { value: 'block', label: 'What might get in the way of using this at work?' },
    { value: 'useful', label: 'How useful was this for your work, from 1 to 5?' },
    { value: 'sure', label: 'How sure are you that you can do this at work, from 1 to 5?' },
    { value: 'better', label: 'What would make this more useful next time?' }
  ];

  const blankDo = id => ({ id, what: '', who: [] });
  const blankObj = id => ({ id, what: '', check: '' });
  const doKept = a => a.dos.filter(r => text(r.what));
  const objFilled = r => text(r.what) || r.check;
  const objKept = a => a.objectives.filter(r => text(r.what));
  const anySelf = a => doKept(a).some(r => (r.who || []).includes('self'));
  const managerLine = a => doKept(a).some(r => (r.who || []).includes('manager')) || (a.support || []).includes('checkin');

  // Pasted objectives: one per line. Drops numbers and bullets, and the "I can" lines the
  // Learning Objective Writer adds when its switch is on.
  function splitPaste(value) {
    const lines = String(value || '').split(/\r?\n/)
      .map(l => l.replace(/^\s*(\d+[.)]|[-*•])\s*/, '').trim())
      .filter(Boolean);
    const hasFull = lines.some(l => /^by the end\b/i.test(l));
    return hasFull ? lines.filter(l => !/^i can\b/i.test(l)) : lines;
  }

  // Repeating rows, shared by steps 2 and 3
  function rowRemove(api, label, onRemove) {
    const remove = el('button', 'btn row-remove', 'Remove');
    remove.type = 'button';
    remove.setAttribute('aria-label', label);
    remove.addEventListener('click', onRemove);
    return remove;
  }

  function renderDos(wrap, api) {
    const a = api.answers;
    const list = el('div', 'row-list');
    wrap.append(list);
    function draw(focusId) {
      list.replaceChildren();
      wrap.querySelector('.row-add')?.remove();
      a.dos.forEach((row, index) => {
        const card = el('div', 'row-card');
        const set = el('fieldset');
        set.append(el('legend', 'row-legend', 'At work, ' + (index + 1)));
        const field = el('div', 'field');
        const id = 'do-' + row.id + '-what';
        const label = el('label', null, 'What should people do at work?');
        label.htmlFor = id;
        const hint = el('p', 'small field-hint', 'Something someone could see or hear, like “ask for input before deciding.”');
        hint.id = id + '-hint';
        const slot = api.errorSlot('err-' + id);
        const input = el('input');
        input.type = 'text';
        input.autocomplete = 'off';
        input.maxLength = 160;
        input.id = id;
        input.value = row.what;
        input.setAttribute('aria-describedby', hint.id + ' ' + slot.id);
        input.addEventListener('input', () => {
          row.what = input.value;
          if (text(input.value)) { slot.hidden = true; input.removeAttribute('aria-invalid'); }
          api.set('dos', a.dos);
        });
        field.append(label, hint, input, slot);
        set.append(field);

        const whoSet = el('fieldset', 'who-set');
        whoSet.append(el('legend', null, 'Who could notice? (pick any)'));
        const opts = el('div', 'guide-options who-options');
        noticers.forEach((n, i) => {
          const lab = el('label');
          const box = el('input');
          box.type = 'checkbox';
          box.value = n.value;
          box.id = 'do-' + row.id + '-who-' + i;
          box.checked = (row.who || []).includes(n.value);
          box.addEventListener('change', () => {
            row.who = noticers.filter((m, j) => opts.querySelectorAll('input')[j].checked).map(m => m.value);
            api.set('dos', a.dos);
          });
          lab.append(box, el('span', null, n.label));
          opts.append(lab);
        });
        whoSet.append(opts);
        set.append(whoSet);

        if (a.dos.length > 1) {
          set.append(rowRemove(api, 'Remove item ' + (index + 1), () => {
            a.dos.splice(index, 1);
            api.set('dos', a.dos);
            draw();
            (wrap.querySelector('button.row-add') || list.querySelector('input'))?.focus();
            api.announce('Removed.');
          }));
        }
        card.append(set);
        list.append(card);
      });
      if (a.dos.length < MAX_DO) {
        const add = el('button', 'btn row-add', 'Add another');
        add.type = 'button';
        add.addEventListener('click', () => {
          const row = blankDo(a.nextRow++);
          a.dos.push(row);
          api.set('dos', a.dos);
          draw('do-' + row.id + '-what');
        });
        wrap.append(add);
      } else {
        wrap.append(el('p', 'small row-add', 'Three is the most. A few you can see beat a long list.'));
      }
      if (focusId) document.getElementById(focusId)?.focus();
    }
    draw();
  }

  function validateDos(a) {
    if (doKept(a).length) return [];
    const id = 'do-' + a.dos[0].id + '-what';
    return [{ errorId: 'err-' + id, focusId: id, message: 'Write at least one thing people should do at work. A rough first try is fine.' }];
  }

  function renderObjectives(wrap, api) {
    const a = api.answers;
    const list = el('div', 'row-list');
    const pasteWrap = el('div', 'paste-wrap');
    wrap.append(pasteWrap, list);

    // "Paste several at once": a small link-style button that opens a box.
    const toggle = el('button', 'link-button', 'Paste several at once');
    toggle.type = 'button';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', 'paste-box');
    const box = el('div', 'paste-box');
    box.id = 'paste-box';
    box.hidden = true;
    const pLabel = el('label', null, 'Paste your objectives, one per line');
    pLabel.htmlFor = 'paste-text';
    const pArea = el('textarea');
    pArea.id = 'paste-text';
    pArea.rows = 5;
    pArea.maxLength = 2000;
    const pAdd = el('button', 'btn', 'Add these');
    pAdd.type = 'button';
    const pNote = el('p', 'small paste-note');
    pNote.setAttribute('aria-live', 'polite');
    box.append(pLabel, pArea, pAdd);
    pasteWrap.append(toggle, box, pNote);
    toggle.addEventListener('click', () => {
      box.hidden = !box.hidden;
      toggle.setAttribute('aria-expanded', String(!box.hidden));
      if (!box.hidden) pArea.focus();
    });
    pAdd.addEventListener('click', () => {
      const lines = splitPaste(pArea.value);
      if (!lines.length) { pNote.textContent = 'There’s nothing to add yet. Paste one objective per line.'; return; }
      // Fill empty boxes first, then add new ones, up to five.
      let rows = a.objectives.filter(objFilled);
      let extra = 0;
      lines.forEach(line => {
        if (rows.length < MAX_OBJ) rows.push({ ...blankObj(a.nextRow++), what: line.slice(0, 200) });
        else extra++;
      });
      a.objectives = rows.length ? rows : [blankObj(a.nextRow++)];
      api.set('objectives', a.objectives);
      pArea.value = '';
      box.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      draw();
      const added = lines.length - extra;
      const msg = (added === 1 ? 'Added 1 objective.' : 'Added ' + added + ' objectives.') +
        (extra ? ' Only five fit. Fewer objectives are easier to check.' : '') + ' Now pick how you’ll check each one.';
      pNote.textContent = msg;
      api.announce(msg);
      const first = a.objectives.find(r => !r.check);
      if (first) document.getElementById('obj-' + first.id + '-check')?.focus();
    });

    function draw(focusId) {
      list.replaceChildren();
      wrap.querySelector('.row-add')?.remove();
      a.objectives.forEach((row, index) => {
        const card = el('div', 'row-card');
        const set = el('fieldset');
        set.append(el('legend', 'row-legend', 'Objective ' + (index + 1)));

        const f1 = el('div', 'field');
        const id = 'obj-' + row.id + '-what';
        const label = el('label', null, 'What will they be able to do by the end?');
        label.htmlFor = id;
        const slot = api.errorSlot('err-' + id);
        const input = el('input');
        input.type = 'text';
        input.autocomplete = 'off';
        input.maxLength = 200;
        input.id = id;
        input.value = row.what;
        input.setAttribute('aria-describedby', slot.id);
        input.addEventListener('input', () => {
          row.what = input.value;
          if (text(input.value)) { slot.hidden = true; input.removeAttribute('aria-invalid'); }
          api.set('objectives', a.objectives);
        });
        f1.append(label, input, slot);

        const f2 = el('div', 'field');
        const cid = 'obj-' + row.id + '-check';
        const cLabel = el('label', null, 'How will you check it?');
        cLabel.htmlFor = cid;
        const cHint = el('p', 'small field-hint', 'If they’ll need to use it at work, watching them do it tells you more than a quiz.');
        cHint.id = cid + '-hint';
        const cSlot = api.errorSlot('err-' + cid);
        const select = el('select');
        select.id = cid;
        select.setAttribute('aria-describedby', cHint.id + ' ' + cSlot.id);
        const none = el('option', null, 'Pick one');
        none.value = '';
        select.append(none);
        checks.forEach(c => {
          const o = el('option', null, c.label);
          o.value = c.value;
          select.append(o);
        });
        select.value = row.check || '';
        select.addEventListener('change', () => {
          row.check = select.value;
          if (select.value) { cSlot.hidden = true; select.removeAttribute('aria-invalid'); }
          api.set('objectives', a.objectives);
        });
        f2.append(cLabel, cHint, select, cSlot);
        set.append(f1, f2);

        if (a.objectives.length > 1) {
          set.append(rowRemove(api, 'Remove objective ' + (index + 1), () => {
            a.objectives.splice(index, 1);
            api.set('objectives', a.objectives);
            draw();
            (wrap.querySelector('button.row-add') || list.querySelector('input'))?.focus();
            api.announce('Removed.');
          }));
        }
        card.append(set);
        list.append(card);
      });
      if (a.objectives.length < MAX_OBJ) {
        const add = el('button', 'btn row-add', 'Add another objective');
        add.type = 'button';
        add.addEventListener('click', () => {
          const row = blankObj(a.nextRow++);
          a.objectives.push(row);
          api.set('objectives', a.objectives);
          draw('obj-' + row.id + '-what');
        });
        list.after(add);
      } else {
        list.after(el('p', 'small row-add', 'Five is the most. Fewer objectives are easier to check.'));
      }
      if (focusId) document.getElementById(focusId)?.focus();
    }
    draw();
  }

  function validateObjectives(a) {
    const errors = [];
    if (!objKept(a).length) {
      const id = 'obj-' + a.objectives[0].id + '-what';
      errors.push({ errorId: 'err-' + id, focusId: id, message: 'Write at least one thing they’ll be able to do. You can paste it from the Learning Objective Writer.' });
      return errors;
    }
    a.objectives.forEach(r => {
      if (!objFilled(r)) return;
      if (!text(r.what)) errors.push({ errorId: 'err-obj-' + r.id + '-what', focusId: 'obj-' + r.id + '-what', message: 'Say what they’ll be able to do, or remove this objective.' });
      if (!r.check) errors.push({ errorId: 'err-obj-' + r.id + '-check', focusId: 'obj-' + r.id + '-check', message: 'Pick how you’ll check it. “Not sure yet” is fine.' });
    });
    return errors;
  }

  // The same check before the session, too (optional). One check box with its hint.
  function renderPrePost(wrap, api) {
    const a = api.answers;
    const lab = el('label', 'check-line');
    const box = el('input');
    box.type = 'checkbox';
    box.id = 'pre-post';
    box.checked = !!a.prePost;
    box.setAttribute('aria-describedby', 'pre-post-hint');
    box.addEventListener('change', () => api.set('prePost', box.checked));
    lab.append(box, el('span', null, 'Give the same check before the session, too.'));
    const hint = el('p', 'small field-hint pre-post-hint', 'Then you can see the change, not just the end. Use a real task where you can. Some people test well and still can’t do it at work. Others do it well and test poorly.');
    hint.id = 'pre-post-hint';
    wrap.append(lab, hint);
  }

  // "How did it land?": up to three questions. After three, the rest are switched off until one is unpicked.
  function renderQuestions(wrap, api) {
    const a = api.answers;
    const set = el('fieldset');
    set.append(el('legend', null, 'How did it land?'));
    const hint = el('p', 'hint', 'Pick up to three questions to ask at the end. Ask about use, not enjoyment. Whether people liked a session says little about whether they’ll use it.');
    hint.id = 'ask-hint';
    const status = el('p', 'small ask-status');
    status.id = 'ask-status';
    status.setAttribute('aria-live', 'polite');
    set.setAttribute('aria-describedby', 'ask-hint ask-status');
    const opts = el('div', 'guide-options');
    const boxes = [];
    questions.forEach((q, i) => {
      const lab = el('label');
      const box = el('input');
      box.type = 'checkbox';
      box.value = q.value;
      box.id = 'ask-' + i;
      box.checked = a.ask.includes(q.value);
      box.addEventListener('change', () => {
        a.ask = questions.filter((m, j) => boxes[j].checked).map(m => m.value);
        api.set('ask', a.ask);
        sync(true);
      });
      boxes.push(box);
      lab.append(box, el('span', null, q.label));
      opts.append(lab);
    });
    function sync(speak) {
      const full = a.ask.length >= MAX_ASK;
      boxes.forEach(b => { b.disabled = full && !b.checked; });
      status.textContent = full ? 'That’s three. To pick another, unpick one first.' : '';
      if (speak && full) api.announce(status.textContent);
    }
    set.append(hint, opts, status);
    wrap.append(set);
    sync(false);
  }

  // The result
  function section(title, step, api, label, cls) {
    const s = el('section', 'brief-section' + (cls ? ' ' + cls : ''));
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
  function list(items, tag, cls) {
    const ul = el(tag || 'ul', cls);
    items.forEach(item => {
      const li = el('li');
      if (typeof item === 'string') li.textContent = item; else li.append(...item);
      ul.append(li);
    });
    return ul;
  }
  const labelled = (label, value) => [el('strong', null, label + ' '), document.createTextNode(value)];

  const resultTitle = a => 'Training evaluation plan' + (text(a.topic) ? ' for ' + text(a.topic) : '');
  const followLine = 'Put these dates on a calendar with the Training Follow-Through Planner.';
  const selfTip = 'When people rate themselves, ask for two ratings after the training: where they are now, and where they think they were before. Before training, people often rate themselves too high, because they don’t yet know what good looks like.';
  const keepInMind = [
    'A test shows they can do it. Watching them at work shows they are doing it. Use both, because the two don’t always match.',
    'Other things change too, so it’s hard to prove the training alone made the difference. Aim for a fair picture, not proof.',
    'Find two or three people it worked well for, and one or two it didn’t. Ask what made the difference. Their stories often tell you more than a score.'
  ];

  // Plain sentences for each part of the plan. Used on screen, in print and in Copy plan.
  function plan(a) {
    const sponsor = text(a.sponsor);
    const success = text(a.success);
    const before = [];
    if (sponsor && success) before.push('Agree with ' + sponsor + ' on what success looks like: ' + stop(success));
    else if (success) before.push('Agree with whoever asked for it on what success looks like: ' + stop(success));
    else if (sponsor) before.push('Ask ' + sponsor + ' what they’d need to see to call it a success. Agree on it before you build anything.');
    else before.push('Ask whoever wants this training what they’d need to see to call it a success. Agree on it before you build anything.');
    before.push(text(a.today) ? 'Write down what it’s like today: ' + stop(a.today) : 'Write down what it’s like today, so you’ll have something to compare later.');
    if (managerLine(a)) before.push('Tell their managers what to watch for, and how they can help.');
    if (text(a.number)) before.push(text(a.numberToday) ? 'Before reading of ' + text(a.number) + ': ' + stop(a.numberToday) : 'Take a before reading of ' + text(a.number) + '.');
    if (a.prePost) before.push('Give the same checks before the session, so you can compare.');

    const objectives = objKept(a).map(r => ({ what: cap(stop(r.what)), check: checkLine(r.check) }));
    const asks = questions.filter(q => a.ask.includes(q.value)).map(q => q.label);
    const endLines = a.prePost ? ['Give the same checks again and compare them with the before.'] : [];
    const readings = text(a.number) ? 'Take readings of ' + text(a.number) + ' at about 30, 60 and 90 days.' : '';
    const dos = doKept(a).map(r => ({ what: cap(stop(r.what)), who: whoToAsk(r) }));
    const pickedSupport = supports.filter(s => (a.support || []).includes(s.value)).map(s => s.label);

    const later = [];
    later.push(text(a.today) ? 'Look again at what it was like before: ' + stop(a.today) : 'Look again at how things are going now.');
    if (success) later.push('Compare it with what success looks like: ' + stop(success));
    else if (text(a.change)) later.push('Compare it with what should be different: ' + stop(a.change));
    else later.push('Compare it with what you hoped would change.');
    if (sponsor) later.push('Share what you found with ' + sponsor + '.');

    return { before, objectives, asks, endLines, readings, dos, pickedSupport, later };
  }

  function plainText(a) {
    const p = plan(a);
    const out = [resultTitle(a)];
    if (text(a.change)) out.push('', 'What should be different at work: ' + stop(a.change));
    out.push('', 'Before the training');
    p.before.forEach(l => out.push('- ' + l));
    out.push('', 'At the end of the session');
    p.objectives.forEach((o, i) => out.push((i + 1) + '. ' + o.what, '   Check: ' + o.check));
    p.endLines.forEach(l => out.push(l));
    if (p.asks.length) { out.push('Ask:'); p.asks.forEach(q => out.push('- ' + q)); }
    else out.push('Ask one or two questions about use, like “What will you use first?”');
    out.push('', when(a).heading);
    p.dos.forEach((d, i) => out.push((i + 1) + '. ' + d.what, '   Who to ask: ' + d.who + '.'));
    if (p.readings) out.push(p.readings);
    if (anySelf(a)) out.push(selfTip);
    if (p.pickedSupport.length) { out.push('To help it stick:'); p.pickedSupport.forEach(s => out.push('- ' + s)); }
    else out.push('To help it stick: plan one thing that backs it up at work, like a check-in with their manager.');
    out.push(followLine);
    out.push('', 'Later on');
    p.later.forEach(l => out.push('- ' + l));
    out.push('', 'Keep in mind');
    keepInMind.forEach(l => out.push('- ' + l));
    return out.join('\n');
  }

  function renderResult(container, a, api) {
    const p = plan(a);
    const head = el('div', 'result-head no-print');
    head.append(el('p', 'eyebrow', 'Your plan'), el('h2', null, 'Your training evaluation plan'),
      el('p', null, 'Here’s what to check, when, and who to ask, in time order. Use Edit to change anything, then copy it or print it.'));
    container.append(head);

    const actions = el('div', 'result-actions no-print');
    const print = el('button', 'btn primary', 'Print or save as PDF');
    print.type = 'button';
    print.addEventListener('click', () => window.print());
    const copy = el('button', 'btn', 'Copy plan');
    copy.type = 'button';
    const editAll = el('button', 'btn', 'Edit my answers');
    editAll.type = 'button';
    editAll.addEventListener('click', () => api.goTo(0));
    const again = el('button', 'btn', 'Start over');
    again.type = 'button';
    again.addEventListener('click', () => api.restart());
    actions.append(print, copy, editAll, again);

    // If the browser won't copy, show the text so it can be copied by hand.
    const fallback = el('div', 'copy-fallback no-print');
    fallback.hidden = true;
    const fbLabel = el('label', null, 'Copy the text below.');
    fbLabel.htmlFor = 'copy-text';
    const fbText = el('textarea');
    fbText.id = 'copy-text';
    fbText.readOnly = true;
    fbText.rows = 8;
    fallback.append(fbLabel, fbText);
    function showFallback() {
      fbText.value = plainText(a);
      fallback.hidden = false;
      fbText.focus();
      fbText.select();
    }
    copy.addEventListener('click', () => {
      if (!navigator.clipboard) return showFallback();
      navigator.clipboard.writeText(plainText(a)).then(() => { api.copied(copy); api.announce('Plan copied.'); }, showFallback);
    });
    container.append(actions,
      el('p', 'small no-print', 'In the print window, choose “Save as PDF” to keep a digital copy, and turn off browser headers and footers for a cleaner page.'),
      fallback);

    const today = new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
    const brief = el('article', 'brief');
    brief.setAttribute('aria-label', 'My training evaluation plan');
    const brand = el('div', 'brief-brand', 'Pivot Labs');
    brand.append(el('span', null, 'Navigating Everyday Leadership'));
    const top = el('div', 'brief-top');
    const titleWrap = el('div');
    titleWrap.append(el('p', 'eyebrow', 'Training Evaluation Planner'), el('h3', 'brief-title', resultTitle(a)),
      el('p', 'brief-meta', (text(a.who) ? 'For ' + text(a.who) + '. ' : '') + 'Made ' + today + '.'));
    top.append(titleWrap);
    brief.append(brand, top);

    if (text(a.change)) {
      const s = section('What should be different at work', 0, api, 'what should be different at work');
      s.append(el('p', 'plan-change', stop(a.change)));
      brief.append(s);
    }

    const s1 = section('Before the training', 0, api, 'before the training');
    s1.append(list(p.before));
    brief.append(s1);

    const s2 = section('At the end of the session', 2, api, 'the end of the session');
    const ol = list(p.objectives.map(o => [el('p', 'plan-item', o.what), el('p', 'plan-sub', '')]), 'ol', 'plan-list');
    [...ol.children].forEach((li, i) => li.lastChild.append(...labelled('Check:', p.objectives[i].check)));
    s2.append(ol);
    p.endLines.forEach(l => s2.append(el('p', 'plan-tip plan-prepost', l)));
    if (p.asks.length) {
      s2.append(el('p', 'plan-label', 'Ask:'), list(p.asks));
    } else s2.append(el('p', 'plan-label', 'Ask one or two questions about use, like “What will you use first?”'));
    brief.append(s2);

    const s3 = section(when(a).heading, 1, api, 'what changes at work');
    const ol2 = list(p.dos.map(d => [el('p', 'plan-item', d.what), el('p', 'plan-sub', '')]), 'ol', 'plan-list');
    [...ol2.children].forEach((li, i) => li.lastChild.append(...labelled('Who to ask:', p.dos[i].who + '.')));
    s3.append(ol2);
    if (p.readings) s3.append(el('p', 'plan-readings', p.readings));
    if (anySelf(a)) s3.append(el('p', 'plan-tip', selfTip));
    if (p.pickedSupport.length) s3.append(el('p', 'plan-label', 'To help it stick:'), list(p.pickedSupport));
    else s3.append(el('p', 'plan-label', 'To help it stick, plan one thing that backs it up at work, like a check-in with their manager.'));
    // Points to the Training Follow-Through Planner, which puts these on a calendar (December 13, 2026).
    const follow = el('p', 'plan-follow');
    const fLink = el('a', null, 'Training Follow-Through Planner');
    fLink.href = '../training-follow-through-planner/index.html';
    follow.append(document.createTextNode('Put these dates on a calendar with the '), fLink, document.createTextNode('.'));
    s3.append(follow);
    brief.append(s3);

    const s4 = section('Later on', null, api, '');
    s4.append(list(p.later));
    brief.append(s4);

    const s5 = section('Keep in mind', null, api, '', 'keep-in-mind');
    s5.append(list(keepInMind));
    // Points to the next step on the training path (December 13, 2026). Screen only.
    const next = el('p', 'plan-next no-print');
    const link = el('a', null, 'Training Session Planner');
    link.href = '../training-session-planner/index.html';
    next.append(document.createTextNode('Next, plan the session with the '), link, document.createTextNode('.'));
    s5.append(next);
    brief.append(s5);

    const end = el('div', 'brief-end');
    const foot = el('footer', 'brief-foot');
    foot.append(el('p', null, 'No one way of checking training is proven best. Use this as a starting point, and adjust it as you go.'));
    foot.append(el('p', null, 'Made with the Pivot Labs Training Evaluation Planner tool · ' + today));
    end.append(foot);
    brief.append(end);
    container.append(brief);
  }

  const steps = [
    {
      id: 'result',
      title: 'The result',
      heading: 'The result you want',
      intro: 'We start with the end on purpose. It’s what everything else is checked against.',
      fields: [
        { id: 'topic', type: 'text', optional: true, maxlength: 60, label: 'What’s it about?',
          hint: 'A few words is plenty, like “giving feedback.” It shows in your heading and printout.' },
        { id: 'who', type: 'text', optional: true, maxlength: 60, label: 'Who’s it for?',
          hint: 'For example, “new team leads.” It shows in your printout.' },
        { id: 'change', type: 'textarea', optional: true, maxlength: 300, label: 'What should be different at work afterward?',
          hint: 'One or two sentences. If you wrote this in the Learning Objective Writer, paste it here.',
          placeholder: 'Problems come up early, not at the quarterly review.' },
        { id: 'sponsor', type: 'text', optional: true, maxlength: 60, label: 'Who wants to see results?',
          hint: 'The person who asked for it, or who’s paying for it. It might be you.', placeholder: 'my director' },
        { id: 'success', type: 'textarea', optional: true, maxlength: 300, label: 'What would they need to see to call it a success?',
          hint: 'Ask them, if you can. One or two things is plenty.', placeholder: 'Team leads raise problems in one-on-ones.' },
        { id: 'today', type: 'textarea', optional: true, maxlength: 300, label: 'What’s it like today?',
          hint: 'A quick before picture, so you’ll have something to compare later.',
          placeholder: 'Most problems first come up at the quarterly review.' },
        { id: 'number', type: 'text', optional: true, maxlength: 80, label: 'Is there a number you can track?',
          hint: 'A report you already pull, a count you can keep, or a rating from someone who sees them work. One is plenty.',
          placeholder: 'problems raised in one-on-ones each month' },
        { id: 'numberToday', type: 'text', optional: true, maxlength: 60, label: 'Where is it today?',
          hint: 'Your before reading. A rough number is fine.', showIf: a => !!text(a.number) }
      ]
    },
    {
      id: 'work',
      title: 'At work',
      heading: 'What changes at work',
      intro: 'Pick one to three things people should do differently. A few you can see beat a long list.',
      fields: [
        { id: 'dos', type: 'custom', render: renderDos, validate: validateDos },
        { id: 'when', type: 'choice', label: 'When will you check?',
          hint: 'Give people time to try it a few times. One to three months is common.',
          options: whens.map(w => ({ value: w.value, label: w.label })), default: () => 'one' },
        { id: 'support', type: 'multi', optional: true, label: 'What will help it stick? (pick any)',
          hint: 'People use more of what they learn when someone at work backs it up.',
          options: supports }
      ]
    },
    {
      id: 'session',
      title: 'The session',
      heading: 'By the end of the session',
      intro: 'Paste your learning objectives, one per box. Don’t have any yet? The Learning Objective Writer can help.',
      nextLabel: 'See my plan',
      fields: [
        { id: 'objectives', type: 'custom', render: renderObjectives, validate: validateObjectives },
        { id: 'prePost', type: 'custom', render: renderPrePost },
        { id: 'ask', type: 'custom', render: renderQuestions }
      ]
    }
  ];

  function initialAnswers() {
    return { topic: '', who: '', change: '', sponsor: '', success: '', today: '', number: '', numberToday: '', prePost: false,
      dos: [blankDo(1)], when: '', support: [],
      objectives: [blankObj(2)], ask: ['first', 'block'], nextRow: 3 };
  }
  function normalized(a) {
    const copy = { ...a, nextRow: 0, when: '',
      dos: doKept(a).map(r => ({ ...r, id: 0 })),
      objectives: a.objectives.filter(objFilled).map(r => ({ ...r, id: 0 })) };
    return JSON.stringify(copy);
  }
  const blank = normalized(initialAnswers());
  const isDirty = a => normalized(a) !== blank;

  return { steps, initialAnswers, isDirty, renderResult, resultTitle: 'Your plan', finishLabel: 'See my plan',
    // Exposed for testing.
    plan, plainText, splitPaste, whoToAsk, joinList, checkLine, stop };
})();
