'use strict';
/*
  Training Follow-Through Planner content: a short check, the session date and how long to follow through,
  then four dated stops, ending in a one-page plan and a calendar file. The step engine is shared:
  assets/js/guided-planner.js.

  Plan: builds/follow-through-planner/plan.md in the project files (owner approved December 13, 2026, nine decisions).
  Written for the person who ran (or will run) the training, with no training team behind them.
  - Support before and after the session, with the manager, the trainer and the learner each playing a part:
    Mary L. Broad and John W. Newstrom, Transfer of Training (1992).
  - The work setting matters as much as the session: Baldwin and Ford (1988). What helps most at work
    (support from managers and peers, a chance to use it, follow-up): Grossman and Salas (2011).
  - Check-ins spaced further apart: spaced practice research (Cepeda and colleagues 2006). The exact days
    are our own rule of thumb, and the page says so.
  - Answer from memory: retrieval practice (Roediger and Karpicke 2006).
  - If-then lines: Peter Gollwitzer's implementation intentions (1999).
  - Planning for slip-ups: Robert Marx's relapse prevention model for training (1982).
  - Check-backs, sharing a win, job aids, practice partners and saying it out loud are common practice.
  - Never used, on purpose: forgetting-curve percentages, "only 10 percent transfers," learning styles,
    Cone of Learning, generational claims. Holton's Learning Transfer System Inventory is a licensed survey.

  Nothing is stored. The calendar file is plain text, made in the browser.
  Bias Check: nothing here rates a person. The same answers always give the same plan.
*/
const TrainingFollowThroughPlanner = (() => {
  const el = GuidedPlanner.el;
  const text = value => (value || '').trim();
  const MAX_DO = 3;

  const stop = value => {
    const s = text(value);
    return s && !/[.!?]$/.test(s) ? s + '.' : s;
  };
  const cap = value => value ? value.charAt(0).toUpperCase() + value.slice(1) : value;

  // Step 1: who you are to them, and what might get in the way
  const roles = [
    { value: 'manager', label: 'I’m their manager.', meta: 'You’re their manager.' },
    { value: 'peer', label: 'I work with them, like a peer or the person who knows this best.', meta: 'You work with them.' },
    { value: 'outside', label: 'I’m outside their team.', meta: 'You’re outside their team.' }
  ];
  const isManager = a => a.role === 'manager';
  const blocks = [
    { value: 'nochance', label: 'They won’t get a chance to use it soon.',
      line: 'If no real chance comes up in the first two weeks, set one up. A practice case at a team meeting counts.' },
    { value: 'busy', label: 'They’re too busy to try something new.',
      line: 'If they’re too busy to try it, ask them to pick one small moment this week, not a whole project.' },
    { value: 'manager', label: 'Their manager isn’t on board yet.',
      line: 'If their manager isn’t on board, send a two-line note on what to watch for, and ask for one check-in.' },
    { value: 'habits', label: 'Old habits are hard to break.',
      line: 'If they slip back to the old way, treat it as normal. Ask what got in the way, and pick the next chance together.' },
    { value: 'unsure', label: 'Not sure yet.',
      line: 'If something gets in the way you didn’t expect, bring it up at the next check-back. Don’t wait for the end.' }
  ];
  // The manager roadblock doesn't apply when you're their manager, so it's hidden and left out.
  const blocksKept = a => blocks.filter(b => (a.blocks || []).includes(b.value) && !(b.value === 'manager' && isManager(a)));

  // Step 2: how long to follow through
  const lengths = [
    { value: '30', label: '30 days' },
    { value: '60', label: '60 days' },
    { value: '90', label: '90 days' }
  ];
  const lengthOf = a => Number(a.length) || 90;
  const hasNumber = a => !!text(a.number);

  /*
    The four stops and their days, counted from the session date. Our rule of thumb, with gaps that grow:
    a week before, then day 2, 7, 14, 30, 60 and 90. A shorter follow-through drops the late days.
    Spaced practice research supports spreading things out; it doesn't set these exact days.
  */
  function schedule(length) {
    const len = Number(length) || 90;
    return [
      { key: 'before', name: 'Before the session', days: [-7] },
      { key: 'first', name: 'The first week', days: [2, 7] },
      { key: 'mid', name: len === 30 ? 'Weeks 2 and 3' : 'Weeks 2 to 6', days: len === 30 ? [14] : [14, 30] },
      { key: 'late', name: len === 30 ? 'At 1 month' : len === 60 ? 'At 2 months' : 'About 2 to 3 months', days: len === 30 ? [30] : len === 60 ? [60] : [60, 90] }
    ];
  }
  // The reading days for a number: before, then 30, 60 and 90 as far as the plan runs.
  const readingDays = length => [30, 60, 90].filter(d => d <= (Number(length) || 90));

  const WHO = {
    you: 'You',
    them: 'Them',
    manager: 'Their manager',
    partner: 'Them, with a partner',
    youOrManager: 'You or their manager'
  };
  const readingLine = a => 'Take a reading of ' + text(a.number) + ', and compare it with your before reading.';

  // The ideas at each stop. who and label can depend on the answers. suggest marks a pre-pick ("Suggested for you").
  const STOPS = {
    before: {
      purpose: 'Line up support',
      hint: 'Most follow-through is set up before anyone walks in the room.',
      ideas: [
        { value: 'brief', label: 'Brief their manager', who: 'you', day: -7, show: a => !isManager(a), suggest: a => !!a.role && !isManager(a),
          line: 'Tell their manager what the session covers, what to watch for afterward, and one way to help: ask about it in their next one-on-one.' },
        { value: 'block', label: 'Block time to back it up', who: 'you', day: -7, show: isManager, suggest: () => true,
          line: 'Put 15 minutes on your calendar in the first week to ask how it’s going.' },
        { value: 'chance', label: 'Line up a first real chance', who: a => isManager(a) ? 'you' : 'youOrManager', day: -7,
          suggest: a => (a.blocks || []).includes('nochance'),
          line: 'Find one real task in the first two weeks where they can use it.' },
        { value: 'partners', label: 'Pair up practice partners', who: 'you', day: -7,
          line: 'Pair people now, so they leave the session with someone to check in with.' },
        { value: 'reading', label: 'Take a before reading', who: 'you', day: -7, show: hasNumber, suggest: () => true,
          line: a => 'Take a before reading of ' + text(a.number) + '.' }
      ]
    },
    first: {
      purpose: 'Use it once',
      hint: 'The first try is the hardest one. Make it easy to start.',
      ideas: [
        { value: 'askfirst', label: 'Ask about their first try', who: 'you', day: 2, suggest: () => true,
          line: 'Send a short note: “Have you had a chance to try it yet? How did it go?”' },
        { value: 'ifthen', label: 'Write an if-then line', who: 'them', day: 2, note: 'Plans like this help people follow through.',
          line: 'Each person finishes this sentence: “When [moment] happens, I’ll [do the new thing].”' },
        { value: 'memory', label: 'One question from memory', who: 'you', day: 7, note: 'Pulling it from memory makes it stick better than reading it again.',
          line: 'Send one question they answer without their notes.' },
        { value: 'mgrasks', label: a => isManager(a) ? 'Ask where they’ve used it' : 'Their manager asks about it',
          who: a => isManager(a) ? 'you' : 'manager', day: 7,
          line: 'Ask, “Where have you used it so far? What got in the way?”' },
        { value: 'jobaid', label: 'Keep the job aid handy', who: 'them', day: 2,
          line: 'Put the checklist where they’ll see it when the moment comes.' }
      ]
    },
    mid: {
      purpose: 'Practice again',
      hint: 'Spread it out. A few short check-ins beat one long refresher.',
      ideas: [
        { value: 'checkback', label: 'A 15-minute check-back', who: 'you', day: 14, suggest: () => true,
          line: 'Get the group together, or call people one at a time. Ask what worked, what didn’t, and what got in the way.' },
        { value: 'harder', label: 'Practice again, a bit harder', who: 'partner', day: 14,
          line: 'Try it on a messier case than the session had.' },
        { value: 'win', label: 'Share a win', who: 'them', day: 30,
          line: 'At a team meeting, one person shares where it worked. Short and real beats polished.' },
        { value: 'noticed', label: 'Ask whoever could notice', who: 'you', day: 30,
          line: a => isManager(a) ? 'Ask their peers, “Have you seen them do it?”' : 'Ask their manager or peers, “Have you seen them do it?”' },
        { value: 'reading30', label: 'Take your 30-day reading', who: 'you', day: 30, show: a => hasNumber(a) && lengthOf(a) >= 60, suggest: () => true,
          line: readingLine }
      ]
    },
    late: {
      purpose: 'Look back and keep it going',
      ideas: [
        { value: 'readings', who: 'you', days: a => schedule(a.length)[3].days, show: hasNumber, suggest: () => true,
          dayTitle: day => 'Take your ' + day + '-day reading',
          label: a => ({ 30: 'Take your 30-day reading', 60: 'Take your 60-day reading' })[lengthOf(a)] || 'Take your 60 and 90-day readings',
          line: readingLine },
        { value: 'stories', label: 'Collect a story or two', who: 'you', day: 60,
          line: 'Ask two people it worked for, and one it didn’t, what made the difference.' },
        { value: 'say', label: 'Say it out loud', who: a => isManager(a) ? 'you' : 'youOrManager', day: 60,
          line: 'When you see it working, say so. People keep doing what gets noticed.' },
        { value: 'decide', label: 'Decide what’s next', who: 'you', day: 90, suggest: () => true,
          line: 'Keep going, run a short refresher, or call it done. All three are fine answers.' }
      ]
    }
  };
  const STOP_ORDER = ['before', 'first', 'mid', 'late'];
  const val = (v, a) => typeof v === 'function' ? v(a) : v;
  const shownIdeas = (a, key) => STOPS[key].ideas.filter(i => !i.show || i.show(a));
  const stopOf = (a, key) => schedule(a.length).find(s => s.key === key);
  // An idea's day, moved to the nearest day this stop has (a shorter plan drops the late days).
  function ideaDays(a, key, idea) {
    const days = stopOf(a, key).days;
    const want = idea.days ? val(idea.days, a) : [idea.day];
    const out = [];
    want.forEach(d => {
      const near = days.reduce((best, x) => Math.abs(x - d) < Math.abs(best - d) ? x : best, days[0]);
      if (!out.includes(near)) out.push(near);
    });
    return out;
  }

  // Picks: the suggestions, plus what's been picked, minus what's been unpicked. So a suggestion that comes
  // from a later answer (a number typed on step 2) still shows up, and an unpick sticks.
  const suggested = (a, idea) => !!(idea.suggest && idea.suggest(a));
  function isPicked(a, key, idea) {
    const id = key + ':' + idea.value;
    if ((a.off || []).includes(id)) return false;
    return (a.on || []).includes(id) || suggested(a, idea);
  }
  const pickedIdeas = (a, key) => shownIdeas(a, key).filter(i => isPicked(a, key, i));

  // Dates. Typed as yyyy-mm-dd, read as a local date so no time zone shifts the day.
  function parseDate(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!m) return null;
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return d.getMonth() === Number(m[2]) - 1 ? d : null;
  }
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  // A weekend date moves to the Monday after.
  const weekday = d => d.getDay() === 6 ? addDays(d, 2) : d.getDay() === 0 ? addDays(d, 1) : d;
  const short = d => d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const long = d => d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  const sessionDate = a => a.noDate ? null : parseDate(a.date);
  const dayLabel = day => day < 0 ? (day === -7 ? '1 week before' : Math.abs(day) + ' days before') : 'Day ' + day;

  // Starting dates come from the session date. Edited dates are kept until the session date or the length changes.
  const datesKey = a => (sessionDate(a) ? a.date : '') + '/' + lengthOf(a);
  function ensureDates(a) {
    if (a.datesFor !== datesKey(a)) {
      a.dates = {};
      a.datesFor = datesKey(a);
    }
  }
  const startDate = (a, day) => weekday(addDays(sessionDate(a), day));
  function dateFor(a, day) {
    if (!sessionDate(a)) return null;
    return parseDate((a.dates || {})[day]) || startDate(a, day);
  }
  const whenText = (a, day) => sessionDate(a) ? short(dateFor(a, day)) : dayLabel(day);

  // Every line of the plan, by stop, in date order. Used on screen, in print, in Copy plan and in the calendar file.
  function planLines(a) {
    return schedule(a.length).map(s => {
      const lines = [];
      pickedIdeas(a, s.key).forEach((idea, order) => {
        ideaDays(a, s.key, idea).forEach(day => {
          // A line that repeats on more than one day (the 60 and 90-day readings) gets a title for its own day.
          const title = idea.dayTitle ? idea.dayTitle(day) : val(idea.label, a);
          lines.push({ day, order, who: val(idea.who, a), title, line: val(idea.line, a) });
        });
      });
      const own = (a.own || {})[s.key];
      if (own && text(own.what)) {
        const who = own.who === 'manager' && isManager(a) ? 'you' : (own.who || 'you');
        lines.push({ day: s.days[0], order: 99, who, title: cap(text(own.what)), line: cap(stop(own.what)), own: true });
      }
      const time = l => sessionDate(a) ? dateFor(a, l.day).getTime() : l.day;
      lines.sort((x, y) => time(x) - time(y) || x.order - y.order);
      return { ...s, title: s.name, lines };
    });
  }
  const allLines = a => planLines(a).flatMap(s => s.lines);
  const onlyYou = a => !isManager(a) && !!a.role && allLines(a).length > 0 && allLines(a).every(l => l.who === 'you');
  const onlyYouNote = 'Right now it all rests on you. Could their manager take one piece?';
  const emptyStopNote = 'Nothing planned here yet. Even one small thing keeps it going.';

  const readingsLine = a => {
    const days = readingDays(a.length);
    const words = days.length === 1 ? days[0] : days.slice(0, -1).join(', ') + ' and ' + days.at(-1);
    return 'Readings of ' + text(a.number) + ': before, ' + words + ' days.';
  };
  const sticking = a => ['They bring it up without being asked.', 'You see it in real work, not just practice.', 'They ask harder questions.']
    .concat(hasNumber(a) ? ['Your number moves, even a little.'] : []);
  const slipping = ['Nobody’s mentioned it since the session.', 'You keep hearing “I haven’t had a chance.”', 'They do it, but only when you’re watching.'];

  const doKept = a => a.dos.filter(r => text(r.what));
  const blankDo = id => ({ id, what: '' });
  const resultTitle = a => 'Your follow-through plan' + (text(a.topic) ? ' for ' + text(a.topic) : '');
  const role = a => roles.find(r => r.value === a.role);
  function metaLine(a, today) {
    const parts = [];
    if (sessionDate(a)) parts.push('Session on ' + short(sessionDate(a)) + '.');
    parts.push('Follow-through for ' + lengthOf(a) + ' days.');
    if (role(a)) parts.push(role(a).meta);
    parts.push('Made ' + today + '.');
    return parts.join(' ');
  }

  // The calendar file: one all-day event per dated line. Plain text (iCalendar), made on the device.
  function icsEscape(s) {
    return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  }
  // Lines longer than 75 bytes fold onto the next line, starting with a space. Never split a character.
  function fold(line) {
    const enc = new TextEncoder();
    const out = [];
    let cur = '', bytes = 0;
    for (const ch of line) {
      const n = enc.encode(ch).length;
      if (bytes + n > (out.length ? 74 : 75)) { out.push(cur); cur = ''; bytes = 0; }
      cur += ch;
      bytes += n;
    }
    out.push(cur);
    return out.join('\r\n ');
  }
  const icsDate = d => iso(d).replace(/-/g, '');
  function icsFile(a, now) {
    if (!sessionDate(a)) return '';
    const stamp = (now || new Date()).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const topic = text(a.topic);
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Pivot Labs//Training Follow-Through Planner//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    allLines(a).forEach((l, i) => {
      const d = dateFor(a, l.day);
      lines.push('BEGIN:VEVENT',
        'UID:' + stamp + '-' + i + '@pivotlabsleadership.com',
        'DTSTAMP:' + stamp,
        'DTSTART;VALUE=DATE:' + icsDate(d),
        'DTEND;VALUE=DATE:' + icsDate(addDays(d, 1)),
        'SUMMARY:' + icsEscape('Follow-through: ' + l.title + (topic ? ' (' + topic + ')' : '')),
        'DESCRIPTION:' + icsEscape(l.line + '\nWho: ' + WHO[l.who] + '.'),
        'TRANSP:TRANSPARENT',
        'END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    return lines.map(fold).join('\r\n') + '\r\n';
  }

  // Pasted rows: one per line. Drops numbers and bullets.
  function splitPaste(value) {
    return String(value || '').split(/\r?\n/)
      .map(l => l.replace(/^\s*(\d+[.)]|[-*•])\s*/, '').trim())
      .filter(Boolean);
  }
  function toolLink(label, href) {
    const link = el('a', null, label);
    link.href = href;
    return link;
  }

  // Step 1: what people should do differently, one to three rows, with "Paste several at once".
  function renderDos(wrap, api) {
    const a = api.answers;
    const set = el('fieldset');
    set.append(el('legend', null, 'What should people do differently at work?'));
    const hint = el('p', 'hint', 'Something someone could see or hear. If you used the Training Evaluation Planner, paste these from there.');
    hint.id = 'do-hint';
    set.setAttribute('aria-describedby', 'do-hint');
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
    const pLabel = el('label', null, 'Paste them, one per line');
    pLabel.htmlFor = 'paste-text';
    const pArea = el('textarea');
    pArea.id = 'paste-text';
    pArea.rows = 4;
    pArea.maxLength = 1000;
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
      if (!lines.length) { pNote.textContent = 'There’s nothing to add yet. Paste one per line.'; return; }
      const rows = doKept(a);
      let extra = 0;
      lines.forEach(line => {
        if (rows.length < MAX_DO) rows.push({ ...blankDo(a.nextRow++), what: line.slice(0, 160) });
        else extra++;
      });
      a.dos = rows;
      api.set('dos', a.dos);
      pArea.value = '';
      box.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      draw();
      const added = lines.length - extra;
      const msg = 'Added ' + added + '.' + (extra ? ' Only three fit. A few you can see beat a long list.' : '');
      pNote.textContent = msg;
      api.announce(msg);
      toggle.focus();
    });

    function draw(focusId) {
      list.replaceChildren();
      set.querySelector('.row-add')?.remove();
      a.dos.forEach((row, index) => {
        const line = el('div', 'obj-row');
        const id = 'do-' + row.id;
        const label = el('label', null, 'At work, ' + (index + 1));
        label.htmlFor = id;
        const slot = api.errorSlot('err-' + id);
        const input = el('input');
        input.type = 'text';
        input.autocomplete = 'off';
        input.maxLength = 160;
        input.id = id;
        input.value = row.what;
        if (index === 0) input.placeholder = 'Raise problems in one-on-ones.';
        input.setAttribute('aria-describedby', slot.id);
        input.addEventListener('input', () => {
          row.what = input.value;
          if (text(input.value)) { slot.hidden = true; input.removeAttribute('aria-invalid'); }
          api.set('dos', a.dos);
        });
        line.append(label, input);
        if (a.dos.length > 1) {
          const remove = el('button', 'btn row-remove', 'Remove');
          remove.type = 'button';
          remove.setAttribute('aria-label', 'Remove item ' + (index + 1));
          remove.addEventListener('click', () => {
            a.dos.splice(index, 1);
            api.set('dos', a.dos);
            draw();
            (set.querySelector('button.row-add') || list.querySelector('input'))?.focus();
            api.announce('Removed.');
          });
          line.append(remove);
        }
        line.append(slot);
        list.append(line);
      });
      if (a.dos.length < MAX_DO) {
        const add = el('button', 'btn row-add', 'Add another');
        add.type = 'button';
        add.addEventListener('click', () => {
          const row = blankDo(a.nextRow++);
          a.dos.push(row);
          api.set('dos', a.dos);
          draw('do-' + row.id);
        });
        list.after(add);
      } else {
        list.after(el('p', 'small row-add', 'Three is the most. A few you can see beat a long list.'));
      }
      if (focusId) document.getElementById(focusId)?.focus();
    }
    draw();
  }
  function validateDos(a) {
    if (doKept(a).length) return [];
    const id = 'do-' + a.dos[0].id;
    return [{ errorId: 'err-' + id, focusId: id, message: 'Write at least one thing people should do differently. A rough first try is fine.' }];
  }

  // Step 1: what might get in the way. A custom field so the manager answer can hide when you're their manager.
  function renderBlocks(wrap, api) {
    const a = api.answers;
    const set = el('fieldset');
    set.append(el('legend', null, 'What might get in the way at work? (pick any, optional)'));
    const hint = el('p', 'hint', 'Naming it now is half the battle. Each one gets an if-then line in your plan.');
    hint.id = 'block-hint';
    set.setAttribute('aria-describedby', 'block-hint');
    const opts = el('div', 'guide-options');
    const labels = [];
    blocks.forEach((b, i) => {
      const lab = el('label');
      const box = el('input');
      box.type = 'checkbox';
      box.value = b.value;
      box.id = 'block-' + i;
      box.checked = (a.blocks || []).includes(b.value);
      box.addEventListener('change', () => {
        a.blocks = blocks.filter((m, j) => opts.querySelectorAll('input')[j].checked).map(m => m.value);
        api.set('blocks', a.blocks);
      });
      lab.append(box, el('span', null, b.label));
      labels.push([b, lab]);
      opts.append(lab);
    });
    set.append(hint, opts);
    wrap.append(set);
    const sync = () => labels.forEach(([b, lab]) => { lab.hidden = b.value === 'manager' && isManager(api.answers); });
    sync();
    wrap.closest('form')?.addEventListener('change', e => { if (e.target.name === 'role') sync(); });
  }

  // A small line at the bottom of step 1. It points to the Learning Approach Picker and never blocks.
  function renderPickerLine(wrap) {
    const p = el('p', 'small picker-line');
    p.append('Not sure training is the answer? The ',
      toolLink('Learning Approach Picker', '../learning-approach-picker/index.html'), ' checks in about 5 minutes.');
    wrap.append(p);
  }

  // Step 2: the session date, or "I'm not sure of the date yet."
  function renderDate(wrap, api) {
    const a = api.answers;
    const label = el('label', null, 'When is the session?');
    label.htmlFor = 'session-date';
    const hint = el('p', 'small field-hint', 'If it already happened, that’s fine. Use the day it ran.');
    hint.id = 'session-date-hint';
    const slot = api.errorSlot('err-session-date');
    const input = el('input');
    input.type = 'date';
    input.id = 'session-date';
    input.className = 'date-input';
    input.value = a.date || '';
    input.disabled = !!a.noDate;
    input.setAttribute('aria-describedby', hint.id + ' ' + slot.id);
    const unsure = el('label', 'check-line');
    const box = el('input');
    box.type = 'checkbox';
    box.id = 'no-date';
    box.checked = !!a.noDate;
    unsure.append(box, el('span', null, 'I’m not sure of the date yet.'));
    const note = el('p', 'planner-note');
    note.setAttribute('aria-live', 'polite');
    const sync = () => {
      note.textContent = a.noDate ? 'No problem. Your plan will use labels like “Day 2” instead of dates, and you can add the date later for a calendar file.' : '';
    };
    input.addEventListener('input', () => {
      a.date = input.value;
      if (parseDate(a.date)) { slot.hidden = true; input.removeAttribute('aria-invalid'); }
      api.set('date', a.date);
    });
    box.addEventListener('change', () => {
      a.noDate = box.checked;
      input.disabled = box.checked;
      if (box.checked) { slot.hidden = true; input.removeAttribute('aria-invalid'); }
      api.set('noDate', a.noDate);
      sync();
    });
    wrap.append(label, hint, input, slot, unsure, note);
    sync();
  }
  function validateDate(a) {
    if (a.noDate || parseDate(a.date)) return [];
    return [{ errorId: 'err-session-date', focusId: 'session-date', message: 'Pick the session date, or check “I’m not sure of the date yet.”' }];
  }

  // Step 3: one card per stop, in order. Dates (editable), ideas to pick, and "My own idea" with who does it.
  function renderStops(wrap, api) {
    const a = api.answers;
    ensureDates(a);
    const list = el('ol', 'stop-list');
    const notes = [];
    const youNote = el('p', 'planner-note you-note');
    youNote.setAttribute('aria-live', 'polite');
    function update() {
      notes.forEach(([key, node]) => { node.textContent = pickedIdeas(a, key).length || text((a.own[key] || {}).what) ? '' : emptyStopNote; });
      youNote.textContent = onlyYou(a) ? onlyYouNote : '';
    }
    schedule(a.length).forEach((s, i) => {
      const def = STOPS[s.key];
      const li = el('li', 'stop-card stop-' + s.key);
      const set = el('fieldset');
      const legend = el('legend', 'stop-legend');
      legend.append(el('span', 'stop-num', (i + 1) + '.'), ' ' + s.name + ': ' + def.purpose.charAt(0).toLowerCase() + def.purpose.slice(1));
      set.append(legend);
      if (def.hint) set.append(el('p', 'small field-hint', def.hint));

      // Dates
      const dates = el('div', 'stop-dates');
      if (sessionDate(a)) {
        s.days.forEach(day => {
          const f = el('div', 'stop-date');
          const id = 'date-' + s.key + '-' + (day < 0 ? 'm' + -day : day);
          const lab = el('label', null, dayLabel(day));
          lab.htmlFor = id;
          const input = el('input');
          input.type = 'date';
          input.id = id;
          input.className = 'date-input';
          input.value = iso(dateFor(a, day));
          input.addEventListener('change', () => {
            if (parseDate(input.value)) a.dates[day] = input.value;
            else { delete a.dates[day]; input.value = iso(dateFor(a, day)); }
            api.set('dates', a.dates);
            refreshWhen();
          });
          f.append(lab, input);
          dates.append(f);
        });
      } else {
        dates.append(el('p', 'stop-when', s.days.map(dayLabel).join(' and ')));
      }
      set.append(dates);

      const picksSet = el('fieldset', 'idea-set');
      picksSet.append(el('legend', null, 'Ideas (pick any)'));
      const opts = el('div', 'guide-options idea-options');
      const whens = [];
      shownIdeas(a, s.key).forEach((idea, j) => {
        const lab = el('label');
        const box = el('input');
        box.type = 'checkbox';
        box.value = idea.value;
        box.id = 'pick-' + s.key + '-' + j;
        box.checked = isPicked(a, s.key, idea);
        box.addEventListener('change', () => {
          const id = s.key + ':' + idea.value;
          a.on = (a.on || []).filter(x => x !== id);
          a.off = (a.off || []).filter(x => x !== id);
          if (box.checked && !suggested(a, idea)) a.on.push(id);
          if (!box.checked && suggested(a, idea)) a.off.push(id);
          api.set('on', a.on);
          update();
        });
        const words = el('span', 'idea-text');
        const name = el('span', 'idea-name', val(idea.label, a));
        if (suggested(a, idea)) name.append(' ', el('span', 'tag', 'Suggested for you'));
        const who = el('span', 'idea-who');
        whens.push([who, idea]);
        words.append(name, who);
        if (idea.note) words.append(el('span', 'idea-note', idea.note));
        lab.append(box, words);
        opts.append(lab);
      });
      function refreshWhen() {
        whens.forEach(([node, idea]) => {
          node.textContent = WHO[val(idea.who, a)] + ' · ' + ideaDays(a, s.key, idea).map(d => whenText(a, d)).join(' and ');
        });
      }
      refreshWhen();
      picksSet.append(opts);
      set.append(picksSet);

      // My own idea, with who does it
      const own = a.own[s.key] || (a.own[s.key] = { what: '', who: 'you' });
      const ownWrap = el('div', 'own-field');
      const oId = 'own-' + s.key;
      const oLabel = el('label', null, 'My own idea (optional)');
      oLabel.htmlFor = oId;
      const oInput = el('input');
      oInput.type = 'text';
      oInput.autocomplete = 'off';
      oInput.maxLength = 120;
      oInput.id = oId;
      oInput.value = own.what;
      oInput.addEventListener('input', () => { own.what = oInput.value; api.set('own', a.own); update(); });
      const wId = 'own-who-' + s.key;
      const wLabel = el('label', null, 'Who does it?');
      wLabel.htmlFor = wId;
      const select = el('select');
      select.id = wId;
      const whoChoices = isManager(a) ? ['you', 'them'] : ['you', 'them', 'manager'];
      whoChoices.forEach(w => { const o = el('option', null, WHO[w]); o.value = w; select.append(o); });
      select.value = whoChoices.includes(own.who) ? own.who : 'you';
      select.addEventListener('change', () => { own.who = select.value; api.set('own', a.own); update(); });
      const row = el('div', 'own-row');
      const c1 = el('div');
      c1.append(oLabel, oInput);
      const c2 = el('div');
      c2.append(wLabel, select);
      row.append(c1, c2);
      ownWrap.append(row);
      set.append(ownWrap);

      const note = el('p', 'planner-note');
      note.setAttribute('aria-live', 'polite');
      set.append(note);
      notes.push([s.key, note]);
      li.append(set);
      list.append(li);
    });
    wrap.append(list, youNote);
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
  const stopHeading = (a, s) => s.title + (sessionDate(a) ? ': ' + s.days.map(d => short(dateFor(a, d))).join(' and ') : '');
  const evalLine = 'Plan how you’ll measure it with the Training Evaluation Planner.';

  function plainText(a) {
    const out = [resultTitle(a), metaLine(a, long(new Date()))];
    if (text(a.problem)) out.push('', 'The problem it solves: ' + stop(a.problem));
    out.push('', 'What people should do differently:');
    doKept(a).forEach((r, i) => out.push((i + 1) + '. ' + cap(stop(r.what))));
    out.push('', 'The plan');
    planLines(a).forEach(s => {
      out.push('', stopHeading(a, s));
      if (!s.lines.length) out.push('   Nothing planned here yet.');
      s.lines.forEach(l => out.push('   ' + whenText(a, l.day) + ' · ' + WHO[l.who] + ' · ' + l.line));
    });
    if (hasNumber(a)) out.push('', readingsLine(a));
    const ifs = blocksKept(a);
    if (ifs.length) { out.push('', 'If this gets in the way'); ifs.forEach(b => out.push('- ' + b.line)); }
    out.push('', 'Signs it’s sticking'); sticking(a).forEach(l => out.push('- ' + l));
    out.push('', 'Signs it’s slipping'); slipping.forEach(l => out.push('- ' + l));
    out.push('', 'Next: ' + evalLine);
    return out.join('\n');
  }

  function download(name, body) {
    const blob = new Blob([body], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = el('a');
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function renderResult(container, a, api) {
    ensureDates(a);
    const head = el('div', 'result-head no-print');
    head.append(el('p', 'eyebrow', 'Your plan'), el('h2', null, 'Your follow-through plan'),
      el('p', null, 'Here’s who does what, and when. Use Edit to change anything, then copy it, print it, or put it on your calendar.'));
    container.append(head);

    const actions = el('div', 'result-actions no-print');
    const print = el('button', 'btn primary', 'Print or save as PDF');
    print.type = 'button';
    print.addEventListener('click', () => window.print());
    const copy = el('button', 'btn', 'Copy plan');
    copy.type = 'button';
    const cal = el('button', 'btn', 'Add to calendar');
    cal.type = 'button';
    cal.id = 'add-calendar';
    cal.addEventListener('click', () => {
      download('follow-through-plan.ics', icsFile(a));
      api.announce('Calendar file made. Open it to add the dates to your calendar.');
    });
    const editAll = el('button', 'btn', 'Edit my answers');
    editAll.type = 'button';
    editAll.addEventListener('click', () => api.goTo(0));
    const again = el('button', 'btn', 'Start over');
    again.type = 'button';
    again.addEventListener('click', () => api.restart());
    if (sessionDate(a) && allLines(a).length) actions.append(print, copy, cal, editAll, again);
    else actions.append(print, copy, editAll, again);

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
    const calNote = sessionDate(a)
      ? (allLines(a).length ? 'Add to calendar puts each date on your calendar as an all-day reminder. It works with Google, Outlook and Apple calendars. The file is made on your device, and nothing is stored.' : '')
      : 'Add a session date to get a calendar file.';
    container.append(actions);
    if (calNote) container.append(el('p', 'small no-print cal-note', calNote));
    container.append(el('p', 'small no-print', 'In the print window, choose “Save as PDF” to keep a digital copy, and turn off browser headers and footers for a cleaner page.'),
      fallback);

    const today = long(new Date());
    const brief = el('article', 'brief');
    brief.setAttribute('aria-label', 'My follow-through plan');
    const brand = el('div', 'brief-brand', 'Pivot Labs');
    brand.append(el('span', null, 'Navigating Everyday Leadership'));
    const top = el('div', 'brief-top');
    const titleWrap = el('div');
    titleWrap.append(el('p', 'eyebrow', 'Training Follow-Through Planner'), el('h3', 'brief-title', resultTitle(a)),
      el('p', 'brief-meta', metaLine(a, today)));
    top.append(titleWrap);
    brief.append(brand, top);

    const s1 = section(text(a.problem) ? 'The problem it solves' : 'What people should do differently', 0, api, 'the first step');
    if (text(a.problem)) {
      s1.append(el('p', 'plan-problem', stop(a.problem)), el('p', 'plan-label', 'What people should do differently:'));
    }
    s1.append(list(doKept(a).map(r => cap(stop(r.what))), 'ol', 'plan-dos'));
    brief.append(s1);

    const s2 = section('The plan', 2, api, 'the plan', 'plan-section');
    planLines(a).forEach(s => {
      const block = el('div', 'stop-block');
      block.append(el('h4', null, stopHeading(a, s)));
      if (!s.lines.length) block.append(el('p', 'stop-empty', 'Nothing planned here yet.'));
      else {
        const ul = el('ul', 'plan-lines');
        s.lines.forEach(l => {
          const li = el('li');
          li.append(el('span', 'line-when', whenText(a, l.day)), el('span', 'line-who', WHO[l.who]), el('span', 'line-what', l.line));
          ul.append(li);
        });
        block.append(ul);
      }
      s2.append(block);
    });
    if (hasNumber(a)) s2.append(el('p', 'readings-line', readingsLine(a)));
    brief.append(s2);

    const ifs = blocksKept(a);
    if (ifs.length) {
      const s3 = section('If this gets in the way', 0, api, 'what might get in the way', 'if-section');
      s3.append(list(ifs.map(b => b.line)));
      brief.append(s3);
    }

    const pair = el('div', 'brief-pair');
    const s4 = section('Signs it’s sticking', null, api, '');
    s4.append(list(sticking(a)));
    const s5 = section('Signs it’s slipping', null, api, '');
    s5.append(list(slipping));
    pair.append(s4, s5);
    brief.append(pair);

    const next = el('p', 'plan-next');
    next.append(el('strong', null, 'Next: '), 'Plan how you’ll measure it with the ',
      toolLink('Training Evaluation Planner', '../training-evaluation-planner/index.html'), '.');
    brief.append(next);

    const end = el('div', 'brief-end');
    const foot = el('footer', 'brief-foot');
    foot.append(el('p', null, 'No one way of following up on training is proven best. The days are our own rule of thumb, so adjust them as you go.'));
    foot.append(el('p', null, 'Made with the Pivot Labs Training Follow-Through Planner tool · ' + today));
    end.append(foot);
    brief.append(end);
    container.append(brief);
  }

  const steps = [
    {
      id: 'before',
      title: 'Before you plan',
      intro: 'A few quick questions, so the plan fits your people and not just a template.',
      fields: [
        { id: 'topic', type: 'text', optional: true, maxlength: 60, label: 'What’s it about?',
          hint: 'A few words is plenty, like “giving feedback.” It shows in your heading and printout.' },
        { id: 'problem', type: 'textarea', optional: true, maxlength: 300, label: 'What problem is this training solving?',
          hint: 'One sentence. If you used the Training Session Planner, paste it here.',
          placeholder: 'New team leads wait too long to raise problems.' },
        { id: 'dos', type: 'custom', render: renderDos, validate: validateDos },
        { id: 'role', type: 'choice', label: 'Who are you to them?', options: roles,
          note: a => a.role && !isManager(a) ? 'Their manager can make or break this. The plan adds a couple of small asks for them.' : '' },
        { id: 'blocks', type: 'custom', render: renderBlocks },
        { id: 'pickerLine', type: 'custom', render: renderPickerLine }
      ]
    },
    {
      id: 'when',
      title: 'When',
      heading: 'When, and for how long',
      fields: [
        { id: 'date', type: 'custom', render: renderDate, validate: validateDate },
        { id: 'length', type: 'choice', label: 'How long do you want to follow through?', options: lengths,
          hint: 'Three months gives people time to try it, slip, and try again. That’s normal.', default: () => '90' },
        { id: 'number', type: 'text', optional: true, maxlength: 80, label: 'Are you tracking a number?',
          hint: 'If you picked one in the Training Evaluation Planner, paste it here, like “problems raised in one-on-ones each month.” We’ll add a reading before the session and at 30, 60 and 90 days.',
          after: 'We’ll put a date on each stop, with more time between them as you go. You can change any date on the next step.' }
      ]
    },
    {
      id: 'stops',
      title: 'Plan each stop',
      intro: 'Pick what happens at each stop, and who does it. We’ve suggested a few from your answers. The days are our own rule of thumb, so change any of them.',
      nextLabel: 'See my plan',
      fields: [
        { id: 'stops', type: 'custom', render: renderStops }
      ]
    }
  ];

  function initialAnswers() {
    return { topic: '', problem: '', dos: [blankDo(1)], nextRow: 2, role: '', blocks: [],
      date: '', noDate: false, length: '', number: '', dates: {}, datesFor: '', on: [], off: [], own: {} };
  }
  function normalized(a) {
    const own = Object.fromEntries(Object.entries(a.own || {}).filter(([, v]) => text(v.what)).map(([k, v]) => [k, v.what]));
    return JSON.stringify({ topic: a.topic, problem: a.problem, dos: doKept(a).map(r => r.what), role: a.role, blocks: a.blocks,
      date: a.date, noDate: a.noDate, number: a.number, dates: a.dates, on: a.on, off: a.off, own });
  }
  const blank = normalized(initialAnswers());
  const isDirty = a => normalized(a) !== blank;

  return { steps, initialAnswers, isDirty, renderResult, resultTitle: 'Your plan', finishLabel: 'See my plan',
    // Exposed for testing, and for the guide's timeline.
    schedule, readingDays, planLines, plainText, icsFile, fold, splitPaste, parseDate, dateFor, startDate, weekday,
    ensureDates, onlyYou, blocksKept, readingsLine, STOPS, dayLabel };
})();
