'use strict';
/*
  Where to Grow Next content: what’s going on right now, the fourteen lines, the seven places to grow,
  and the one-page result. The step engine is shared: assets/js/guided-planner.js.

  The seven places to grow match the groups on the All Tools page, so each one points to tools the
  site already has. The questions and suggestions are common practice. Cicely Simpson’s infographic
  "The 6 Leadership Gaps, And How To Close Them" was inspiration only: its gaps, gap names, layout and
  "Which gap is yours?" are not used, and it is not credited (owner’s call, December 12, 2026).

  Bias Check: about the person using it only, never their team. The lines describe things that happened
  in the last month, not traits. There is no score, count, number or type. Places are never sorted by how
  many lines were ticked: they keep the order below, split only into "where you ticked something" and the
  rest. A busy stretch counts as context. Ticking nothing is fine. The same answers always give the same result.
*/
const WhereToGrowNext = (() => {
  const el = GuidedPlanner.el;

  const tools = {
    eisenhower: { name: 'Eisenhower Matrix', href: '../eisenhower-matrix/index.html' },
    timeAudit: { name: 'Strategic Time Audit', href: '../strategic-time-audit/index.html' },
    delegation: { name: 'Delegation Planner', href: '../delegation-planner/index.html' },
    roleClarity: { name: 'Role Clarity Builder', href: '../role-clarity-builder/index.html' },
    feedback: { name: 'Feedback Conversation Planner', href: '../feedback-conversation-planner/index.html' },
    receiving: { name: 'Receiving Feedback Reflection', href: '../receiving-feedback-reflection/index.html' },
    devOptions: { name: 'Development Options Finder', href: '../development-options-finder/index.html?for=me' },
    coaching: { name: 'Coaching Approach Picker', href: '../coaching-approach-picker/index.html' },
    reengage: { name: 'Re-engagement Planner', href: '../re-engagement-planner/index.html' },
    rootCause: { name: 'Root Cause Finder', href: '../root-cause-finder/index.html' },
    stakeholder: { name: 'Stakeholder Map', href: '../stakeholder-map/index.html' },
    culture: { name: 'Team Culture Check', href: '../team-culture-check/index.html' },
    ninetyDay: { name: '90-Day Leader Plan', href: '../90-day-leader-plan/index.html' },
    onboarding: { name: 'Onboarding Plan Builder', href: '../onboarding-plan-builder/index.html' },
    emotion: { name: 'Emotion Wheel', href: '../emotion-wheel/index.html' },
    johari: { name: 'Johari Window', href: '../johari-window/index.html' }
  };

  // Step 1: what’s going on right now. Each choice adds a line to "Keep in mind".
  const contexts = [
    { value: 'crunch', label: 'A deadline or crunch',
      line: 'In a crunch, some things slide. That’s normal. Look again once it eases.' },
    { value: 'new', label: 'I’m new to this role',
      line: 'When you’re new, a lot will feel unfinished. Start with what matters most in your first few months.', tool: 'ninetyDay' },
    { value: 'change', label: 'My team is going through a change',
      line: 'Change stretches everyone, you included. Notice what’s new since the change and what was true before it.' },
    { value: 'short', label: 'We’re short on people',
      line: 'When you’re short on people, you’ll cover gaps yourself. Note what you’d hand back once you’re fully staffed.' },
    { value: 'none', label: 'Nothing unusual' }
  ];

  // The fourteen lines, in the order they are shown (mixed on purpose, with no place labels on screen).
  const signs = [
    { id: 's1', place: 'time', text: 'Most of my week went to what was due that week.' },
    { id: 's2', place: 'roles', text: 'People checked with me on things they could have decided.' },
    { id: 's3', place: 'talk', text: 'I put off a conversation I knew I needed to have.' },
    { id: 's4', place: 'people', text: 'I haven’t talked with someone on my team about how they want to grow.' },
    { id: 's5', place: 'decide', text: 'The same problem came back after we thought it was fixed.' },
    { id: 's6', place: 'change', text: 'Something changed on my team, and I’m not sure everyone’s on board.' },
    { id: 's7', place: 'self', text: 'Work has been weighing on me more days than not.' },
    { id: 's8', place: 'time', text: 'Something important kept getting pushed to next week.' },
    { id: 's9', place: 'roles', text: 'Someone wasn’t sure who owned a piece of work.' },
    { id: 's10', place: 'talk', text: 'I got feedback and haven’t decided what to do with it.' },
    { id: 's11', place: 'people', text: 'Someone on my team seems less engaged than they used to be.' },
    { id: 's12', place: 'decide', text: 'I made a decision and later found out someone it affected wasn’t asked.' },
    { id: 's13', place: 'change', text: 'Someone new joined, or will soon, and I haven’t planned their first weeks.' },
    { id: 's14', place: 'self', text: 'I’m not sure how others see the way I lead.' }
  ];

  // The seven places, in All Tools order. This order never changes with the answers.
  // toolsFor(ticked) gives the one or two tools, with a swap when a particular line was ticked.
  const places = [
    { id: 'time', name: 'Your time', line: 'Making room for what matters, not just what’s due.',
      questions: ['What’s one thing that matters a lot but never feels urgent?',
        'If someone read your calendar from last week, what would they think you care about?',
        'What could you stop, shrink, or hand off?'],
      tryThis: 'Block 30 minutes this week for the thing that keeps getting pushed. Protect it like a meeting.',
      toolsFor: () => ['eisenhower', 'timeAudit'] },
    { id: 'roles', name: 'Roles and handoffs', line: 'Who owns what, and who decides.',
      questions: ['Which decisions come to you that someone else could make?',
        'Where is it unclear who owns the work?',
        'What would help you trust someone else to handle it?'],
      tryThis: 'Next time someone checks with you, ask “What would you do?” before you answer.',
      toolsFor: () => ['delegation', 'roleClarity'] },
    { id: 'talk', name: 'Conversations', line: 'Saying what needs saying, and hearing what others need to tell you.',
      questions: ['Which conversation have you been putting off, and what’s it costing you to wait?',
        'What’s the one thing you need them to hear?',
        'What feedback have you heard more than once?'],
      tryThis: 'Put the conversation on the calendar this week, even if it’s 15 minutes.',
      toolsFor: t => (t.includes('s10') ? ['receiving', 'feedback'] : ['feedback', 'receiving']) },
    { id: 'people', name: 'Growing your people', line: 'Helping each person grow and stay engaged.',
      questions: ['When did you last ask someone what they want to get better at?',
        'Who would you most like to see grow this year?',
        'Who’s gone quiet, and what might have changed for them?'],
      tryThis: 'Ask one person, “What’s something you’d like to get better at this year?” Then just listen.',
      toolsFor: t => ['devOptions', t.includes('s11') ? 'reengage' : 'coaching'] },
    { id: 'decide', name: 'Deciding and solving', line: 'Fixing what’s really behind a problem, and bringing the right people in.',
      questions: ['What problem keeps coming back, and what’s underneath it?',
        'Who will your next big decision affect, and have they had a say?',
        'How will you make the decision, and who needs to know how you made it?'],
      tryThis: 'Before your next decision, list who it affects and ask one of them for their view.',
      toolsFor: () => ['rootCause', 'stakeholder'] },
    { id: 'change', name: 'Leading through change', line: 'Helping people through what’s new.',
      questions: ['What does your team need to hear from you about what’s changing?',
        'Who might be unsure but not saying so, and how would you find out?',
        'What’s one thing that should stay the same?'],
      tryThis: 'Ask your team, “What’s still unclear about what’s changing?” Write down what you hear.',
      toolsFor: t => ['culture', t.includes('s13') ? 'onboarding' : 'ninetyDay'] },
    { id: 'self', name: 'Yourself', line: 'How you’re doing, and how you come across.',
      questions: ['What’s been taking the most out of you lately?',
        'When were you at your best this month, and what was different?',
        'What might others see in how you lead that you don’t?'],
      tryThis: 'Ask one person you trust, “What’s one thing I do that helps, and one thing I could do differently?”',
      toolsFor: () => ['emotion', 'johari'],
      extra: 'If it’s more than a rough stretch, talk with someone you trust or a professional.' }
  ];
  const placeById = id => places.find(p => p.id === id);

  const ticked = a => a.signs || [];
  const tickedIn = (a, place) => signs.filter(s => s.place === place.id && ticked(a).includes(s.id));
  const tickedPlaces = a => places.filter(p => tickedIn(a, p).length);
  const otherPlaces = a => places.filter(p => !tickedIn(a, p).length);
  const contextLines = a => contexts.filter(c => c.line && (a.context || []).includes(c.value));

  // Look again in four weeks, as a date field value (YYYY-MM-DD).
  function inFourWeeks() {
    const d = new Date();
    d.setDate(d.getDate() + 28);
    const pad = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function longDate(value) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
    if (!m) return '';
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
      .toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
  }

  // Step 3: the seven places as radio cards in two groups. Cards in the first group list the lines
  // ticked there. Neither group is sorted by how many lines were ticked.
  function placePicker(container, api) {
    const a = api.answers;
    const set = el('fieldset');
    set.append(el('legend', null, 'Where do you want to grow first?'));
    const hint = el('p', 'hint', 'Pick the one that matters most to you right now. You can come back for the others.');
    hint.id = 'hint-focus';
    set.append(hint);
    const err = api.errorSlot('err-focus');
    let index = 0;
    function group(title, list) {
      if (!list.length) return;
      set.append(el('p', 'place-group', title));
      const opts = el('div', 'guide-options place-options');
      list.forEach(p => {
        const lab = el('label');
        const input = el('input');
        input.type = 'radio';
        input.name = 'focus';
        input.value = p.id;
        input.id = 'focus-' + index++;
        input.checked = a.focus === p.id;
        const body = el('span', 'place-body');
        body.append(el('strong', 'place-name', p.name), el('span', 'place-line', p.line));
        const mine = tickedIn(a, p);
        if (mine.length) {
          const ul = el('ul', 'place-ticked');
          mine.forEach(s => ul.append(el('li', null, s.text)));
          body.append(el('span', 'visually-hidden', 'You ticked: '), ul);
        }
        input.addEventListener('change', () => {
          err.hidden = true;
          set.querySelectorAll('[aria-invalid]').forEach(n => n.removeAttribute('aria-invalid'));
          api.set('focus', p.id);
        });
        lab.append(input, body);
        opts.append(lab);
      });
      set.append(opts);
    }
    const mine = tickedPlaces(a);
    if (mine.length) {
      group('Where you ticked something', mine);
      group('Other places', otherPlaces(a));
    } else {
      group('Pick any place', places);
    }
    set.append(err);
    set.setAttribute('aria-describedby', 'hint-focus err-focus');
    container.append(set);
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
  function list(items, cls) {
    const ul = el('ul', cls);
    items.forEach(item => {
      const li = el('li');
      if (typeof item === 'string') li.textContent = item; else li.append(...item);
      ul.append(li);
    });
    return ul;
  }
  function toolLink(key) {
    const t = tools[key];
    const link = el('a', null, t.name);
    link.href = t.href;
    return link;
  }

  function renderResult(container, a, api) {
    const place = placeById(a.focus) || places[0];
    const head = el('div', 'result-head no-print');
    head.append(el('p', 'eyebrow', 'Your focus'), el('h2', null, 'Your focus for the next month'),
      el('p', null, 'Questions to sit with and one small thing to try. It’s not a score. Use Edit to change an answer, then copy it, print it or save it as a PDF.'));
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

    const today = new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
    const brief = el('article', 'brief');
    brief.setAttribute('aria-label', 'Your focus for the next month');
    const brand = el('div', 'brief-brand', 'Pivot Labs');
    brand.append(el('span', null, 'Navigating Everyday Leadership'));
    const top = el('div', 'brief-top');
    const titleWrap = el('div');
    titleWrap.append(el('p', 'eyebrow', 'Where to Grow Next'), el('h3', 'brief-title', 'My focus for the next month: ' + place.name),
      el('p', 'brief-meta', place.line + ' Made ' + today + '.'));
    top.append(titleWrap);
    brief.append(brand, top);

    const noticed = section('What I noticed', 1, api, 'what’s been true lately', 'grow-noticed');
    const mine = tickedIn(a, place);
    if (mine.length) noticed.append(list(mine.map(s => s.text)));
    else noticed.append(el('p', null, 'You picked this without ticking anything here. That counts. You know your work best.'));
    brief.append(noticed);

    const qs = section('Questions to sit with', null, api, '', 'grow-questions');
    qs.append(list(place.questions));
    brief.append(qs);

    const plan = section('This week', 2, api, 'your focus and date', 'grow-plan');
    const dl = el('dl');
    const pair = (term, ...value) => {
      const dd = el('dd');
      dd.append(...value);
      dl.append(el('dt', null, term), dd);
    };
    pair('One thing to try', place.tryThis);
    const keys = place.toolsFor(ticked(a));
    const links = [];
    keys.forEach((k, i) => {
      if (i) links.push(document.createTextNode(i === keys.length - 1 ? ' or the ' : ', the '));
      links.push(toolLink(k));
    });
    pair(keys.length > 1 ? 'Tools that can help' : 'A tool that can help', document.createTextNode('The '), ...links, document.createTextNode('.'));
    pair('Who could help', 'Who sees this part of your work up close? Ask them: “What’s one thing I could do differently here?”');
    if (place.extra) pair('Look after yourself', place.extra);
    const date = longDate(a.again);
    if (date) pair('I’ll look at this again', date);
    plan.append(dl);
    brief.append(plan);

    const keep = [];
    contextLines(a).forEach(c => {
      if (c.tool) keep.push([document.createTextNode(c.line + ' The '), toolLink(c.tool), document.createTextNode(' can help you plan those first months.')]);
      else keep.push(c.line);
    });
    if (keep.length) {
      const s = section('Keep in mind', 0, api, 'what’s going on right now', 'grow-keep');
      s.append(list(keep));
      brief.append(s);
    }

    const also = tickedPlaces(a).filter(p => p !== place);
    if (also.length) {
      const s = section('Also on my list, for later', null, api, '', 'grow-also');
      s.append(list(also.map(p => [el('strong', null, p.name + ': '), document.createTextNode(p.questions[0])])));
      brief.append(s);
    }

    const notes = el('section', 'brief-section');
    notes.append(el('h3', null, 'Notes'));
    notes.append(el('p', 'small no-print', 'Space to write on the printout.'));
    const lines = el('div', 'brief-lines');
    lines.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 3; i++) lines.append(el('div'));
    notes.append(lines);
    // Notes and the footer stay together on paper, so the footer never prints alone.
    const end = el('div', 'brief-end');
    end.append(notes);
    const foot = el('footer', 'brief-foot');
    foot.append(el('p', null, 'One place to grow, picked by you. It’s a starting point for your own thinking, not a score or a review.'));
    foot.append(el('p', null, 'Made with the Pivot Labs Where to Grow Next tool · ' + today));
    end.append(foot);
    brief.append(end);
    container.append(brief);
  }

  const steps = [
    {
      id: 'now',
      title: 'Right now',
      intro: 'First, a quick question about what’s going on. A busy stretch changes what a normal month looks like.',
      fields: [
        { id: 'context', type: 'multi', optional: true, label: 'Is anything unusual going on right now?', hint: 'Choose any that fit, or skip it.',
          options: contexts.map(c => ({ value: c.value, label: c.label })),
          note: a => contextLines(a).map(c => c.line).join(' ') }
      ]
    },
    {
      id: 'lately',
      title: 'What’s been true lately',
      heading: 'What’s been true lately?',
      intro: 'Think about the last month. Tick any that fit. Go by what’s happened, not how you see yourself. It’s fine to tick none.',
      fields: [
        { id: 'signs', type: 'multi', optional: true, label: 'In the last month…', hint: 'Choose any that fit.',
          options: signs.map(s => ({ value: s.id, label: s.text })) }
      ]
    },
    {
      id: 'pick',
      title: 'Pick one place to grow',
      nextLabel: 'See my focus',
      intro: a => (tickedPlaces(a).length
        ? 'Places where you ticked something are listed first. You can pick any of the seven.'
        : 'You didn’t tick anything, and that’s fine. Pick the place you’d most like to grow.'),
      fields: [
        { id: 'focus', type: 'custom', render: placePicker,
          validate: a => (a.focus ? [] : [{ errorId: 'err-focus', focusId: 'focus-0', message: 'Pick one place to grow.' }]) },
        { id: 'again', type: 'date', optional: true, label: 'When will you look at this again?',
          hint: 'We’ve filled in a date four weeks from today. Change it, or clear it if you’d rather not set one.', default: () => inFourWeeks() }
      ]
    }
  ];

  function initialAnswers() {
    return { context: [], signs: [], focus: '', again: '' };
  }
  // The filled-in date doesn’t count as work.
  function normalized(a) {
    const copy = { ...a };
    if (copy.again === inFourWeeks()) copy.again = '';
    return JSON.stringify(copy);
  }
  const blank = normalized(initialAnswers());
  const isDirty = a => normalized(a) !== blank;

  return { steps, initialAnswers, isDirty, renderResult,
    copy: [{ label: 'Copy result', done: 'Result copied.' }],
    resultTitle: 'Your focus', finishLabel: 'See my focus',
    // Exposed for testing.
    places, signs, contexts, tickedIn, tickedPlaces, otherPlaces };
})();
