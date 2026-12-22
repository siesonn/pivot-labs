'use strict';
/*
  Role Fit Reflection content: about your role, the twelve lines in three parts, and the one-page result.
  The step engine is shared: assets/js/guided-planner.js.

  The three parts (knowing the work, wanting the work, room to do it) follow an idea Gino Wickman
  describes in Traction (2012) and teaches through EOS Worldwide. GWC and EOS are marks of EOS Worldwide.
  Credit is in About this tool only (owner's call, December 12, 2026). Never use "GWC", "Get it, want it,
  capacity", "right seat", "wrong seat" or "People Analyzer" on the page. The slide's "one no means the
  wrong seat" rule is left out on purpose: this is a reflection, not a verdict.

  Bias Check: your own role only, never anyone else's. The lines describe the last few months, not traits.
  There is no score, count, number, type, fit verdict, or stay-or-go advice. The three parts always show in
  the same order and are never ranked or colored by the answers. "Sometimes" and "Not really" show the same
  way on the result. A crunch, a big change, being short on people, life outside work and a new role are
  named as context. The role title is optional and only shows on the page and the printout. The same
  answers always give the same result.
*/
const RoleFitReflection = (() => {
  const el = GuidedPlanner.el;

  const tools = {
    roleClarity: { name: 'Role Clarity Builder', href: '../role-clarity-builder/index.html' },
    ninetyDay: { name: '90-Day Leader Plan', href: '../90-day-leader-plan/index.html' },
    emotion: { name: 'Emotion Wheel', href: '../emotion-wheel/index.html' },
    devOptions: { name: 'Development Options Finder', href: '../development-options-finder/index.html?for=me' },
    timeAudit: { name: 'Strategic Time Audit', href: '../strategic-time-audit/index.html' },
    delegation: { name: 'Delegation Planner', href: '../delegation-planner/index.html' }
  };

  const tenures = [
    { value: 'new', label: 'Less than 3 months',
      line: 'In your first few months, a lot feels unclear. That’s normal. Look again in a few months.' },
    { value: 'year', label: '3 to 12 months' },
    { value: 'few', label: '1 to 3 years' },
    { value: 'long', label: 'More than 3 years' }
  ];

  // What's going on right now. Each choice adds a line to "Keep in mind".
  const contexts = [
    { value: 'crunch', label: 'A deadline or crunch',
      line: 'In a crunch, almost any role feels like too much. Look again once it eases.' },
    { value: 'change', label: 'A big change at work',
      line: 'After a big change, a role can feel new again. Give it some time before you decide anything.' },
    { value: 'short', label: 'We’re short on people',
      line: 'When you’re short on people, you’re doing more than your role. Notice which work is really yours and which you’re covering.' },
    { value: 'life', label: 'Life outside work is asking a lot',
      line: 'When life outside work asks a lot, everything at work feels heavier too. That’s worth noticing on its own.' },
    { value: 'none', label: 'Nothing unusual' }
  ];

  const answers3 = [
    { value: 'yes', label: 'Mostly true' },
    { value: 'some', label: 'Sometimes' },
    { value: 'no', label: 'Not really' }
  ];

  // The three parts, always in this order. Four lines each.
  const parts = [
    { id: 'know', step: 1, name: 'Knowing the work', title: 'Knowing the work',
      heading: 'Do you know what this role asks?',
      lines: [
        { id: 'l1', text: 'I could explain what this role is really for in a sentence or two.' },
        { id: 'l2', text: 'I know what good work looks like here without having to ask.' },
        { id: 'l3', text: 'I can see how my work connects to the bigger picture.' },
        { id: 'l4', text: 'When things shift, I can adjust without waiting to be told how.' }
      ],
      questions: ['What do you think this role is really for?',
        'Would your manager describe it the same way?',
        'Where do you most often wait to be told what to do?'],
      tryThis: 'Ask your manager, “What does great look like in this role over the next three months?” Write down what you hear.',
      tools: ['roleClarity', 'ninetyDay'] },
    { id: 'want', step: 2, name: 'Wanting the work', title: 'Wanting the work',
      heading: 'Do you want this work?',
      lines: [
        { id: 'l5', text: 'Most weeks, I look forward to at least part of the work.' },
        { id: 'l6', text: 'I’d still want this work if the title went away.' },
        { id: 'l7', text: 'I take on problems in my area without being asked.' },
        { id: 'l8', text: 'If I were choosing today, I’d pick this role again.' }
      ],
      questions: ['Which parts of the work give you energy?',
        'Which parts drain it?',
        'What drew you to this role in the first place?'],
      tryThis: 'For one week, jot down the moments that flew by and the ones that dragged. Look for a pattern.',
      tools: ['emotion', 'devOptions'] },
    { id: 'room', step: 3, name: 'Room to do it', title: 'Room to do it',
      heading: 'Do you have room to do it?',
      lines: [
        { id: 'l9', text: 'I have enough time in my week for what this role asks.' },
        { id: 'l10', text: 'I have the skills this role needs, or a clear way to build them.' },
        { id: 'l11', text: 'Most weeks, the pressure feels manageable.' },
        { id: 'l12', text: 'Important things aren’t slipping through the cracks.' }
      ],
      questions: ['When the role feels like too much, what’s short: time, skills, or energy?',
        'What’s one thing you could stop, shrink, or hand off?',
        'Which skill would make the biggest difference if it grew?'],
      tryThis: 'Look at last week and circle what only you could have done. Pick one other thing someone else could take on.',
      tools: ['timeAudit', 'delegation'] }
  ];
  const allLines = parts.flatMap(p => p.lines);

  const working = (a, part) => part.lines.filter(l => a[l.id] === 'yes');
  const closer = (a, part) => part.lines.filter(l => a[l.id] === 'some' || a[l.id] === 'no');
  const keepLines = a => {
    const out = [];
    const t = tenures.find(x => x.value === a.tenure);
    if (t && t.line) out.push(t.line);
    contexts.forEach(c => { if (c.line && (a.context || []).includes(c.value)) out.push(c.line); });
    return out;
  };
  const heavy = a => a.l11 === 'no';

  // Look again in three months, as a date field value (YYYY-MM-DD).
  function inThreeMonths() {
    const d = new Date();
    d.setMonth(d.getMonth() + 3);
    const pad = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function longDate(value) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
    if (!m) return '';
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
      .toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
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
    const head = el('div', 'result-head no-print');
    head.append(el('p', 'eyebrow', 'How it fits'), el('h2', null, 'How your role fits right now'),
      el('p', null, 'Here’s what’s working, what’s worth a closer look, and one small thing to try. It’s not a score. Use Edit to change an answer, then copy it, print it or save it as a PDF.'));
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
    brief.setAttribute('aria-label', 'How my role fits right now');
    const brand = el('div', 'brief-brand', 'Pivot Labs');
    brand.append(el('span', null, 'Navigating Everyday Leadership'));
    const top = el('div', 'brief-top');
    const titleWrap = el('div');
    const role = (a.role || '').trim();
    titleWrap.append(el('p', 'eyebrow', 'Role Fit Reflection'), el('h3', 'brief-title', 'How my role fits right now'),
      el('p', 'brief-meta', (role ? 'My role: ' + role + '. ' : '') + 'Made ' + today + '.'),
      el('p', 'brief-meta fit-snapshot', 'This is a snapshot, not a verdict. A rough stretch can make a good role feel wrong.'));
    top.append(titleWrap);
    brief.append(brand, top);

    parts.forEach(part => {
      const s = section(part.name, part.step, api, part.name.toLowerCase(), 'fit-part');
      const dl = el('dl');
      const pair = (term, ...value) => {
        const dd = el('dd');
        dd.append(...value);
        dl.append(el('dt', null, term), dd);
      };
      const good = working(a, part);
      const look = closer(a, part);
      if (good.length) pair('What’s working', list(good.map(l => l.text)));
      if (look.length) pair('Worth a closer look', list(look.map(l => l.text)));
      if (!look.length) {
        s.append(dl, el('p', 'fit-well', 'This part fits well right now. Notice what’s helping so you can keep it.'));
      } else {
        pair('Questions to ask yourself', list(part.questions));
        pair('One thing to try', part.tryThis);
        pair('Tools that can help', document.createTextNode('The '), toolLink(part.tools[0]),
          document.createTextNode(' or the '), toolLink(part.tools[1]), document.createTextNode('.'));
        s.append(dl);
      }
      brief.append(s);
    });

    const keep = keepLines(a);
    if (keep.length) {
      const s = section('Keep in mind', 0, api, 'your role and what’s going on', 'fit-keep');
      s.append(list(keep));
      brief.append(s);
    }

    const talk = section('Talk it through', null, api, '', 'fit-talk');
    const dl = el('dl');
    const pair = (term, value) => { dl.append(el('dt', null, term), el('dd', null, value)); };
    if (heavy(a)) pair('Look after yourself', 'If work has felt heavy for a while, talk with someone you trust or a professional.');
    const date = longDate(a.again);
    if (date) pair('I’ll look at this again', date);
    talk.append(el('p', 'fit-talk-line', 'Who could you talk this over with? A manager, a mentor, or someone in a similar role can help you see it more clearly. If you’re wondering about a change, that’s a normal thing to talk about.'));
    if (dl.children.length) talk.append(dl);
    brief.append(talk);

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
    foot.append(el('p', null, 'This is a starting point for my own thinking, not a score or a verdict.'));
    foot.append(el('p', null, 'Made with the Pivot Labs Role Fit Reflection tool · ' + today));
    end.append(foot);
    brief.append(end);
    container.append(brief);
  }

  const partStep = (part, extra) => ({
    id: part.id,
    title: part.title,
    heading: part.heading,
    intro: 'Think about the last few months. Respond to each line.',
    fields: part.lines.map(l => ({ id: l.id, type: 'choice', label: l.text, options: answers3,
      error: 'Pick an answer for this line.' })).concat(extra || [])
  });

  const steps = [
    {
      id: 'role',
      title: 'Your role',
      heading: 'About your role',
      intro: 'First, a few quick questions. A busy stretch can change how a role feels.',
      fields: [
        { id: 'role', type: 'text', optional: true, maxlength: 60, label: 'What’s your role?',
          hint: 'Just a title is fine. It only shows on this page and your printout.' },
        { id: 'tenure', type: 'choice', optional: true, label: 'How long have you been in it?',
          options: tenures.map(t => ({ value: t.value, label: t.label })),
          note: a => { const t = tenures.find(x => x.value === a.tenure); return t && t.line ? t.line : ''; } },
        { id: 'context', type: 'multi', optional: true, label: 'Is anything unusual going on right now?', hint: 'Choose any that fit, or skip it.',
          options: contexts.map(c => ({ value: c.value, label: c.label })),
          note: a => contexts.filter(c => c.line && (a.context || []).includes(c.value)).map(c => c.line).join(' ') }
      ]
    },
    partStep(parts[0]),
    partStep(parts[1]),
    Object.assign(partStep(parts[2], [
      { id: 'again', type: 'date', optional: true, label: 'When will you look at this again?',
        hint: 'We’ve filled in a date three months from today. Change it, or clear it if you’d rather not set one.', default: () => inThreeMonths() }
    ]), { nextLabel: 'See how it fits' })
  ];

  function initialAnswers() {
    const a = { role: '', tenure: '', context: [], again: '' };
    allLines.forEach(l => { a[l.id] = ''; });
    return a;
  }
  // The filled-in date doesn’t count as work.
  function normalized(a) {
    const copy = { ...a };
    if (copy.again === inThreeMonths()) copy.again = '';
    return JSON.stringify(copy);
  }
  const blank = normalized(initialAnswers());
  const isDirty = a => normalized(a) !== blank;

  return { steps, initialAnswers, isDirty, renderResult,
    copy: [{ label: 'Copy result', done: 'Result copied.' }],
    resultTitle: 'How it fits', finishLabel: 'See how it fits',
    // Exposed for testing.
    parts, tenures, contexts, working, closer, keepLines };
})();
