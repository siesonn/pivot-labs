'use strict';
/*
  Training Session Planner content: a short needs check, the length, then one session in five parts,
  built around practice, ending in a one-page run sheet. The step engine is shared: assets/js/guided-planner.js.

  Plan: builds/session-planner/plan.md in the project files (owner approved December 13, 2026, nine decisions).
  Written for people with no training team behind them.
  - Five parts from M. David Merrill, First Principles of Instruction (2002), in our own plain words:
    start with a real problem, connect to what they know, show how it's done, let them try it, plan how
    they'll use it at work. Merrill's own words (activation, demonstration and so on) appear only in About.
    Show and try repeat once per objective, as rounds, so practice stays close to the showing.
  - A good example next to a poor one: behavior modeling research (Taylor, Russ-Eft and Chan 2005).
  - Practice with feedback, and support after the session: Salas, Tannenbaum, Kraiger and Smith-Jentsch (2012).
  - Answer from memory: retrieval practice (Roediger and Karpicke 2006).
  - The starting times are our own rule of thumb, never shown as percentages. Breaks about every 90 minutes,
    the needs check, teach-back and job aids are common practice, and the page says so.
  - Never used, on purpose: Gagne's nine events, learning styles, Cone of Learning percentages,
    generational claims, the "10-minute attention span" rule.

  Bias Check: nothing here rates a person. The same answers always give the same plan.
*/
const TrainingSessionPlanner = (() => {
  const el = GuidedPlanner.el;
  const text = value => (value || '').trim();
  const MAX_OBJ = 5;
  const MAX_PICKS = 2;
  const BREAK = 10;

  const stop = value => {
    const s = text(value);
    return s && !/[.!?]$/.test(s) ? s + '.' : s;
  };
  const cap = value => value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
  const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);

  // Step 1: how much they know already
  const knows = [
    { value: 'new', label: 'It’s new to most of them.' },
    { value: 'some', label: 'They know some of it.' },
    { value: 'knowdont', label: 'They know it, but they don’t do it yet.' },
    { value: 'mix', label: 'It’s a mix.' }
  ];
  const knowNotes = {
    knowdont: 'Knowing isn’t the problem, so more explaining may not fix it. Keep the showing short and give the time to practice. If practice doesn’t fix it either, something else may be in the way. The Learning Approach Picker can help you find out.',
    mix: 'Pair people who know it with people who don’t when it’s time to practice.'
  };

  // Step 2: length
  const lengths = [
    { value: '30', label: '30 minutes' },
    { value: '45', label: '45 minutes' },
    { value: '60', label: '1 hour' },
    { value: '90', label: '90 minutes' },
    { value: '120', label: '2 hours' },
    { value: '180', label: 'Half day (3 hours)' },
    { value: '360', label: 'Full day (6 hours)' },
    { value: 'other', label: 'Something else' }
  ];
  function totalMinutes(a) {
    if (a.length === 'other') {
      const n = Number(text(a.otherMinutes));
      return Number.isInteger(n) && n >= 15 && n <= 600 ? n : 0;
    }
    return Number(a.length) || 0;
  }
  // Sessions of 2 hours or more get a 10-minute break about every 90 minutes. Common practice.
  const breakCount = total => total >= 120 ? Math.ceil(total / 90) - 1 : 0;

  // The five parts. Show and try repeat once per objective, as rounds.
  const PARTS = {
    open: {
      name: 'Start with a real problem',
      hint: 'Start with the problem, not the agenda. People lean in when it’s their problem.',
      ideas: [
        { value: 'story', label: 'Tell a real story', you: 'Tell a short, real story where this went wrong. Leave out names.', they: 'Say what they’d have done.' },
        { value: 'examples', label: 'Ask for their examples', you: 'Ask, “When did this last come up for you?”', they: 'Share one example each.' },
        { value: 'headed', label: 'Show where they’re headed', you: 'Show what they’ll be able to do by the end.', they: 'Pick the part they need most.' },
        { value: 'cold', label: 'Try it cold', you: 'Hand out a short case before you teach anything. Say nobody’s expected to get it right yet.', they: 'Give it a go in pairs.', bring: 'A short case to try cold' }
      ]
    },
    connect: {
      name: 'Connect to what they know',
      ideas: [
        { value: 'today', label: 'Ask what they do today', you: 'Ask how they handle this now.', they: 'Share what works and what doesn’t.' },
        { value: 'familiar', label: 'Link it to something familiar', you: 'Compare it to something they already do well.', they: 'Spot what’s the same and what’s different.' },
        { value: 'rate', label: 'Rate yourself', you: 'Ask, “How sure are you about this, from 1 to 5?”', they: 'Rate themselves and keep the number for the end.' },
        { value: 'jot', label: 'Jot down what you know', you: 'Give them two minutes.', they: 'Write down what they already know about it, from memory.' }
      ]
    },
    show: {
      name: 'Show how it’s done',
      hint: 'Keep it short. You’re showing, not covering everything.',
      ideas: [
        { value: 'goodpoor', label: 'Show a good example and a poor one', you: 'Show both, then ask what made the difference.', they: 'Name what the good one did.', bring: 'A good example and a poor one' },
        { value: 'live', label: 'Do it live', you: 'Do it in front of them and think out loud.', they: 'Watch for the steps.' },
        { value: 'walk', label: 'Walk through it step by step', you: 'Walk through one worked example.', they: 'Follow along on a handout.', bring: 'A handout with one worked example' },
        { value: 'checklist', label: 'Hand out a checklist', you: 'Give a one-page checklist of the steps.', they: 'Use it in the next part.', bring: 'A printed checklist, one per person' }
      ]
    },
    try: {
      name: 'Let them try it',
      hint: 'Plan how they’ll get feedback. It can come from you, a partner, or a checklist.',
      ideas: [
        { value: 'realcase', label: 'Practice on a real case', you: 'Give each pair a real case, or use one of theirs.', they: 'Work through it, then compare.', bring: 'Real cases, one per pair' },
        { value: 'pairs', label: 'Practice in pairs with a checklist', you: 'Pair people up. One tries, one watches with the checklist, then they switch.', they: 'Try it twice and get feedback once.', bring: 'A printed checklist, one per person' },
        { value: 'teach', label: 'Teach it back', you: 'Ask each person to explain it to a partner in their own words.', they: 'Teach it, then swap.' },
        { value: 'sort', label: 'Sort good from poor', you: 'Hand out a few examples, some good and some not.', they: 'Sort them and say why.', bring: 'A few examples to sort, some good and some not' },
        { value: 'memory', label: 'Answer from memory', note: 'Pulling it from memory makes it stick better than reading it again.', you: 'Ask them to close their notes and write the steps from memory.', they: 'Write, then check against the checklist.', bring: 'A printed checklist, one per person' }
      ]
    },
    use: {
      name: 'Plan how they’ll use it at work',
      ideas: [
        { value: 'first', label: 'Pick a first chance', you: 'Ask each person to name one real moment in the next two weeks.', they: 'Write it down.' },
        { value: 'tell', label: 'Tell a partner', you: 'Pair people up.', they: 'Share their first chance and when it is.' },
        { value: 'block', label: 'Spot what might get in the way', you: 'Ask, “What could stop you?”', they: 'Name one thing and one way around it.' },
        { value: 'aid', label: 'Take a job aid', you: 'Hand out the checklist to keep.', they: 'Put it where they’ll see it.', bring: 'A printed checklist, one per person' }
      ]
    }
  };

  const blankObj = id => ({ id, what: '' });
  const objKept = a => a.objectives.filter(r => text(r.what));
  const rounds = a => Math.max(1, objKept(a).length);

  // The parts in order, with a key for each card. Round cards carry their objective.
  function parts(a) {
    const objs = objKept(a);
    const n = rounds(a);
    const list = [{ key: 'open', kind: 'open' }, { key: 'connect', kind: 'connect' }];
    for (let r = 1; r <= n; r++) {
      const round = n > 1 ? { round: r, objective: objs[r - 1] ? text(objs[r - 1].what) : '' } : {};
      list.push({ key: 'show' + r, kind: 'show', ...round }, { key: 'try' + r, kind: 'try', ...round });
    }
    list.push({ key: 'use', kind: 'use' });
    return list;
  }
  const roundLabel = p => p.round ? 'Round ' + p.round + (p.objective ? ': ' + p.objective : '') : '';

  // Our rule of thumb for the starting times (never shown as percentages): about 8 percent each to start and
  // connect, about 17 percent to plan the use at work, the rest to show and try, split 40 and 60 in each round.
  // Rounded to 5 minutes, or to whole minutes when a round would be under 10 minutes. Breaks come out first.
  function startingSplit(a) {
    const total = totalMinutes(a);
    const n = rounds(a);
    const avail = total - BREAK * breakCount(total);
    const round5 = avail >= 30 && (avail * 0.67) / n >= 10;
    const r = v => Math.max(round5 ? 5 : 1, round5 ? Math.round(v / 5) * 5 : Math.round(v));
    const times = { open: r(avail * 0.08), connect: r(avail * 0.08), use: r(avail * 0.17) };
    let left = avail - times.open - times.connect - times.use;
    const per = left / n;
    for (let i = 1; i <= n; i++) {
      const show = Math.max(1, r(per * 0.4));
      const tryIt = i === n ? left - show : Math.max(1, r(per) - show);
      times['show' + i] = show;
      times['try' + i] = Math.max(1, tryIt);
      left -= show + times['try' + i];
    }
    return times;
  }
  const splitKey = a => totalMinutes(a) + '/' + rounds(a);
  // Fill in the starting times the first time step 3 opens, and again if the length or the rounds change.
  function ensureTimes(a) {
    if (a.timesFor !== splitKey(a)) {
      a.times = startingSplit(a);
      a.timesFor = splitKey(a);
    }
  }
  const minutes = (a, key) => Math.max(0, Math.round(Number(a.times[key]) || 0));
  const planned = a => parts(a).reduce((sum, p) => sum + minutes(a, p.key), 0) + BREAK * breakCount(totalMinutes(a));

  // Nudges: notes under the cards, never blocking. "Our rule of thumb" because no research sets a ratio.
  function tryNote(a, p) {
    const r = p.round || 1;
    const show = minutes(a, 'show' + r), tryIt = minutes(a, 'try' + r);
    if (tryIt >= show) return '';
    const move = Math.max(5, Math.ceil((show - tryIt) / 2 / 5) * 5);
    let note = 'Your practice' + (p.round ? ' in round ' + r : '') + ' is shorter than the showing. Our rule of thumb: give practice at least as much time as showing. Could you move ' + move + ' minutes over?';
    if (a.know === 'knowdont') note += ' They already know it, so the showing is a good place to trim.';
    return note;
  }
  function totalNote(a) {
    const total = totalMinutes(a), sum = planned(a);
    if (sum > total) return 'You’ve planned ' + sum + ' minutes for a ' + total + '-minute session. Something has to give, and it shouldn’t be the practice.';
    if (sum < total) return 'You have ' + plural(total - sum, 'minute', 'minutes') + ' to spare. Practice is a good place to put ' + (total - sum === 1 ? 'it' : 'them') + '.';
    return '';
  }
  const breakLine = 'Breaks about every 90 minutes are common practice, not science. Move them to where the work has a natural pause.';

  // Pasted objectives: one per line. Drops numbers and bullets, and the "I can" lines the
  // Learning Objective Writer adds when its switch is on.
  function splitPaste(value) {
    const lines = String(value || '').split(/\r?\n/)
      .map(l => l.replace(/^\s*(\d+[.)]|[-*•])\s*/, '').trim())
      .filter(Boolean);
    const hasFull = lines.some(l => /^by the end\b/i.test(l));
    return hasFull ? lines.filter(l => !/^i can\b/i.test(l)) : lines;
  }

  function toolLink(label, href) {
    const a = el('a', null, label);
    a.href = href;
    return a;
  }

  // Step 1: objectives, one per box, with "Paste several at once".
  function renderObjectives(wrap, api) {
    const a = api.answers;
    const set = el('fieldset');
    set.append(el('legend', null, 'What should they be able to do by the end? (optional)'));
    const hint = el('p', 'hint');
    hint.id = 'obj-hint';
    hint.append('Paste your learning objectives here, one per box. Don’t have any yet? The ',
      toolLink('Learning Objective Writer', '../learning-objective-writer/index.html'), ' can help.');
    set.setAttribute('aria-describedby', 'obj-hint');
    const pasteWrap = el('div', 'paste-wrap');
    const list = el('div', 'obj-list');
    set.append(hint, pasteWrap, list);
    wrap.append(set);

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
      const rows = objKept(a);
      let extra = 0;
      lines.forEach(line => {
        if (rows.length < MAX_OBJ) rows.push({ ...blankObj(a.nextRow++), what: line.slice(0, 200) });
        else extra++;
      });
      a.objectives = rows;
      api.set('objectives', a.objectives);
      pArea.value = '';
      box.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      draw();
      const added = lines.length - extra;
      const msg = (added === 1 ? 'Added 1 objective.' : 'Added ' + added + ' objectives.') +
        (extra ? ' Only five fit. Fewer objectives leave more time for practice.' : '');
      pNote.textContent = msg;
      api.announce(msg);
      toggle.focus();
    });

    function draw(focusId) {
      list.replaceChildren();
      set.querySelector('.row-add')?.remove();
      a.objectives.forEach((row, index) => {
        const line = el('div', 'obj-row');
        const id = 'obj-' + row.id;
        const label = el('label', null, 'Objective ' + (index + 1));
        label.htmlFor = id;
        const input = el('input');
        input.type = 'text';
        input.autocomplete = 'off';
        input.maxLength = 200;
        input.id = id;
        input.value = row.what;
        input.addEventListener('input', () => { row.what = input.value; api.set('objectives', a.objectives); });
        line.append(label, input);
        if (a.objectives.length > 1) {
          const remove = el('button', 'btn row-remove', 'Remove');
          remove.type = 'button';
          remove.setAttribute('aria-label', 'Remove objective ' + (index + 1));
          remove.addEventListener('click', () => {
            a.objectives.splice(index, 1);
            api.set('objectives', a.objectives);
            draw();
            (set.querySelector('button.row-add') || list.querySelector('input'))?.focus();
            api.announce('Removed.');
          });
          line.append(remove);
        }
        list.append(line);
      });
      if (a.objectives.length < MAX_OBJ) {
        const add = el('button', 'btn row-add', 'Add another objective');
        add.type = 'button';
        add.addEventListener('click', () => {
          const row = blankObj(a.nextRow++);
          a.objectives.push(row);
          api.set('objectives', a.objectives);
          draw('obj-' + row.id);
        });
        list.after(add);
      } else {
        list.after(el('p', 'small row-add', 'Five is the most. Fewer objectives leave more time for practice.'));
      }
      if (focusId) document.getElementById(focusId)?.focus();
    }
    draw();
  }

  // A small line at the bottom of step 1, always shown. It points to the Learning Approach Picker and never blocks.
  function renderPickerLine(wrap) {
    const p = el('p', 'small picker-line');
    p.append('Not sure training is the answer? The ',
      toolLink('Learning Approach Picker', '../learning-approach-picker/index.html'), ' checks in about 5 minutes.');
    wrap.append(p);
  }

  // Step 2: "Something else" minutes box, and the rounds line.
  function renderOther(wrap, api) {
    const a = api.answers;
    const id = 'other-minutes';
    const label = el('label', null, 'How many minutes?');
    label.htmlFor = id;
    const hint = el('p', 'small field-hint', 'From 15 to 600.');
    hint.id = id + '-hint';
    const slot = api.errorSlot('err-' + id);
    const input = el('input');
    input.type = 'text';
    input.inputMode = 'numeric';
    input.autocomplete = 'off';
    input.maxLength = 3;
    input.id = id;
    input.className = 'minutes-input';
    input.value = a.otherMinutes || '';
    input.setAttribute('aria-describedby', hint.id + ' ' + slot.id);
    input.addEventListener('input', () => {
      a.otherMinutes = input.value;
      if (totalMinutes(a)) { slot.hidden = true; input.removeAttribute('aria-invalid'); }
      api.set('otherMinutes', a.otherMinutes);
    });
    wrap.append(label, hint, input, slot);
  }
  function validateOther(a) {
    if (a.length !== 'other' || totalMinutes(a)) return [];
    return [{ errorId: 'err-other-minutes', focusId: 'other-minutes', message: 'Type the number of minutes, from 15 to 600.' }];
  }
  function roundsNote(a) {
    const n = rounds(a);
    const notes = [];
    if (n > 1) notes.push('You have ' + n + ' objectives, so you’ll get ' + n + ' rounds of show, then try. One round per objective keeps practice close to the showing.');
    const total = totalMinutes(a);
    if (total && n > 1) {
      const avail = total - BREAK * breakCount(total);
      if ((avail * 0.67) / n < 10) notes.push('That’s ' + n + ' rounds in ' + total + ' minutes, so each round is short. You could start with the objectives that matter most, or plan a longer session.');
    }
    return notes.join(' ');
  }

  // Step 3: one card per part, in order. Minutes, up to two ideas, and "My own idea".
  function renderParts(wrap, api) {
    const a = api.answers;
    ensureTimes(a);
    const total = totalMinutes(a);
    const bar = el('div', 'total-bar');
    const totalLine = el('p', 'total-line');
    totalLine.id = 'total-line';
    const totalNoteP = el('p', 'small total-note');
    totalNoteP.setAttribute('aria-live', 'polite');
    bar.append(totalLine, totalNoteP);
    const breaks = breakCount(total);
    if (breaks) bar.append(el('p', 'small total-breaks', 'Includes ' + plural(breaks, 'break', 'breaks') + ' of 10 minutes. You’ll see where it goes on your plan.'));
    wrap.append(bar);
    const notes = [];
    function update() {
      totalLine.textContent = planned(a) + ' of ' + total + ' minutes planned.';
      totalNoteP.textContent = totalNote(a);
      notes.forEach(([p, node]) => { node.textContent = tryNote(a, p); });
    }

    const list = el('ol', 'part-list');
    parts(a).forEach((p, i) => {
      const def = PARTS[p.kind];
      const li = el('li', 'part-card part-' + p.kind);
      const set = el('fieldset');
      const legend = el('legend', 'part-legend');
      legend.append(el('span', 'part-num', String(['open', 'connect', 'show', 'try', 'use'].indexOf(p.kind) + 1) + '.'), ' ' + def.name);
      set.append(legend);
      if (p.round) set.append(el('p', 'part-round', roundLabel(p)));
      if (def.hint && (!p.round || p.round === 1)) set.append(el('p', 'small field-hint', def.hint));

      const mins = el('div', 'part-minutes');
      const mId = 'min-' + p.key;
      const mLabel = el('label', null, 'Minutes');
      mLabel.htmlFor = mId;
      const mInput = el('input');
      mInput.type = 'number';
      mInput.inputMode = 'numeric';
      mInput.min = '0';
      mInput.max = '600';
      mInput.step = '1';
      mInput.id = mId;
      mInput.className = 'minutes-input';
      mInput.value = minutes(a, p.key);
      mInput.addEventListener('input', () => {
        a.times[p.key] = Math.min(600, Math.max(0, Math.round(Number(mInput.value) || 0)));
        api.set('times', a.times);
        update();
      });
      mins.append(mLabel, mInput);
      set.append(mins);

      const picksSet = el('fieldset', 'idea-set');
      const statusId = 'picks-' + p.key + '-status';
      picksSet.append(el('legend', null, 'Ideas (pick up to two)'));
      const status = el('p', 'small ask-status');
      status.id = statusId;
      status.setAttribute('aria-live', 'polite');
      picksSet.setAttribute('aria-describedby', statusId);
      const opts = el('div', 'guide-options idea-options');
      const boxes = [];
      const picked = () => a.picks[p.key] || [];
      def.ideas.forEach((idea, j) => {
        const lab = el('label');
        const boxIn = el('input');
        boxIn.type = 'checkbox';
        boxIn.value = idea.value;
        boxIn.id = 'pick-' + p.key + '-' + j;
        boxIn.checked = picked().includes(idea.value);
        boxIn.addEventListener('change', () => {
          a.picks[p.key] = def.ideas.filter((m, k) => boxes[k].checked).map(m => m.value);
          api.set('picks', a.picks);
          sync(true);
        });
        boxes.push(boxIn);
        const words = el('span', 'idea-text');
        words.append(el('span', 'idea-name', idea.label));
        if (idea.note) words.append(el('span', 'idea-note', idea.note));
        lab.append(boxIn, words);
        opts.append(lab);
      });
      function sync(speak) {
        const full = picked().length >= MAX_PICKS;
        boxes.forEach(b => { b.disabled = full && !b.checked; });
        status.textContent = full ? 'That’s two. To pick another, unpick one first.' : '';
        if (speak && full) api.announce(status.textContent);
      }
      picksSet.append(opts, status);
      set.append(picksSet);
      sync(false);

      const own = el('div', 'field own-field');
      const oId = 'own-' + p.key;
      const oLabel = el('label', null, 'My own idea (optional)');
      oLabel.htmlFor = oId;
      const oInput = el('input');
      oInput.type = 'text';
      oInput.autocomplete = 'off';
      oInput.maxLength = 160;
      oInput.id = oId;
      oInput.value = a.own[p.key] || '';
      oInput.addEventListener('input', () => { a.own[p.key] = oInput.value; api.set('own', a.own); });
      own.append(oLabel, oInput);
      set.append(own);

      if (p.kind === 'try') {
        const note = el('p', 'planner-note');
        note.setAttribute('aria-live', 'polite');
        set.append(note);
        notes.push([p, note]);
      }
      li.append(set);
      list.append(li);
    });
    wrap.append(list);
    update();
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
  const clock = m => Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');

  const resultTitle = a => 'Your session plan' + (text(a.topic) ? ' for ' + text(a.topic) : '');
  const emptyPart = 'Pick something for this part, or give its time to practice.';
  const ownThey = 'Fill in what they’ll do.';
  const goOn = 'Pick up where you left off.';

  // The session, in time order. Breaks (sessions of 2 hours or more) are spread evenly through the work time,
  // about every 90 minutes. Each one goes at the part boundary nearest its spot when one is within 20 minutes;
  // otherwise the long part is split there and picks up again after the break.
  function timeline(a) {
    const want = breakCount(totalMinutes(a));
    const list = parts(a);
    const ends = [];
    let w = 0;
    list.forEach(p => { w += minutes(a, p.key); ends.push(w); });
    const inner = ends.slice(0, -1);
    const atEnd = new Set(), splits = [];
    for (let k = 1; k <= want; k++) {
      const target = k * w / (want + 1);
      const near = inner.filter(b => !atEnd.has(b)).sort((x, y) => Math.abs(x - target) - Math.abs(y - target))[0];
      if (near !== undefined && Math.abs(near - target) <= 20) atEnd.add(near);
      else splits.push(Math.max(1, Math.round(target / 5) * 5));
    }
    const rows = [];
    let clockAt = 0, workAt = 0;
    const addBreak = () => {
      rows.push({ start: clockAt, end: clockAt + BREAK, part: 'Break', kind: 'break', you: [], they: [], ideas: [] });
      clockAt += BREAK;
    };
    list.forEach(p => {
      const def = PARTS[p.kind];
      const len = minutes(a, p.key);
      const ideas = def.ideas.filter(d => (a.picks[p.key] || []).includes(d.value));
      const you = [], they = [];
      if (p.kind === 'open') you.push('Open with the problem: ' + stop(a.problem));
      ideas.forEach(d => { you.push(d.you); they.push(d.they); });
      if (text(a.own[p.key])) { you.push(cap(stop(a.own[p.key]))); if (!ideas.length) they.push(ownThey); }
      if (!ideas.length && !text(a.own[p.key])) you.push(emptyPart);
      const cuts = splits.filter(s => s > workAt && s < workAt + len).sort((x, y) => x - y);
      let from = workAt;
      [...cuts, workAt + len].forEach((to, i) => {
        const first = i === 0;
        rows.push({ start: clockAt, end: clockAt + (to - from), part: def.name, round: roundLabel(p),
          kind: p.kind, you: first ? you : [goOn], they: first ? they : [], ideas: first ? ideas : [], continued: !first });
        clockAt += to - from;
        from = to;
        if (i < cuts.length) addBreak();
      });
      workAt += len;
      if (atEnd.has(workAt)) addBreak();
    });
    // A split that fell on no part (all times at 0) still owes its break: add it before the last part.
    const owed = want - rows.filter(r => r.kind === 'break').length;
    for (let k = 0; k < owed; k++) addBreak();
    return rows;
  }
  function bringList(a) {
    const out = [];
    timeline(a).forEach(r => r.ideas.forEach(d => { if (d.bring && !out.includes(d.bring)) out.push(d.bring); }));
    return out;
  }
  const practiceMinutes = a => parts(a).filter(p => p.kind === 'try').reduce((s, p) => s + minutes(a, p.key), 0);
  const beforeLines = [
    'Plan how you’ll know it worked. The Training Evaluation Planner takes about 10 minutes.',
    'Try your practice activity once yourself. If it confuses you, it’ll confuse them.',
    // Points to the next step on the training path (Training Follow-Through Planner, December 13, 2026).
    'Plan the weeks after with the Training Follow-Through Planner. It takes about 10 minutes.'
  ];
  function keepInMind(a) {
    const out = [];
    if (knowNotes[a.know]) out.push(knowNotes[a.know]);
    if (breakCount(totalMinutes(a))) out.push(breakLine);
    return out;
  }

  function plainText(a) {
    const out = [resultTitle(a)];
    if (text(a.who)) out.push('Who’s coming: ' + stop(a.who));
    out.push('', 'The problem it solves: ' + stop(a.problem));
    if (text(a.tried)) out.push('What’s been tried: ' + stop(a.tried));
    const objs = objKept(a);
    if (objs.length) {
      out.push('', 'By the end, they’ll be able to:');
      objs.forEach((o, i) => out.push((i + 1) + '. ' + cap(stop(o.what))));
    }
    out.push('', 'The session');
    timeline(a).forEach(r => {
      out.push(clock(r.start) + ' to ' + clock(r.end) + '  ' + r.part + (r.round ? ' (' + r.round + ')' : '') + (r.continued ? ' (continued)' : ''));
      r.you.forEach(l => out.push('   You: ' + l));
      r.they.forEach(l => out.push('   They: ' + l));
    });
    out.push('Practice time: ' + practiceMinutes(a) + ' of ' + totalMinutes(a) + ' minutes.');
    const bring = bringList(a);
    if (bring.length) { out.push('', 'Bring with you'); bring.forEach(b => out.push('- ' + b)); }
    out.push('', 'Before the session');
    beforeLines.forEach(l => out.push('- ' + l));
    const keep = keepInMind(a);
    if (keep.length) { out.push('', 'Keep in mind'); keep.forEach(l => out.push('- ' + l)); }
    return out.join('\n');
  }

  function renderResult(container, a, api) {
    ensureTimes(a);
    const head = el('div', 'result-head no-print');
    head.append(el('p', 'eyebrow', 'Your plan'), el('h2', null, 'Your session plan'),
      el('p', null, 'Here’s your run sheet, minute by minute. Use Edit to change anything, then copy it or print it.'));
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
    brief.setAttribute('aria-label', 'My session plan');
    const brand = el('div', 'brief-brand', 'Pivot Labs');
    brand.append(el('span', null, 'Navigating Everyday Leadership'));
    const top = el('div', 'brief-top');
    const titleWrap = el('div');
    titleWrap.append(el('p', 'eyebrow', 'Training Session Planner'), el('h3', 'brief-title', resultTitle(a)),
      el('p', 'brief-meta', (text(a.who) ? 'For ' + text(a.who) + '. ' : '') + 'A ' + totalMinutes(a) + '-minute session. Made ' + today + '.'));
    top.append(titleWrap);
    brief.append(brand, top);

    const s1 = section('The problem it solves', 0, api, 'the problem it solves');
    s1.append(el('p', 'plan-problem', stop(a.problem)));
    if (text(a.tried)) {
      const tried = el('p', 'plan-tried');
      tried.append(...labelled('What’s been tried:', stop(a.tried)));
      s1.append(tried);
    }
    const objs = objKept(a);
    if (objs.length) {
      s1.append(el('p', 'plan-label', 'By the end, they’ll be able to:'), list(objs.map(o => cap(stop(o.what))), 'ol', 'plan-objectives'));
    }
    brief.append(s1);

    const s2 = section('The session', 2, api, 'the session', 'session-section');
    const table = el('table', 'run-sheet');
    const thead = el('thead');
    const hr = el('tr');
    ['Time', 'Part', 'What you’ll do', 'What they’ll do'].forEach(h => { const th = el('th', null, h); th.scope = 'col'; hr.append(th); });
    thead.append(hr);
    const tbody = el('tbody');
    timeline(a).forEach(r => {
      const tr = el('tr', 'row-' + r.kind);
      const time = el('td', 'cell-time', clock(r.start) + ' to ' + clock(r.end));
      const part = el('th', 'cell-part');
      part.scope = 'row';
      part.append(el('span', 'part-title', r.part));
      // On paper only "Round 2" shows; the objectives are numbered above the table.
      if (r.round) {
        const sub = el('span', 'part-sub', r.round.replace(/:.*$/, ''));
        const obj = r.round.match(/: (.*)$/);
        if (obj) sub.append(el('span', 'round-obj', ': ' + obj[1]));
        part.append(sub);
      }
      if (r.continued) part.append(el('span', 'part-sub', 'Continued'));
      const you = el('td', 'cell-you');
      you.dataset.label = 'You';
      const they = el('td', 'cell-they');
      they.dataset.label = 'They';
      if (r.kind === 'break') { you.textContent = 'Take a break.'; they.textContent = ''; }
      else {
        if (r.you.length) you.append(list(r.you, 'ul', 'cell-list'));
        if (r.they.length) they.append(list(r.they, 'ul', 'cell-list'));
      }
      tr.append(time, part, you, they);
      tbody.append(tr);
    });
    table.append(thead, tbody);
    s2.append(table, el('p', 'practice-line', 'Practice time: ' + practiceMinutes(a) + ' of ' + totalMinutes(a) + ' minutes.'));
    brief.append(s2);

    // Bring with you and Before the session sit side by side on paper, to keep the run sheet to one page.
    const pair = el('div', 'brief-pair');
    const bring = bringList(a);
    if (bring.length) {
      const s3 = section('Bring with you', 2, api, 'what to bring');
      s3.append(list(bring));
      pair.append(s3);
    }

    const s4 = section('Before the session', null, api, '');
    const evalLink = el('a', null, 'Training Evaluation Planner');
    evalLink.href = '../training-evaluation-planner/index.html';
    const followLink = el('a', null, 'Training Follow-Through Planner');
    followLink.href = '../training-follow-through-planner/index.html';
    s4.append(list([
      ['Plan how you’ll know it worked. The ', evalLink, ' takes about 10 minutes.'].map(x => typeof x === 'string' ? document.createTextNode(x) : x),
      beforeLines[1],
      ['Plan the weeks after with the ', followLink, '. It takes about 10 minutes.'].map(x => typeof x === 'string' ? document.createTextNode(x) : x)
    ]));
    pair.append(s4);
    brief.append(pair);

    const keep = keepInMind(a);
    if (keep.length) {
      const s5 = section('Keep in mind', null, api, '', 'keep-in-mind');
      s5.append(list(keep));
      brief.append(s5);
    }

    const end = el('div', 'brief-end');
    const foot = el('footer', 'brief-foot');
    foot.append(el('p', null, 'No one way of planning a session is proven best. Use this as a starting point, and adjust it as you go.'));
    foot.append(el('p', null, 'Made with the Pivot Labs Training Session Planner tool · ' + today));
    end.append(foot);
    brief.append(end);
    container.append(brief);
  }

  const steps = [
    {
      id: 'before',
      title: 'Before you plan',
      intro: 'Good training starts with why. A couple of minutes here saves you from a beautifully planned session that solves the wrong problem.',
      fields: [
        { id: 'topic', type: 'text', optional: true, maxlength: 60, label: 'What’s it about?',
          hint: 'A few words is plenty, like “giving feedback.” It shows in your heading and printout.' },
        { id: 'problem', type: 'textarea', maxlength: 300, label: 'What problem is this session solving?',
          hint: 'One sentence about what’s going wrong, or what people can’t do yet. Your session will open with it.',
          placeholder: 'New team leads wait too long to raise problems.',
          error: 'Say what problem the session solves. One rough sentence is fine.' },
        { id: 'tried', type: 'textarea', optional: true, maxlength: 300, label: 'What’s been tried so far?',
          hint: 'An earlier training, an email, a checklist, nothing yet? Knowing what didn’t work keeps you from running the same thing twice.',
          placeholder: 'A slide deck at onboarding' },
        { id: 'who', type: 'text', optional: true, maxlength: 60, label: 'Who’s coming?',
          hint: 'For example, “new team leads.” It shows in your printout.' },
        { id: 'know', type: 'choice', label: 'How much do they know already?', options: knows,
          note: a => knowNotes[a.know] || '' },
        { id: 'objectives', type: 'custom', render: renderObjectives },
        { id: 'pickerLine', type: 'custom', render: renderPickerLine }
      ]
    },
    {
      id: 'length',
      title: 'How long',
      heading: 'How long is it?',
      fields: [
        { id: 'length', type: 'choice', label: 'How long is the session?',
          hint: 'Count only the time you’ll have with them. Leave out lunch.', options: lengths,
          note: roundsNote,
          after: 'We’ll fill in a starting time for each part. You can change any of them on the next step.' },
        { id: 'otherMinutes', type: 'custom', showIf: a => a.length === 'other', render: renderOther, validate: validateOther }
      ]
    },
    {
      id: 'parts',
      title: 'Plan each part',
      intro: 'Pick up to two ideas for each part, or add your own. You can change any of the times.',
      nextLabel: 'See my plan',
      fields: [
        { id: 'parts', type: 'custom', render: renderParts }
      ]
    }
  ];

  function initialAnswers() {
    return { topic: '', problem: '', tried: '', who: '', know: '', objectives: [blankObj(1)], nextRow: 2,
      length: '', otherMinutes: '', times: {}, timesFor: '', picks: {}, own: {} };
  }
  function normalized(a) {
    const picks = Object.fromEntries(Object.entries(a.picks).filter(([, v]) => v.length));
    const own = Object.fromEntries(Object.entries(a.own).filter(([, v]) => text(v)));
    return JSON.stringify({ topic: a.topic, problem: a.problem, tried: a.tried, who: a.who, know: a.know,
      objectives: objKept(a).map(r => r.what), length: a.length, otherMinutes: a.otherMinutes, picks, own });
  }
  const blank = normalized(initialAnswers());
  const isDirty = a => normalized(a) !== blank || !!a.timesFor;

  return { steps, initialAnswers, isDirty, renderResult, resultTitle: 'Your plan', finishLabel: 'See my plan',
    // Exposed for testing.
    startingSplit, totalMinutes, breakCount, rounds, parts, timeline, plainText, splitPaste, tryNote, totalNote, roundsNote, bringList, ensureTimes, planned };
})();
