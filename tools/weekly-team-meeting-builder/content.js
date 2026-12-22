'use strict';
/*
  Weekly Team Meeting Builder content: your meeting, the rhythm, the agenda, ground rules, a date to look again,
  and the one-page meeting plan. Shared engine: assets/js/guided-planner.js (the steps).
  No changes to the engine or the shared stylesheet.

  Every prompt describes the meeting, never the people in it. There is no ideal rating and no required length.
  "I’m not sure" never counts against anyone. The same answers always give the same plan.
  Nothing is saved or sent anywhere.
  Credit (About this tool only): Gino Wickman and EOS Worldwide, whose weekly leadership team meeting this follows
  in outline (report first, then solve issues). EOS Worldwide’s own names for the parts are not used.
  The suggested minutes are our own starting point, not EOS’s. Everything else is common practice.
  Approved plan: December 7, 2026 ("Go ahead", with the recommendations).
*/
const WeeklyTeamMeetingBuilder = (() => {
  const el = GuidedPlanner.el;
  const text = value => (value || '').trim();

  // What is not working. Each choice explains one line of "Why this plan" and points at one ground rule.
  const TROUBLE = [
    { value: 'agenda', label: "There’s no set agenda, so every week starts from scratch.",
      why: 'No set agenda: every week uses the same blocks, so nobody starts from scratch.', rule: 'agenda' },
    { value: 'updates', label: 'Updates take most of the time.',
      why: 'Updates take most of the time: they get their own short block, and updates are reported, not debated.',
      whyOff: "Updates take most of the time: they get their own short block, so there’s more time for the issues.", rule: 'report' },
    { value: 'unsolved', label: 'Issues get talked about, but not solved.',
      why: 'Issues get talked about but not solved: the issues block is for deciding, and every decision ends with an action, an owner and a date.',
      whyOff: 'Issues get talked about but not solved: the issues block has time set aside for deciding.', rule: 'action' },
    { value: 'late', label: 'It starts late or runs over.',
      why: 'It starts late or runs over: the plan has a fixed length, and the rule is to start and end on time.',
      whyOff: 'It starts late or runs over: the plan has a fixed length, with minutes for each part.', rule: 'ontime' }
  ];
  const NOT_SURE_WHY = "You weren’t sure what’s not working, so this is a plain weekly structure. Look at it again after a few weeks and adjust.";

  const LENGTHS = ['30', '45', '60', '90'];

  // The five blocks, in order. Minutes are our own starting point for each length.
  const BLOCKS = [
    { id: 'start', name: 'Start', short: 'a good-news start', what: 'One good thing each, personal or work.',
      mins: { 30: 3, 45: 5, 60: 5, 90: 5 } },
    { id: 'updates', name: 'Updates', short: 'updates', what: 'Reported, not debated. Anything that needs talking goes on the issues list.',
      mins: { 30: 5, 45: 8, 60: 12, 90: 20 } },
    { id: 'actions', name: "Last week’s actions", short: "last week’s actions", what: 'Each one is done or not done.',
      mins: { 30: 3, 45: 4, 60: 5, 90: 5 } },
    { id: 'issues', name: 'Work the issues', short: 'the issues', what: 'Pick the top three. Agree on the real issue, talk it through, then decide. Each decision becomes an action with an owner and a date.',
      mins: { 30: 16, 45: 24, 60: 33, 90: 55 } },
    { id: 'wrap', name: 'Wrap up', short: 'a wrap-up', what: 'Recap the actions and say who needs to hear what.',
      mins: { 30: 3, 45: 4, 60: 5, 90: 5 } }
  ];

  // Ground rules. Common practice, in our own words.
  const RULES = [
    { value: 'same', label: 'Same day and time every week.' },
    { value: 'agenda', label: 'Same agenda every week, shared ahead of time.' },
    { value: 'ontime', label: 'Start and end on time.' },
    { value: 'report', label: 'Updates are reported, not debated. Anything that needs talking goes on the issues list.' },
    { value: 'action', label: 'Every issue we solve ends with an action, an owner and a date.' },
    { value: 'held', label: "If someone’s out, the meeting still happens." }
  ];
  const ruleLabel = v => (RULES.find(r => r.value === v) || {}).label || '';

  // The rules checked to start: a base set, plus the rule that fits each thing that is not working.
  function defaultRules(a) {
    const picked = (a.trouble || []);
    const out = ['same', 'held'];
    picked.forEach(v => { const t = TROUBLE.find(x => x.value === v); if (t && out.indexOf(t.rule) < 0) out.push(t.rule); });
    if (!picked.length) ['ontime', 'report', 'action'].forEach(v => out.push(v));
    return RULES.map(r => r.value).filter(v => out.indexOf(v) >= 0);
  }

  // Minutes: whole numbers. A blank box counts as none.
  function whole(value) {
    const s = String(value === undefined || value === null ? '' : value).trim();
    if (s === '') return 0;
    return /^\d{1,3}$/.test(s) ? parseInt(s, 10) : NaN;
  }
  const lengthOf = a => (LENGTHS.indexOf(a.length) >= 0 ? parseInt(a.length, 10) : 0);
  const minsOf = (a, id) => { const n = whole(a['m_' + id]); return isNaN(n) ? 0 : n; };
  const placed = a => BLOCKS.reduce((sum, b) => sum + minsOf(a, b.id), 0);
  const minutesWord = n => n + (n === 1 ? ' minute' : ' minutes');
  const wrapWhat = a => a.rating === 'no' ? BLOCKS[4].what : BLOCKS[4].what.replace(/\.$/, '') + ', and ask for a rating from 1 to 5.';

  // Dates
  function parseDate(value) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text(value));
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  const fmtDate = d => d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  function inFourWeeks() {
    const d = new Date();
    d.setDate(d.getDate() + 28);
    const pad = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  // Step 3: minutes for each block. The boxes start at the suggested minutes for the chosen length.
  const agendaField = {
    id: 'agenda',
    type: 'custom',
    render(wrap, api) {
      const a = api.answers;
      const len = lengthOf(a);
      if (a.mLen !== a.length) {
        BLOCKS.forEach(b => api.set('m_' + b.id, String(b.mins[len] || 0)));
        api.set('mLen', a.length);
      }
      const set = el('fieldset', 'meet-blocks');
      set.append(el('legend', null, 'How many minutes for each part?'));
      const note = el('p', 'hint', 'These minutes are a starting point, not the right split. Change them to fit your team.');
      note.id = 'hint-blocks';
      set.append(note);
      const live = el('p', 'planner-note meet-live');
      live.setAttribute('aria-live', 'polite');
      const update = () => {
        const left = len - placed(a);
        live.textContent = left === 0 ? 'That adds up to your ' + minutesWord(len) + '.'
          : left > 0 ? minutesWord(left) + ' left to place.'
          : "That’s " + minutesWord(-left) + ' over.';
      };
      // Once an error is showing, check again on each edit so it clears or updates.
      const recheck = () => {
        const slot = set.querySelector('#err-agenda');
        if (!slot || slot.hidden) return;
        const found = agendaField.validate(a)[0];
        if (found) slot.querySelector('.field-error-text').textContent = found.message;
        else {
          slot.hidden = true;
          set.querySelectorAll('[aria-invalid]').forEach(n => n.removeAttribute('aria-invalid'));
        }
      };
      BLOCKS.forEach(b => {
        const row = el('div', 'meet-row');
        const lab = el('label', null, b.name);
        lab.htmlFor = 'field-m_' + b.id;
        const hint = el('span', 'small meet-hint', b.what);
        hint.id = 'hint-m_' + b.id;
        const rowText = el('div', 'meet-row-text');
        rowText.append(lab, hint);
        const input = el('input');
        input.type = 'text';
        input.inputMode = 'numeric';
        input.autocomplete = 'off';
        input.maxLength = 3;
        input.id = 'field-m_' + b.id;
        input.value = a['m_' + b.id] || '';
        input.setAttribute('aria-describedby', 'hint-blocks hint-m_' + b.id + ' err-agenda');
        input.addEventListener('input', () => {
          input.removeAttribute('aria-invalid');
          api.set('m_' + b.id, input.value);
          update();
          recheck();
        });
        row.append(rowText, input);
        set.append(row);
      });
      set.append(api.errorSlot('err-agenda'), live);
      wrap.append(set);
      update();
    },
    validate(a) {
      for (const b of BLOCKS) {
        if (isNaN(whole(a['m_' + b.id]))) return [{ errorId: 'err-agenda', focusId: 'field-m_' + b.id, message: 'Use whole numbers only, like 5 or 20.' }];
      }
      const len = lengthOf(a);
      const sum = placed(a);
      if (sum !== len) {
        // Point at the first part changed from the suggested minutes.
        const edited = BLOCKS.find(b => minsOf(a, b.id) !== b.mins[len]) || BLOCKS[0];
        return [{ errorId: 'err-agenda', focusId: 'field-m_' + edited.id,
          message: 'These add up to ' + minutesWord(sum) + '. Your meeting is ' + minutesWord(len) + '. Change one of them, or go back and change the length.' }];
      }
      return [];
    }
  };

  const steps = [
    {
      id: 'meeting',
      title: 'Your meeting',
      intro: 'Start with the meeting you run most often with your team, and what gets in its way.',
      fields: [
        { id: 'name', type: 'text', optional: true, maxlength: 60,
          label: 'What do you call this meeting?', hint: 'For example: Monday team meeting.' },
        { id: 'trouble', type: 'multi', optional: true,
          label: "What’s not working?", hint: "Pick any that fit. Skip this if you’re not sure.",
          options: TROUBLE.map(t => ({ value: t.value, label: t.label })) }
      ]
    },
    {
      id: 'rhythm',
      title: 'The rhythm',
      intro: 'A meeting that happens the same way every week is easier to prepare for and easier to keep.',
      fields: [
        { id: 'when', type: 'text', optional: true, maxlength: 60,
          label: 'When does it happen?', hint: 'For example: Mondays at 9.' },
        { id: 'length', type: 'choice', label: 'How long will it run?',
          options: LENGTHS.map(n => ({ value: n, label: n + ' minutes' })),
          error: 'Choose a length to continue.' },
        { id: 'runner', type: 'text', optional: true, maxlength: 60,
          label: 'Who runs it?', hint: 'The person who keeps the meeting moving. Use a name.' },
        { id: 'notes', type: 'text', optional: true, maxlength: 60,
          label: 'Who keeps the agenda and notes?', hint: 'Use a name.',
          after: "One person runs the meeting and another keeps the agenda and notes. They can be the same person, but it’s easier when they aren’t." }
      ]
    },
    {
      id: 'agenda',
      title: 'The agenda',
      intro: 'Five parts, in this order. If you go back and change the meeting length, these minutes go back to the suggestion.',
      fields: [agendaField]
    },
    {
      id: 'rules',
      title: 'Ground rules',
      intro: 'Pick the rules you want the team to agree to. Some are checked to start. Change any of them.',
      fields: [
        { id: 'rules', type: 'multi', optional: true, label: 'Which rules fit?',
          default: a => defaultRules(a), keepEmpty: true,
          options: RULES.map(r => ({ value: r.value, label: r.label })) },
        { id: 'rating', type: 'choice', optional: true, label: 'Rate the meeting at the end?',
          hint: 'Everyone rates how useful the meeting was, from 1 to 5. Look at the pattern over weeks, not one number.',
          default: () => 'yes',
          options: [{ value: 'yes', label: 'Yes, include it.' }, { value: 'no', label: 'No, leave it out.' }] }
      ]
    },
    {
      id: 'check',
      title: "Check how it’s going",
      intro: 'A new meeting format needs a few weeks before you can tell if it helps.',
      fields: [
        { id: 'lookAgain', type: 'date', optional: true, label: "When will you look at how it’s going?",
          default: () => inFourWeeks() }
      ]
    }
  ];

  // The plan page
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

  // The first-meeting script, built from the answers. Parts with no answer are left out.
  function script(a) {
    const len = lengthOf(a);
    const parts = ["Here’s how we’ll try running this meeting for the next few weeks."];
    parts.push(text(a.when) ? "We’ll meet " + text(a.when) + ' for ' + minutesWord(len) + '.' : 'Each meeting is ' + minutesWord(len) + '.');
    const names = BLOCKS.filter(b => minsOf(a, b.id) > 0).map(b => b.short);
    if (names.length > 1) parts.push("Each time, we’ll go through " + names.slice(0, -1).join(', ') + ', and ' + names[names.length - 1] + '.');
    if (text(a.runner) && text(a.notes) && text(a.runner) !== text(a.notes)) parts.push(text(a.runner) + ' will run it, and ' + text(a.notes) + ' will keep the agenda and notes.');
    else if (text(a.runner)) parts.push(text(a.runner) + ' will run it.');
    else if (text(a.notes)) parts.push(text(a.notes) + ' will keep the agenda and notes.');
    const d = parseDate(a.lookAgain);
    parts.push((d ? 'On ' + fmtDate(d) : 'In a few weeks') + ", I’ll ask what’s working and what isn’t.");
    return parts.join(' ');
  }

  function renderResult(container, a, api) {
    const len = lengthOf(a);

    const head = el('div', 'result-head no-print');
    head.append(el('p', 'eyebrow', 'Your plan'), el('h2', null, 'Your weekly meeting plan'),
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
    doc.setAttribute('aria-label', 'Weekly meeting plan');
    const brand = el('div', 'brief-brand', 'Pivot Labs');
    brand.append(el('span', null, 'Navigating Everyday Leadership'));
    const top = el('div', 'brief-top');
    const titleWrap = el('div');
    titleWrap.append(el('p', 'eyebrow', 'Meeting plan'), el('h3', 'brief-title', text(a.name) || 'Weekly team meeting'));
    top.append(titleWrap);
    doc.append(brand, top);

    // The rhythm
    const rhythm = section('The rhythm', 1, api, 'the rhythm');
    const dl = el('dl', 'meet-dl');
    const add = (term, value) => { dl.append(el('dt', null, term), el('dd', null, value)); };
    if (text(a.when)) add('When', text(a.when));
    add('Length', minutesWord(len));
    if (text(a.runner)) add('Runs it', text(a.runner));
    if (text(a.notes)) add('Keeps the agenda and notes', text(a.notes));
    rhythm.append(dl);
    doc.append(rhythm);

    // The agenda
    const agenda = section('The agenda', 2, api, 'the agenda');
    const labelCells = tr => ['Minutes', 'What happens'].forEach((t, i) => { tr.children[i + 1].dataset.label = t; });
    const table = el('table', 'brief-table meet-table');
    table.append(el('caption', 'visually-hidden', 'Agenda for a ' + len + ' minute meeting'));
    const thead = el('thead');
    const hr = el('tr');
    ['Part', 'Minutes', 'What happens'].forEach(h => { const th = el('th', null, h); th.scope = 'col'; hr.append(th); });
    thead.append(hr);
    const tbody = el('tbody');
    BLOCKS.forEach(b => {
      const m = minsOf(a, b.id);
      if (m <= 0) return;
      const tr = el('tr');
      tr.append(el('th', null, b.name), el('td', null, String(m)), el('td', null, b.id === 'wrap' ? wrapWhat(a) : b.what));
      tr.firstChild.scope = 'row';
      labelCells(tr);
      tbody.append(tr);
    });
    table.append(thead, tbody);
    agenda.append(table);
    doc.append(agenda);

    // Ground rules
    const rules = section('Ground rules', 3, api, 'the ground rules');
    const rl = el('ul');
    (a.rules || []).forEach(v => { if (ruleLabel(v)) rl.append(el('li', null, ruleLabel(v))); });
    if (!rl.children.length) rl.append(el('li', null, 'None picked for now.'));
    rules.append(rl);
    doc.append(rules);

    // Why this plan
    const why = section('Why this plan', 0, api, "what’s not working");
    const wl = el('ul');
    const picked = TROUBLE.filter(t => (a.trouble || []).indexOf(t.value) >= 0);
    if (picked.length) picked.forEach(t => wl.append(el('li', null, t.whyOff && (a.rules || []).indexOf(t.rule) < 0 ? t.whyOff : t.why)));
    else wl.append(el('li', null, NOT_SURE_WHY));
    why.append(wl);
    doc.append(why);

    // The first meeting
    const first = section('At the first meeting', null, api, '');
    first.append(el('p', 'brief-text', script(a)));
    doc.append(first);

    // Look again
    const d = parseDate(a.lookAgain);
    const back = section('Look again', 4, api, 'your look-again date');
    back.append(el('p', null, (d ? "Look at how it’s going on " + fmtDate(d) + '. ' : "Look at how it’s going in a few weeks. ") +
      "Ask the team three things: What’s worth keeping? What takes time but doesn’t help? What should we try next?"));
    if (a.rating !== 'no') back.append(el('p', 'meet-note', 'Each week, ask for a 1 to 5 on how useful the meeting was. Look at the pattern over weeks, not one number.'));
    doc.append(back);

    // Notes and footer
    const notes = el('section', 'brief-section');
    notes.append(el('h3', null, 'Notes'));
    notes.append(el('p', 'small no-print', 'Space to write on the printout.'));
    const ruled = el('div', 'brief-lines');
    ruled.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 1; i++) ruled.append(el('div'));
    notes.append(ruled);
    const end = el('div', 'brief-end');
    end.append(notes);
    const foot = el('footer', 'brief-foot');
    foot.append(el('p', null, 'Made with the Pivot Labs Weekly Team Meeting Builder · ' +
      new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })));
    end.append(foot);
    doc.append(end);
    container.append(doc);
  }

  function initialAnswers() {
    return { name: '', trouble: [], when: '', length: '', runner: '', notes: '',
      m_start: '', m_updates: '', m_actions: '', m_issues: '', m_wrap: '', mLen: '',
      rules: null, rating: '', lookAgain: '' };
  }
  const blankAnswers = JSON.stringify(initialAnswers());
  // The date, rating and suggested rules and minutes are filled in for the person, so they alone do not count as work to lose.
  const isDirty = a => JSON.stringify(Object.assign({}, a, { lookAgain: '', rating: '', rules: null, m_start: '', m_updates: '', m_actions: '', m_issues: '', m_wrap: '', mLen: '' })) !== blankAnswers;

  return { steps, initialAnswers, isDirty, renderResult,
    copy: [{ label: 'Copy plan', done: 'Plan copied.' }],
    resultTitle: 'Your plan', finishLabel: 'See my plan',
    // Exposed for testing the defaults and the minutes.
    _test: { whole, placed, defaultRules, script, BLOCKS } };
})();
