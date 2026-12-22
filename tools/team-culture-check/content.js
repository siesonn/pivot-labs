'use strict';
/*
  Team Culture Check content: the statements, the areas, the snapshot, and the suggestions.
  The step engine is shared: assets/js/guided-planner.js.

  The two lines in the 2 by 2 (safe to speak up, and clear on what good work looks like) come from
  Amy C. Edmondson's research on psychological safety (1999; The Fearless Organization, 2018).
  "Trust in you" draws on Frances Frei and Anne Morriss ("Begin with Trust," 2020). The idea that people
  need the basics first draws on Abraham Maslow (1943). The statements, areas, labels and wording are our own.
  Edmondson's zone names and survey items, and other published team-climate and psychological-safety
  models, are not used.

  Bias Check: statements describe what happens on the team, never a named person; "Not sure" never
  counts against anyone; the same answers always give the same snapshot; the corner text says what teams
  often see, never what this team is; the snapshot ends with questions to ask the team, because it is
  only the leader's view; nothing is stored.

  Scoring (not shown to the person): Most weeks 2, Some weeks 1, Rarely 0. Not sure is left out.
  Every statement is worded so "Most weeks" is the good answer.
  A line's score is the average of its answered statements. A line counts as strong when the average is
  above 1 (exactly 1 is "not yet"). If three or more of a line's six statements are Not sure, the team
  is not placed. All comparisons use whole numbers (sum against count), so there is no rounding.
*/
const TeamCultureCheck = (() => {
  const el = GuidedPlanner.el;
  const text = value => (value || '').trim();

  const lines = {
    safe: { name: 'Safe to speak up' },
    clear: { name: 'Clear on what good work looks like' }
  };

  // The five areas, in tie-break order. Each statement is worded so "Most weeks" is the good answer.
  const areas = [
    { id: 'speaking', name: 'Speaking up', line: 'safe', step: 1,
      statements: [
        { id: 'speakOut', text: 'People raise a concern or disagree out loud, including with me.' },
        { id: 'speakMistake', text: 'When someone makes a mistake, they say so early, and the talk is about fixing it, not blaming.' }
      ],
      tryThis: 'In your next meeting, ask “What are we missing?” and wait. When someone answers, thank them before you respond.',
      ask: ['What’s something you thought about raising but didn’t?', 'What would make it easier to disagree with me?'] },
    { id: 'trust', name: 'Trust in you', line: 'safe', step: 1,
      statements: [
        { id: 'trustNews', text: 'People bring me problems and bad news early, not at the last minute.' },
        { id: 'trustWhy', text: 'I explain the why behind my decisions, and I check how they land for the people affected.' }
      ],
      tryThis: 'Share one decision you made this week and why. Then ask what they’d have wanted to know sooner.',
      ask: ['Is there anything you’d like to hear from me sooner?', 'When I make a call, what would help it make more sense?'] },
    { id: 'lookout', name: 'Looking out for each other', line: 'safe', step: 1,
      statements: [
        { id: 'lookHelp', text: 'People help each other without being asked, even when it’s not their job.' },
        { id: 'lookVoice', text: 'In meetings, newer or quieter people get a real chance to speak, and others build on what they say.' }
      ],
      tryThis: 'In your next meeting, hear from everyone once before the discussion opens up.',
      ask: ['When did someone on the team help you out recently?', 'Is anything making it hard to get a word in?'] },
    { id: 'goal', name: 'Knowing the goal', line: 'clear', step: 2,
      statements: [
        { id: 'goalPriorities', text: 'People know the team’s top priorities right now, and their answers would match.' },
        { id: 'goalGood', text: 'When someone takes on a piece of work, they know what a good result looks like before they start.' },
        { id: 'goalOwner', text: 'It’s clear who owns what, so things don’t fall through the cracks or get done twice.' }
      ],
      tryThis: 'Ask each person to write down the team’s top three priorities, then compare. Where the lists differ is where to start.',
      ask: ['What do you think matters most for us right now?', 'Is there anything you’re working on where you’re not sure what “done” looks like?'] },
    { id: 'follow', name: 'Following through', line: 'clear', step: 2,
      statements: [
        { id: 'followDone', text: 'When people commit to something, it gets done when they said, or they speak up early if it won’t.' },
        { id: 'followProblem', text: 'When a problem keeps coming up, we deal with it head on instead of working around it.' },
        { id: 'followHear', text: 'People hear how their work is going, including specific credit when something goes well.' }
      ],
      tryThis: 'End your next meeting by reading back who’s doing what, and by when.',
      ask: ['Is there a problem we keep working around?', 'How do you find out how your work is going, and is it enough?'] }
  ];
  const statements = areas.flatMap(area => area.statements.map(s => ({ ...s, area: area.id, line: area.line })));
  const areasOn = line => areas.filter(area => area.line === line);

  const answerOptions = [
    { value: 'most', label: 'Most weeks' },
    { value: 'some', label: 'Some weeks' },
    { value: 'rarely', label: 'Rarely' },
    { value: 'unsure', label: 'Not sure' }
  ];
  const pointsFor = { most: 2, some: 1, rarely: 0 };

  // Sum, count of answered statements, and number marked Not sure, for any set of statements.
  function tally(a, list) {
    const t = { sum: 0, count: 0, unsure: 0, size: list.length };
    list.forEach(s => {
      const value = a[s.id];
      if (value in pointsFor) { t.sum += pointsFor[value]; t.count += 1; } else t.unsure += 1;
    });
    return t;
  }
  const lineTally = (a, line) => tally(a, statements.filter(s => s.line === line));
  const areaTally = (a, area) => tally(a, area.statements);
  const average = t => (t.count ? t.sum / t.count : 0);
  // Compare two tallies as fractions without rounding: negative when x is lower than y.
  const compare = (x, y) => x.sum * y.count - y.sum * x.count;

  const isPlaced = (a, line) => lineTally(a, line).unsure < 3;
  const isStrong = (a, line) => { const t = lineTally(a, line); return t.sum > t.count; };

  const corners = {
    openClear: { name: 'Open and clear',
      text: 'People speak up, and they know what good work looks like. That mix helps a team learn and keep getting better. The work now is keeping it that way, especially when things get busy or the team changes.' },
    openNotClear: { name: 'Open, not yet clear',
      text: 'People seem comfortable speaking up, but the bar for the work isn’t clear yet. Teams like this often get along well and still miss deadlines or redo work. Clearer goals and follow-through give that openness somewhere to go.' },
    clearNotOpen: { name: 'Clear, not yet open',
      text: 'People know what’s expected, but they may not feel safe saying when something’s wrong. Teams like this can look on track until a problem shows up late. Making it safer to speak up helps you hear about problems while they’re still small.' },
    neither: { name: 'Not yet open or clear',
      text: 'Speaking up and clarity both have room to grow. That’s a common place to start, especially after a change. Pick one small thing, not everything at once.' }
  };

  // Where the team sits. Null for the corner when either line can't be placed.
  function placement(a) {
    const unplaced = ['safe', 'clear'].filter(line => !isPlaced(a, line));
    if (unplaced.length) return { unplaced, corner: null };
    const safe = isStrong(a, 'safe');
    const clear = isStrong(a, 'clear');
    const corner = safe ? (clear ? corners.openClear : corners.openNotClear) : (clear ? corners.clearNotOpen : corners.neither);
    return { unplaced, corner, safe, clear };
  }

  // Area words: Going well (1.5 or more), Room to grow (0.5 or less), Mixed (between), Not sure yet (all Not sure).
  function areaWord(a, area) {
    const t = areaTally(a, area);
    if (!t.count) return 'Not sure yet';
    if (2 * t.sum >= 3 * t.count) return 'Going well';
    if (2 * t.sum <= t.count) return 'Room to grow';
    return 'Mixed';
  }

  // Where to start. Placed: the lowest-scoring area on the weaker line (a tie between lines goes to the
  // line listed first), ties between areas go to the area listed first, and an area that is all Not sure
  // has no score, so it is skipped. Not placed: the area on an unplaced line with the most Not sure
  // answers, ties to the area listed first.
  function startArea(a) {
    const place = placement(a);
    if (place.unplaced.length) {
      let best = null;
      let most = -1;
      areas.filter(area => place.unplaced.includes(area.line)).forEach(area => {
        const unsure = areaTally(a, area).unsure;
        if (unsure > most) { best = area; most = unsure; }
      });
      return best;
    }
    const weaker = compare(lineTally(a, 'safe'), lineTally(a, 'clear')) <= 0 ? 'safe' : 'clear';
    let best = null;
    let bestTally = null;
    areasOn(weaker).forEach(area => {
      const t = areaTally(a, area);
      if (!t.count) return;
      if (!best || compare(t, bestTally) < 0) { best = area; bestTally = t; }
    });
    return best;
  }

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

  // Fields for a statements step: an area label, then its statements.
  function statementField(s) {
    return { id: s.id, type: 'choice', label: s.text, options: answerOptions,
      error: 'Choose the answer that’s closest.' };
  }
  function areaLabel(area) {
    return { id: 'label-' + area.id, type: 'custom',
      render: container => container.append(el('h3', 'area-label', area.name)) };
  }
  const fieldsFor = step => areas.filter(area => area.step === step)
    .flatMap(area => [areaLabel(area)].concat(area.statements.map(statementField)));

  // The snapshot
  function section(title, level) {
    const s = el('section', 'brief-section');
    const head = el('div', 'brief-section-head');
    head.append(el(level || 'h3', null, title));
    s.append(head);
    return s;
  }
  function pairs(items) {
    const dl = el('dl');
    items.forEach(([term, value]) => {
      if (!value) return;
      dl.append(el('dt', null, term), el('dd', null, value));
    });
    return dl;
  }

  // The 2 by 2: safe to speak up up the side, clear on what good work looks like along the bottom.
  // Drawn in HTML so every word is live text. The dot sits at the scores (0 to 2 on each line),
  // kept a little inside the frame so it never sits on the edge, and off the dividing lines (below). Screen readers hear one sentence;
  // the drawn picture is hidden from them (the corner text repeats it).
  function sitPicture(a, place) {
    const fig = el('figure', 'sit-pic');
    fig.append(el('p', 'visually-hidden', 'Where your team sits, at a glance. ' + place.corner.name + '.'));
    const drawn = el('div', 'sit-drawn');
    drawn.setAttribute('aria-hidden', 'true');
    drawn.append(el('p', 'sit-title', 'Where your team sits, at a glance'));
    const frame = el('div', 'sit-frame');
    const grid = el('div', 'sit-grid');
    [corners.openNotClear, corners.openClear, corners.neither, corners.clearNotOpen].forEach(corner => {
      grid.append(el('span', 'sit-cell' + (corner === place.corner ? ' is-team' : ''), corner.name));
    });
    const dot = el('span', 'sit-dot');
    const across = average(lineTally(a, 'clear')) / 2;
    const up = average(lineTally(a, 'safe')) / 2;
    // Scores at or near the middle would put the dot on a dividing line, so it is moved just far enough
    // into the team's own (shaded) corner to read at a glance. Scores farther out are drawn as they are.
    let left = 6 + across * 88;
    let top = 100 - (12 + up * 76);
    left = place.clear ? Math.max(left, 59) : Math.min(left, 41);
    top = place.safe ? Math.min(top, 39) : Math.max(top, 61);
    dot.style.left = left + '%';
    dot.style.top = top + '%';
    grid.append(dot);
    frame.append(el('span', 'sit-axis', lines.safe.name), grid, el('span', 'sit-x', lines.clear.name));
    drawn.append(frame, el('p', 'sit-caption', 'A picture of the last four weeks, not a grade.'));
    fig.append(drawn);
    return fig;
  }

  function renderResult(container, a, api) {
    const actions = el('div', 'result-actions no-print');
    const print = el('button', 'btn primary', 'Print or save as PDF');
    print.type = 'button';
    print.addEventListener('click', () => window.print());
    const edit = el('button', 'btn', 'Edit my answers');
    edit.type = 'button';
    edit.addEventListener('click', () => api.goTo(0));
    const again = el('button', 'btn', 'Start over');
    again.type = 'button';
    again.addEventListener('click', () => api.restart());
    actions.append(print, edit, again);
    container.append(actions,
      el('p', 'small no-print', 'In the print window, choose “Save as PDF” to keep a digital copy, and turn off browser headers and footers for a cleaner page.'));

    const brief = el('article', 'brief');
    brief.setAttribute('aria-label', 'Team culture snapshot');
    const brand = el('div', 'brief-brand', 'Pivot Labs');
    brand.append(el('span', null, 'Navigating Everyday Leadership'));
    const top = el('div', 'brief-top');
    const titleWrap = el('div');
    const team = text(a.teamName);
    const title = el('h2', 'brief-title', 'Your team culture snapshot' + (team ? ': ' + team : ''));
    titleWrap.append(el('p', 'eyebrow', 'Team Culture Check'), title);
    if (text(a.why)) titleWrap.append(el('p', 'brief-text', 'What made you check in: ' + text(a.why)));
    titleWrap.append(el('p', 'brief-meta', 'This is your view of the last four weeks. Your team may see it differently, and that’s worth finding out.'));
    top.append(titleWrap);
    brief.append(brand, top);

    // Where your team sits
    const place = placement(a);
    const sit = section('Where your team sits');
    sit.classList.add('snap-sit');
    if (place.corner) {
      sit.append(sitPicture(a, place));
      sit.append(el('h4', null, place.corner.name), el('p', null, place.corner.text));
    } else {
      place.unplaced.forEach(line => {
        sit.append(el('p', null, 'You marked a lot of the ' + lines[line].name + ' statements Not sure. That’s worth noticing on its own. It often means you don’t have a clear view of that part of the team yet. The questions for your team below are a good way to get one.'));
      });
    }
    brief.append(sit);

    // Area by area
    const byArea = section('Area by area');
    byArea.classList.add('snap-areas');
    const t = el('table', 'brief-table');
    const thead = el('thead');
    const hr = el('tr');
    ['Area', 'Right now'].forEach(h => { const th = el('th', null, h); th.scope = 'col'; hr.append(th); });
    thead.append(hr);
    const tbody = el('tbody');
    areas.forEach(area => {
      const tr = el('tr');
      const name = el('td', null, area.name);
      name.dataset.label = 'Area';
      const word = el('td', 'snap-now', areaWord(a, area));
      word.dataset.label = 'Right now';
      tr.append(name, word);
      tbody.append(tr);
    });
    t.append(thead, tbody);
    byArea.append(t);
    brief.append(byArea);

    // Where to start
    const start = startArea(a);
    const where = section('Where to start: ' + start.name);
    where.classList.add('snap-start');
    where.append(el('p', null, place.unplaced.length
      ? 'It’s the area you were least sure about, so it’s a good place to learn more.'
      : 'It’s the area with the most room to grow, on the line that needs the most work.'));
    where.append(el('h4', null, 'One thing to try this week'), el('p', null, start.tryThis));
    where.append(el('h4', null, 'Questions to ask your team'),
      el('p', null, 'Ask these in a team meeting or one-on-one. Then listen more than you talk, and thank people for what they tell you, even when it’s hard to hear.'));
    const ul = el('ul');
    start.ask.forEach(q => ul.append(el('li', null, q)));
    where.append(ul);
    brief.append(where);

    // Look again
    const when = longDate(a.again);
    if (when) {
      const lookAgain = el('section', 'brief-section snap-again');
      lookAgain.append(el('p', null, 'Check again on ' + when + '. Run this check again and see what’s moved.'));
      brief.append(lookAgain);
    }
    container.append(brief);
  }

  const steps = [
    {
      id: 'before',
      title: 'Before you start',
      intro: 'Think about the last four weeks with this team. Answer for what you’ve actually seen, not what you hope is true. If you’re not sure, that’s an answer too.',
      nextLabel: 'Continue',
      fields: [
        { id: 'teamName', type: 'text', maxlength: 60, optional: true, label: 'Team name',
          hint: 'For example, Client support team. Only shows on your printout.' },
        { id: 'why', type: 'textarea', maxlength: 300, optional: true, label: 'What made you want to check in?',
          hint: 'For example, Our last two projects ran late and no one flagged it early. A sentence or two is plenty. It prints at the top of your snapshot.' }
      ]
    },
    {
      id: 'safe',
      title: 'Safe to speak up',
      intro: 'Over the last four weeks, how often did you see this?',
      nextLabel: 'Continue',
      fields: fieldsFor(1)
    },
    {
      id: 'clear',
      title: 'Clear on what good work looks like',
      intro: 'Over the last four weeks, how often did you see this?',
      nextLabel: 'Continue',
      fields: fieldsFor(2)
    },
    {
      id: 'again',
      title: 'Pick a date to check again',
      intro: 'How a team feels doesn’t change overnight. Pick a date to run this check again, after you’ve tried something and talked with your team.',
      fields: [
        { id: 'again', type: 'date', optional: true, label: 'Check again on',
          hint: 'Four to six weeks gives a change time to show. Change the date if you’d like.', default: () => inFourWeeks() }
      ]
    }
  ];

  function initialAnswers() {
    const a = { teamName: '', why: '', again: '' };
    statements.forEach(s => { a[s.id] = ''; });
    return a;
  }
  // The filled-in date doesn't count as work.
  function normalized(a) {
    const copy = { ...a };
    if (copy.again === inFourWeeks()) copy.again = '';
    return JSON.stringify(copy);
  }
  const blank = normalized(initialAnswers());
  const isDirty = a => normalized(a) !== blank;

  return { steps, initialAnswers, isDirty, renderResult,
    copy: [{ label: 'Copy snapshot', done: 'Snapshot copied.' }],
    resultTitle: 'Your snapshot', finishLabel: 'See my snapshot',
    // Exposed for testing.
    areas, statements, placement, areaWord, startArea, lineTally, areaTally };
})();
