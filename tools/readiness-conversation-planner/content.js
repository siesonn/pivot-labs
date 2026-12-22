'use strict';
/*
  Readiness Conversation Planner content: steps, questions, the conversation plan and the "Your view" page.
  Runs on the guided planner engine (assets/js/guided-planner.js). Stage steps use the engine's step showIf,
  so only the stages picked on step 2 appear.

  Rules (owner's design, December 12, 2026; see the README):
  - Prep for a conversation the leader shares with the person. It rates no one and decides nothing.
  - Evidence only: what you've seen and when, and what you haven't seen yet. No rating, no labels, no "potential."
  - No name field. The tool says "they"; each printed page has a blank Name line.
  - The "Your view" page never holds anything the leader typed except the role title.
  - "Return on Expectations" appears only in About this tool (page). Never use "contributing through others."
  - Nothing is stored. Unpicked stages keep their notes in memory but never show on the plan.
*/
const ReadinessConversationPlanner = (() => {
  const { el } = GuidedPlanner;
  const text = v => String(v == null ? '' : v).trim();
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

  const STAGES = ['Contribution', 'Independence', 'Proficiency', 'Mastery'];
  const stageLabel = i => 'Stage ' + (i + 1) + ': ' + STAGES[i];
  const MAX_ROWS = 8;
  const START_SEEN = 3;
  const START_NOT_SEEN = 2;

  const ASKS = [
    { value: 'where', label: 'Where do you think you are in this role right now?' },
    { value: 'proud', label: 'What have you done lately that you’re proud of?' },
    { value: 'more', label: 'What would you like to do more of?' },
    { value: 'try', label: 'What haven’t you had a chance to try yet?' },
    { value: 'help', label: 'What would help you get there?' }
  ];
  const SUPPORT = [
    { value: 'stretch', label: 'A stretch assignment' },
    { value: 'time', label: 'Time with someone who does it well' },
    { value: 'course', label: 'A course or training' },
    { value: 'checkins', label: 'Regular check-ins' },
    { value: 'feedback', label: 'Feedback on one thing at a time' }
  ];
  const CHECKS = [
    { value: 'one', label: 'In a month', months: 1 },
    { value: 'three', label: 'In three months', months: 3 },
    { value: 'six', label: 'In six months', months: 6 }
  ];
  const KEEP = [
    'Ask for their view before you share yours.',
    'Talk about what you’ve seen, and when. Leave out comparisons with anyone else.',
    'Don’t promise a promotion or a timeline. Agree on what you’ll each do next.',
    'Not seen yet doesn’t mean they can’t do it.'
  ];
  const VIEW_INTRO = 'Before we talk, take a few minutes with these questions. There are no right answers. We’ll compare notes together.';
  const VIEW_QUESTIONS = [
    'What have you done in the last few months that you’re proud of?',
    'What parts of your role feel solid now?',
    'What would you like to get better at, or try for the first time?',
    'What support would help you most?',
    'What would you like to know about where this role could lead?',
    'If you’ve seen the readiness matrix for your role, which stage feels closest to where you are, and why?'
  ];
  const NOT_SEEN_NOTE = 'Not seen yet doesn’t mean they can’t do it. It’s something to ask about.';

  // Stages picked, in stage order (the checkboxes save them in the order they were clicked).
  const picked = a => [0, 1, 2, 3].filter(i => (a.stages || []).includes(String(i)));
  const rowsOf = list => (list || []).map(r => text(r.text)).filter(Boolean);
  const pickedLabels = (list, values) => list.filter(o => (values || []).includes(o.value)).map(o => o.label);
  const asksOf = a => pickedLabels(ASKS, a.asks).concat(text(a.ownAsk) ? [cap(text(a.ownAsk))] : []);
  const supportOf = a => pickedLabels(SUPPORT, a.support).concat(text(a.ownSupport) ? [cap(text(a.ownSupport))] : []);

  // Check-back date, counted from today. The year shows only when it isn't this year.
  function checkDate(a, today) {
    const d = today || new Date();
    const c = CHECKS.find(x => x.value === a.check) || CHECKS[1];
    const when = new Date(d.getFullYear(), d.getMonth() + c.months, d.getDate());
    const opts = { month: 'long', day: 'numeric' };
    if (when.getFullYear() !== d.getFullYear()) opts.year = 'numeric';
    return when.toLocaleDateString(undefined, opts);
  }
  const checkLine = (a, today) => 'Check back on ' + checkDate(a, today) + '. Ask how it’s going, and look at your matrix together again.';

  // "Print what you have so far" shows only on the stage steps (it sits under the step buttons in the page).
  function showPartialPrint(show) {
    const p = document.getElementById('partial-print');
    if (p) p.hidden = !show;
  }

  // Step 1: Before you start (no questions, just what to have handy and keep in mind)
  const prepField = {
    id: 'prep', type: 'custom',
    render(wrap) {
      showPartialPrint(false);
      const box = el('div', 'prep');
      const part = (title, ...nodes) => { const s = el('section'); s.append(el('h3', null, title), ...nodes); box.append(s); };
      const handy = el('ul');
      handy.append(el('li', null, 'The readiness matrix for their current role, printed or open in another tab.'),
        el('li', null, 'A few recent examples of their work.'));
      const noMatrix = el('li');
      const link = el('a', null, 'Readiness Matrix Builder');
      link.href = '../readiness-matrix-builder/index.html';
      link.target = '_blank';
      link.rel = 'noopener';
      const arrow = el('span', null, ' ↗︎');
      arrow.setAttribute('aria-hidden', 'true');
      link.append(arrow, el('span', 'visually-hidden', ' (opens in a new tab)'));
      noMatrix.append('No matrix yet? Build one first with the ', link, '.');
      handy.append(noMatrix);
      part('Have these handy', handy);
      const keep = el('ul');
      ['This is prep for a conversation you’ll have with them. It isn’t a decision about them.',
        'Write what you’ve seen them do, not what you think they’re like.',
        'Think back over the last few months, not just the last week or two.',
        'You won’t see everything they do. Their page helps fill in what you’ve missed.'
      ].forEach(t => keep.append(el('li', null, t)));
      part('Keep in mind', keep);
      wrap.append(box);
    }
  };

  // Repeating rows: one note per line, Add another and Remove, from one up to eight.
  function rowList(wrap, api, i, key, legendText, hintText, placeholder) {
    const a = api.answers;
    const field = el('div', 'planner-field');
    const set = el('fieldset');
    const legend = el('legend', null, legendText + ' (optional)');
    const hint = el('p', 'small field-hint', hintText);
    hint.id = 'stage-' + i + '-' + key + '-hint';
    const list = el('div', 'behavior-list');
    set.append(legend, hint, list);
    field.append(set);
    wrap.append(field);
    const noun = key === 'seen' ? 'Something you’ve seen' : 'Something you haven’t seen yet';

    function draw(focusId) {
      list.replaceChildren();
      const rows = a.stageNotes[i][key];
      rows.forEach((row, index) => {
        const line = el('div', 'behavior-row');
        const id = 'stage-' + i + '-' + key + '-' + row.id;
        const lab = el('label', 'visually-hidden', noun + ', ' + (index + 1));
        lab.htmlFor = id;
        const input = el('input');
        input.type = 'text';
        input.id = id;
        input.autocomplete = 'off';
        input.maxLength = 200;
        input.value = row.text;
        if (index === 0) input.placeholder = placeholder;
        input.setAttribute('aria-describedby', hint.id);
        input.addEventListener('input', () => { row.text = input.value; api.set('stageNotes', a.stageNotes); });
        line.append(lab, input);
        if (rows.length > 1) {
          const remove = el('button', 'btn behavior-remove', 'Remove');
          remove.type = 'button';
          remove.setAttribute('aria-label', 'Remove ' + noun.charAt(0).toLowerCase() + noun.slice(1) + ', ' + (index + 1));
          remove.addEventListener('click', () => {
            rows.splice(index, 1);
            api.set('stageNotes', a.stageNotes);
            draw();
            (set.querySelector('button.behavior-add') || list.querySelector('input'))?.focus();
            api.announce('Removed.');
          });
          line.append(remove);
        }
        list.append(line);
      });
      set.querySelector('.behavior-add')?.remove();
      if (rows.length < MAX_ROWS) {
        const add = el('button', 'btn behavior-add', 'Add another');
        add.type = 'button';
        add.addEventListener('click', () => {
          const row = { id: a.nextRow++, text: '' };
          rows.push(row);
          api.set('stageNotes', a.stageNotes);
          draw('stage-' + i + '-' + key + '-' + row.id);
        });
        set.append(add);
      } else {
        set.append(el('p', 'small behavior-add', 'That’s the most this list holds (' + MAX_ROWS + ').'));
      }
      if (focusId) document.getElementById(focusId)?.focus();
    }
    draw();
  }

  // Steps 3 to 6: one per stage picked, the same three questions each time
  const stageField = i => ({
    id: 'stage-' + i, type: 'custom',
    render(wrap, api) {
      showPartialPrint(true);
      const a = api.answers;
      const field = el('div', 'planner-field');
      const id = 'stage-' + i + '-expect';
      const lab = el('label', null, 'What does your matrix expect by the end of this stage? (optional)');
      lab.htmlFor = id;
      const hint = el('p', 'small field-hint', 'Copy in the one or two lines that matter most.');
      hint.id = id + '-hint';
      const box = el('textarea');
      box.id = id;
      box.rows = 3;
      box.maxLength = 500;
      box.placeholder = 'For example, handles routine client requests without checking in first.';
      box.value = a.stageNotes[i].expect;
      box.setAttribute('aria-describedby', hint.id);
      box.addEventListener('input', () => { a.stageNotes[i].expect = box.value; api.set('stageNotes', a.stageNotes); });
      field.append(lab, hint, box);
      wrap.append(field);
      rowList(wrap, api, i, 'seen', 'What have you seen them do?',
        'Write it the way a video would show it, and say roughly when.',
        'For example, ran the March client call on their own and sent the follow-up that day.');
      rowList(wrap, api, i, 'notSeen', 'What haven’t you seen yet?',
        'Things your matrix expects that you haven’t had a chance to see. Maybe the work hasn’t come up yet.',
        'For example, planning an event from start to finish.');
      wrap.append(el('p', 'planner-tip', NOT_SEEN_NOTE));
    }
  });

  // Shared pieces of both printed pages
  function blankLines(lines) {
    const box = el('div', 'brief-lines print-only');
    box.setAttribute('aria-hidden', 'true');
    for (let n = 0; n < lines; n++) box.append(el('div'));
    return box;
  }
  function notFilled(lines) {
    const frag = document.createDocumentFragment();
    frag.append(el('span', 'screen-only not-filled', 'Not filled in yet'), blankLines(lines));
    return frag;
  }
  function listOrBlank(items, lines) {
    const dd = el('dd');
    if (items.length) {
      const ul = el('ul');
      items.forEach(t => ul.append(el('li', null, t)));
      dd.append(ul);
    } else dd.append(notFilled(lines));
    return dd;
  }
  function nameRole(a, screenName) {
    const p = el('p', 'brief-meta name-role');
    const name = el('span', screenName ? 'name-line' : 'name-line print-inline');
    name.append('Name: ');
    const line = el('span', 'write-line');
    line.setAttribute('aria-hidden', 'true');
    name.append(line);
    if (screenName) name.append(el('span', 'visually-hidden', 'blank, to write by hand'));
    const role = el('span', 'role-line');
    role.append('Role: ');
    if (text(a.title)) role.append(text(a.title));
    else {
      // Their page shows a line to write on; the plan shows "Not filled in yet" on screen.
      const l = el('span', screenName ? 'write-line always' : 'write-line');
      l.setAttribute('aria-hidden', 'true');
      if (!screenName) role.append(el('span', 'screen-only not-filled', 'Not filled in yet'));
      role.append(l);
    }
    p.append(name, role);
    return p;
  }
  function brandBar() {
    const brand = el('div', 'brief-brand', 'Pivot Labs');
    brand.append(el('span', null, 'Navigating Everyday Leadership'));
    return brand;
  }
  function sectionHead(title, api, stepId, editWhat) {
    const sec = el('section', 'brief-section');
    const head = el('div', 'brief-section-head');
    head.append(el('h3', null, title));
    if (api && stepId) {
      const edit = el('button', 'btn brief-edit no-print', 'Edit');
      edit.type = 'button';
      edit.setAttribute('aria-label', 'Edit ' + editWhat);
      edit.addEventListener('click', () => api.goTo(stepId));
      head.append(edit);
    }
    sec.append(head);
    return sec;
  }

  // Page 1: the leader's conversation plan (also used for "Print what you have so far")
  function buildPlan(a, api, today) {
    const brief = el('article', 'brief plan-page');
    brief.setAttribute('aria-label', 'Your conversation plan');
    const top = el('div', 'brief-top');
    const titleWrap = el('div');
    titleWrap.append(el('p', 'eyebrow', 'Readiness Conversation Planner'), el('h3', 'brief-title', 'Your conversation plan'), nameRole(a, false));
    top.append(titleWrap);
    if (api) {
      const edit = el('button', 'btn brief-edit no-print', 'Edit');
      edit.type = 'button';
      edit.setAttribute('aria-label', 'Edit the role and stages');
      edit.addEventListener('click', () => api.goTo('role'));
      top.append(edit);
    }
    brief.append(brandBar(), top);

    picked(a).forEach(i => {
      const n = a.stageNotes[i];
      const sec = sectionHead(stageLabel(i), api, 'stage-' + i, STAGES[i]);
      const dl = el('dl');
      dl.append(el('dt', null, 'What your matrix expects'));
      const dd = el('dd');
      if (text(n.expect)) dd.textContent = text(n.expect);
      else dd.append(notFilled(2));
      dl.append(dd);
      dl.append(el('dt', null, 'What you’ve seen'), listOrBlank(rowsOf(n.seen), 3));
      dl.append(el('dt', null, 'What you haven’t seen yet'), listOrBlank(rowsOf(n.notSeen), 2));
      sec.append(dl);
      brief.append(sec);
    });

    const talk = sectionHead('The conversation', api, 'talk', 'the conversation');
    const dl = el('dl');
    dl.append(el('dt', null, 'Ask first'), listOrBlank(asksOf(a), 2));
    dl.append(el('dt', null, 'Support you could offer'), listOrBlank(supportOf(a), 2));
    if (text(a.nextRole)) dl.append(el('dt', null, 'The next role'), el('dd', null, text(a.nextRole)));
    // Before the conversation step is reached (Print what you have so far), the date is a blank to fill in.
    const check = el('p', 'check-line');
    if (a.check) check.textContent = checkLine(a, today);
    else {
      const line = el('span', 'write-line');
      line.setAttribute('aria-hidden', 'true');
      check.append('Check back on ', line, '. Ask how it’s going, and look at your matrix together again.');
    }
    talk.append(dl, check);
    brief.append(talk);

    const keep = el('section', 'brief-section');
    keep.append(el('h3', null, 'Keep in mind'));
    const ul = el('ul');
    KEEP.forEach(t => ul.append(el('li', null, t)));
    keep.append(ul);
    // Keep in mind and the footer print together, so the footer never sits alone on a page.
    const end = el('div', 'brief-end');
    const foot = el('footer', 'brief-foot');
    foot.append(el('p', null, 'Made with the Pivot Labs Readiness Conversation Planner · ' +
      (today || new Date()).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })));
    end.append(keep, foot);
    brief.append(end);
    return brief;
  }

  // Page 2: "Your view," for the person. Only the role title comes from the leader's answers.
  function buildView(a) {
    const page = el('article', 'brief view-page');
    page.setAttribute('aria-label', 'Your view, the page for them');
    const top = el('div', 'brief-top');
    const titleWrap = el('div');
    titleWrap.append(el('p', 'eyebrow', 'Before we talk'), el('h3', 'brief-title', 'Your view'), nameRole(a, true));
    top.append(titleWrap);
    page.append(brandBar(), top, el('p', 'view-intro', VIEW_INTRO));
    const ol = el('ol', 'view-questions');
    VIEW_QUESTIONS.forEach(q => {
      const li = el('li');
      li.append(el('p', 'view-q', q));
      const lines = el('div', 'brief-lines view-lines');
      lines.setAttribute('aria-hidden', 'true');
      for (let n = 0; n < 3; n++) lines.append(el('div'));
      li.append(lines);
      ol.append(li);
    });
    page.append(ol);
    const foot = el('footer', 'brief-foot');
    foot.append(el('p', null, 'From Pivot Labs · pivotlabsleadership.com'));
    page.append(foot);
    return page;
  }

  // Print one or both pages. The body class tells the print styles which page to leave out.
  function printWith(cls) {
    if (cls) document.body.classList.add(cls);
    const done = () => { if (cls) document.body.classList.remove(cls); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    window.print();
    // Some browsers don't fire afterprint; clear the class shortly after either way.
    setTimeout(done, 1000);
  }

  function renderResult(container, a, api) {
    showPartialPrint(false);
    const head = el('div', 'result-head no-print');
    head.append(el('p', 'eyebrow', 'Your plan'), el('h2', null, 'Your conversation plan'),
      el('p', null, 'Two pages: your plan, and a page for them to fill in before you talk. Give them their page first, so you can compare notes together.'));
    container.append(head);

    const remind = el('p', 'matrix-remind no-print');
    remind.append(el('strong', null, 'Nothing is saved.'), document.createTextNode(' Copy it, print it or save it as a PDF before you leave this page.'));
    const actions = el('div', 'result-actions no-print');
    const button = (label, primary, fn) => {
      const b = el('button', primary ? 'btn primary' : 'btn', label);
      b.type = 'button';
      b.addEventListener('click', fn);
      actions.append(b);
    };
    button('Print both pages', true, () => printWith(null));
    button('Print your plan only', false, () => printWith('print-plan-only'));
    button('Print their page only', false, () => printWith('print-view-only'));
    button('Edit', false, () => api.goTo('role'));
    button('Start over', false, () => api.restart());
    container.append(remind, actions,
      el('p', 'small no-print', 'Your plan includes what you typed. Keep it private. Their page holds only the questions and the role title. In the print window, choose “Save as PDF” to keep a digital copy, and turn off browser headers and footers for a cleaner page.'));
    const today = new Date();
    container.append(buildPlan(a, api, today));
    const label = el('p', 'eyebrow view-label no-print', 'Page 2, for them');
    container.append(label, buildView(a));
  }

  // "Print what you have so far": the plan page only, with blank lines for what isn't filled in yet
  function printSoFar(answers) {
    const slot = document.getElementById('partial-brief');
    slot.replaceChildren(buildPlan(answers, null, new Date()));
    printWith('print-partial');
  }

  const stageSteps = STAGES.map((name, i) => ({
    id: 'stage-' + i,
    title: name,
    heading: stageLabel(i),
    intro: 'Note what you’ve seen at this stage and what you haven’t seen yet. Nothing here is required.',
    showIf: a => (a.stages || []).includes(String(i)),
    fields: [stageField(i)]
  }));

  const steps = [
    {
      id: 'start',
      title: 'Before you start',
      intro: 'A little prep makes the next 20 minutes easier.',
      nextLabel: 'Start',
      fields: [prepField]
    },
    {
      id: 'role',
      title: 'The role',
      intro: 'Start with the role they have now.',
      fields: [
        { id: 'title', type: 'text', maxlength: 100, optional: true, label: 'Role title',
          placeholder: 'For example, Event Coordinator', hint: 'This goes on your printout.',
          after: 'Leave their name off. Each printed page has a blank line for it.' },
        { id: 'stages', type: 'multi', label: 'Which stages will you look at?',
          hint: 'Use the stages from your matrix, even if you renamed them. Most people look at the stage the person is working in now and the one after it.',
          options: STAGES.map((n, i) => ({ value: String(i), label: stageLabel(i) })),
          error: 'Pick at least one stage to look at.' }
      ]
    },
    ...stageSteps,
    {
      id: 'talk',
      title: 'The conversation',
      intro: 'Plan how you’ll open and what you could offer.',
      fields: [
        { id: 'asks', type: 'multi', optional: true, label: 'What will you ask them first?',
          hint: 'Ask before you share your notes, so you hear their view first.', options: ASKS },
        { id: 'ownAsk', type: 'text', optional: true, maxlength: 200, label: 'Your own question' },
        { id: 'support', type: 'multi', optional: true, label: 'What support could you offer?', options: SUPPORT },
        { id: 'ownSupport', type: 'text', optional: true, maxlength: 200, label: 'Your own idea' },
        { id: 'nextRole', type: 'textarea', optional: true, maxlength: 500, label: 'What do you want to talk about for the next role?',
          hint: 'If a bigger role has come up, what would you ask or explain?',
          placeholder: 'For example, what part of a team lead’s job are you most curious about?' },
        { id: 'check', type: 'choice', label: 'When will you check back?', default: () => 'three',
          options: CHECKS.map(c => ({ value: c.value, label: c.label })) }
      ]
    }
  ];

  function initialAnswers() {
    let id = 1;
    const rows = n => Array.from({ length: n }, () => ({ id: id++, text: '' }));
    const stageNotes = STAGES.map(() => ({ expect: '', seen: rows(START_SEEN), notSeen: rows(START_NOT_SEEN) }));
    return { title: '', stages: [], stageNotes, asks: [], ownAsk: '', support: [], ownSupport: '', nextRole: '', check: '', nextRow: id };
  }
  // Empty rows, the row counter and the default check-back choice don't count as work.
  function normalized(a) {
    return JSON.stringify({ ...a, nextRow: 0, check: '',
      stageNotes: a.stageNotes.map(n => ({ expect: text(n.expect), seen: rowsOf(n.seen), notSeen: rowsOf(n.notSeen) })) });
  }
  const blankState = normalized(initialAnswers());
  const isDirty = a => normalized(a) !== blankState;

  return { steps, initialAnswers, isDirty, renderResult,
    copy: [{ label: 'Copy your plan', done: 'Plan copied.', from: 'article.plan-page' },
      { label: 'Copy their page', done: 'Their page copied.', from: 'article.view-page' }],
    resultTitle: 'Your plan', finishLabel: 'See my plan',
    printSoFar,
    // Exposed for testing.
    STAGES, picked, asksOf, supportOf, checkDate, checkLine, VIEW_QUESTIONS };
})();
