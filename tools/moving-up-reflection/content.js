'use strict';
/*
  Moving Up Reflection content: the next step, six want-it lines, what you've shown, the talk, and two printed pages.
  The step engine is shared: assets/js/guided-planner.js.

  The person's own side of the Readiness Conversation Planner (owner's design, December 14, 2026, seven cards;
  plan: builds/moving-up-reflection/plan.md in the project files). Its talk page is built to sit beside that
  planner's "Your view" page.

  Bias Check: your own next step only. Lines describe what you'd want and have done, never traits. There is no
  score, count, readiness verdict, or "go for it / don't" advice. "Partly" and "Not really" show the same way on
  the result. The talk page never shows anything from the want-it step, so private doubts stay private. No names
  are typed: "Who will you talk with?" asks for a role, and the talk page has a blank Name line to write by hand.
  The same answers always give the same result. Nothing is stored.

  Credits (About this tool only): Hill (2003) for the want-it lines; Benson, Li and Shue (2019) for the note that
  being good at your current job isn't the same as being ready for the next one. The rest is common practice.
  Avoid "promotion," READY TO LEAD and READINESS TO LEAD in names and headings.
*/
const MovingUpReflection = (() => {
  const { el } = GuidedPlanner;
  const text = v => String(v == null ? '' : v).trim();
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

  const MAX_ROWS = 5;
  const START_ROWS = 2;

  const tools = {
    roleFit: { name: 'Role Fit Reflection', href: '../role-fit-reflection/index.html' },
    growNext: { name: 'Where to Grow Next', href: '../where-to-grow-next/index.html' },
    matrix: { name: 'Readiness Matrix Builder', href: '../readiness-matrix-builder/index.html' }
  };

  // What brought it up. Each choice picks the starting talk questions and the "Why I'm here" line.
  const reasons = [
    { value: 'opened', label: 'A role opened up.', why: 'A role opened up, and I’d like to talk about it.' },
    { value: 'suggested', label: 'Someone suggested it to me.', why: 'You suggested it, and I’d like to talk it through.' },
    { value: 'thinking', label: 'I’ve been thinking about it on my own.', why: 'I’ve been thinking about my next step, and I’d like your view.' },
    { value: 'unsure', label: 'I’m not sure yet.', why: 'I’m thinking about what’s next, and I’d like your view.' }
  ];

  const answers3 = [
    { value: 'yes', label: 'Sounds like me' },
    { value: 'partly', label: 'Partly' },
    { value: 'no', label: 'Not really' }
  ];

  // The six want-it lines, each with one question to sit with when it's Partly or Not really.
  const wantLines = [
    { id: 'want1', short: 'What draws you to it', text: 'I can say what draws me to this step, beyond the title.',
      ask: 'What would still pull you toward this step if the title went away?' },
    { id: 'want2', short: 'Less hands-on work', text: 'I’m OK spending less time on the hands-on work I’m good at now.',
      ask: 'Which parts of your hands-on work would you miss most? Could you keep a little of it?' },
    { id: 'want3', short: 'Helping others do their best', text: 'Helping other people do their best work sounds like a good use of my week.',
      ask: 'When you’ve helped someone else get better at something, how did that feel?' },
    { id: 'want4', short: 'Harder calls and conversations', text: 'I’m up for the harder calls and conversations a bigger role brings.',
      ask: 'Think of a hard call someone above you made lately. Would you want to be the one making it?' },
    { id: 'want5', short: 'Knowing what it’s really like', text: 'I’ve talked with someone in a role like that about what it’s really like.',
      ask: 'Who’s in a role like this that you could buy a coffee and ask what it’s really like?' },
    { id: 'want6', short: 'Wanting it without the title', text: 'I’d still want this work if it came with no new title.',
      ask: 'If this step came with no new title, would you still want the work? What does that tell you?' }
  ];

  // Talk questions. "start" lists the step 1 answers that pick a question before the person sees the list.
  const ASKS = [
    { value: 'show', label: 'What would someone need to show to be ready for this role?', start: ['opened', 'thinking'] },
    { value: 'why', label: 'What made you think of me for this?', start: ['suggested'] },
    { value: 'timeline', label: 'What’s the timeline, and how will the decision be made?', start: ['opened'] },
    { value: 'grow', label: 'Where do you see me growing over the next six months?', start: ['thinking', 'unsure'] },
    { value: 'stretch', label: 'What’s one thing I could take on now to stretch toward it?', start: ['suggested', 'thinking', 'unsure'] },
    { value: 'support', label: 'What support could I get along the way?', start: ['opened', 'suggested'] },
    { value: 'who', label: 'Who else should I talk with about what this role is really like?', start: ['unsure'] },
    { value: 'when', label: 'If now isn’t the right time, what would make it the right time?', start: [] }
  ];
  const startAsks = reason => ASKS.filter(q => q.start.includes(reason)).map(q => q.value);

  const KEEP = 'Being good at the job you have now is a great start. A bigger role usually asks for some different things too, so it’s worth asking what those are.';

  // Results
  const sounds = a => wantLines.filter(l => a[l.id] === 'yes');
  const thinkAbout = a => wantLines.filter(l => a[l.id] === 'partly' || a[l.id] === 'no');
  const notReally = a => wantLines.filter(l => a[l.id] === 'no').length;
  const examplesOf = a => (a.examples || [])
    .map(r => ({ did: text(r.did), when: text(r.when), changed: text(r.changed) }))
    .filter(r => r.did || r.when || r.changed);
  const asksOf = a => ASKS.filter(q => (a.asks || []).includes(q.value)).map(q => q.label)
    .concat(text(a.ownAsk) ? [cap(text(a.ownAsk))] : []);
  const whyLine = a => (reasons.find(r => r.value === a.reason) || reasons[3]).why;

  // Look again in one month, as a date field value (YYYY-MM-DD).
  function inOneMonth() {
    const d = new Date();
    d.setMonth(d.getMonth() + 1);
    const pad = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function longDate(value) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
    if (!m) return '';
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
      .toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
  }

  function newLink(t, opensNew) {
    const link = el('a', null, t.name);
    link.href = t.href;
    if (opensNew) {
      link.target = '_blank';
      link.rel = 'noopener';
      const arrow = el('span', null, ' ↗︎');
      arrow.setAttribute('aria-hidden', 'true');
      link.append(arrow, el('span', 'visually-hidden', ' (opens in a new tab)'));
    }
    return link;
  }

  // Step 3: repeating examples, each with what you did, when, and what changed. One to five.
  const COLUMNS = [
    { id: 'did', label: 'What you did', placeholder: 'Walked a new hire through their first month', maxlength: 200 },
    { id: 'when', label: 'When', placeholder: 'September', maxlength: 40 },
    { id: 'changed', label: 'What changed because of it', placeholder: 'She was taking calls on her own by week three', maxlength: 200 }
  ];
  const examplesField = {
    id: 'examples', type: 'custom',
    render(wrap, api) {
      const a = api.answers;
      const list = el('div', 'row-list');
      wrap.append(list);
      function draw(focusId) {
        list.replaceChildren();
        a.examples.forEach((row, index) => {
          const card = el('div', 'row-card');
          const set = el('fieldset');
          set.append(el('legend', 'row-legend', 'Example ' + (index + 1)));
          const grid = el('div', 'row-grid');
          COLUMNS.forEach(c => {
            const field = el('div', 'field field-' + c.id);
            const id = 'ex-' + row.id + '-' + c.id;
            const label = el('label', null, c.label);
            label.htmlFor = id;
            const input = el('input');
            input.type = 'text';
            input.autocomplete = 'off';
            input.maxLength = c.maxlength;
            input.id = id;
            input.value = row[c.id];
            if (index === 0) input.placeholder = c.placeholder;
            input.addEventListener('input', () => { row[c.id] = input.value; api.set('examples', a.examples); });
            field.append(label, input);
            grid.append(field);
          });
          set.append(grid);
          if (a.examples.length > 1) {
            const remove = el('button', 'btn row-remove', 'Remove');
            remove.type = 'button';
            remove.setAttribute('aria-label', 'Remove example ' + (index + 1));
            remove.addEventListener('click', () => {
              a.examples.splice(index, 1);
              api.set('examples', a.examples);
              draw();
              const next = wrap.querySelector('button.row-add');
              if (next) next.focus(); else list.querySelector('input')?.focus();
              api.announce('Removed.');
            });
            set.append(remove);
          }
          card.append(set);
          list.append(card);
        });
        wrap.querySelector('.row-add')?.remove();
        if (a.examples.length < MAX_ROWS) {
          const add = el('button', 'btn row-add', 'Add another example');
          add.type = 'button';
          add.addEventListener('click', () => {
            const row = { id: a.nextRow++, did: '', when: '', changed: '' };
            a.examples.push(row);
            api.set('examples', a.examples);
            draw('ex-' + row.id + '-did');
          });
          list.after(add);
        } else {
          const most = el('p', 'small row-add', 'That’s the most this list holds (' + MAX_ROWS + ').');
          list.after(most);
        }
        if (focusId) document.getElementById(focusId)?.focus();
      }
      draw();
      const matrix = el('p', 'planner-tip');
      matrix.append('Have a readiness matrix for your role? Look at the stage you’re in now and the next one. Pick examples that match what it expects. ',
        newLink({ name: 'Open the Readiness Matrix Builder', href: tools.matrix.href }, true));
      wrap.append(matrix, el('p', 'planner-tip', 'Not sure you have enough? That’s useful to know too. It’s a good thing to ask about in the talk.'));
    }
  };

  // Shared pieces of both printed pages
  function brandBar() {
    const brand = el('div', 'brief-brand', 'Pivot Labs');
    brand.append(el('span', null, 'Navigating Everyday Leadership'));
    return brand;
  }
  function blankLines(n, cls) {
    const box = el('div', 'brief-lines' + (cls ? ' ' + cls : ''));
    box.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < n; i++) box.append(el('div'));
    return box;
  }
  function section(title, api, stepId, editWhat, cls) {
    const s = el('section', 'brief-section' + (cls ? ' ' + cls : ''));
    const head = el('div', 'brief-section-head');
    head.append(el('h3', null, title));
    if (api && stepId) {
      const edit = el('button', 'btn brief-edit no-print', 'Edit');
      edit.type = 'button';
      edit.setAttribute('aria-label', 'Edit ' + editWhat);
      edit.addEventListener('click', () => api.goTo(stepId));
      head.append(edit);
    }
    s.append(head);
    return s;
  }
  function exampleList(rows) {
    const ul = el('ul', 'example-list');
    rows.forEach(r => {
      const li = el('li');
      li.append(el('strong', null, r.did || r.changed || r.when));
      if (r.did && r.when) li.append(' (' + r.when + ')');
      if (r.did && r.changed) li.append(el('span', 'example-changed', 'What changed: ' + r.changed));
      else if (!r.did && r.changed && r.when) li.append(' (' + r.when + ')');
      ul.append(li);
    });
    return ul;
  }
  // A labeled line on the talk page: the typed value, or a line to write on.
  function metaLine(label, value) {
    const span = el('span', 'meta-item');
    span.append(label + ': ');
    if (value) span.append(value);
    else {
      const line = el('span', 'write-line');
      line.setAttribute('aria-hidden', 'true');
      span.append(line, el('span', 'visually-hidden', 'blank, to write by hand'));
    }
    return span;
  }

  // Page 1: just for you
  function buildMine(a, api, today) {
    const page = el('article', 'brief mine-page');
    page.setAttribute('aria-label', 'Your moving up reflection, the page just for you');
    const role = text(a.role);
    const top = el('div', 'brief-top');
    const titleWrap = el('div');
    titleWrap.append(el('p', 'eyebrow', 'Just for you'),
      el('h3', 'brief-title', 'Your moving up reflection' + (role ? ': ' + role : '')),
      el('p', 'brief-meta snapshot', 'This is for you. It’s a snapshot of how you feel today, not a verdict.'));
    top.append(titleWrap);
    page.append(brandBar(), top);

    const want = section('Do you want it?', api, 'want', 'do you want it', 'want-part');
    const dl = el('dl');
    const yes = sounds(a);
    const think = thinkAbout(a);
    // Short labels, not the full lines, so the page stays light (owner, December 14, 2026).
    if (yes.length) dl.append(el('dt', null, 'Sounds like you'), el('dd', 'sounds-line', yes.map(l => l.short).join(' · ')));
    if (think.length) {
      const ul = el('ul', 'think-list');
      think.forEach(l => {
        const li = el('li');
        li.append(el('strong', 'think-line', l.short + '. '), el('span', 'think-ask', l.ask));
        ul.append(li);
      });
      const dd = el('dd');
      dd.append(ul);
      dl.append(el('dt', null, 'Worth thinking about'), dd);
    }
    want.append(dl);
    if (notReally(a) >= 4) {
      want.append(el('p', 'want-note', 'It sounds like this step might not be pulling you right now. That’s a fine thing to learn. Waiting, growing where you are, or looking at a different kind of step are all real options.'));
      const p = el('p', 'want-note-tools');
      p.append('To look at where you are now, try the ', newLink(tools.roleFit), ' or ', newLink(tools.growNext), '.');
      want.append(p);
    } else if (yes.length === wantLines.length) {
      want.append(el('p', 'want-note', 'You know what you’d be signing up for. Nice. That makes the talk easier.'));
    }
    page.append(want);

    const shown = section('What you’ve shown', api, 'shown', 'what you’ve shown');
    // The examples print on the talk page only, so this page stays short.
    const rows = examplesOf(a);
    if (rows.length) shown.append(el('p', null, rows.length === 1 ? 'Your example is on your talk page.' : 'Your ' + rows.length + ' examples are on your talk page.'));
    else shown.append(el('p', null, 'No examples yet. That’s okay. Ask about it in the talk.'));
    page.append(shown);

    const date = longDate(a.again);
    if (date) {
      const again = section('Look again on', api, 'talk', 'the look-again date');
      again.append(el('p', 'again-date', date));
      page.append(again);
    }

    const end = el('div', 'brief-end');
    const keep = el('section', 'brief-section');
    keep.append(el('h3', null, 'Keep in mind'), el('p', null, KEEP));
    const foot = el('footer', 'brief-foot');
    foot.append(el('p', null, 'This is a snapshot for my own thinking, not a score or a verdict.'),
      el('p', null, 'Made with the Pivot Labs Moving Up Reflection · ' + today));
    end.append(keep, foot);
    page.append(end);
    return page;
  }

  // Page 2: for the talk. Never shows anything from the want-it step.
  function buildTalk(a, api) {
    const page = el('article', 'brief talk-page');
    page.setAttribute('aria-label', 'For our talk, the page to bring');
    const top = el('div', 'brief-top');
    const titleWrap = el('div');
    const meta = el('p', 'brief-meta talk-meta');
    meta.append(metaLine('Name', ''), metaLine('Next step', text(a.role)), metaLine('Talking with', text(a.withWhom)), metaLine('Date', ''));
    titleWrap.append(el('p', 'eyebrow', 'Moving Up Reflection'), el('h3', 'brief-title', 'For our talk'), meta);
    top.append(titleWrap);
    page.append(brandBar(), top);

    const why = section('Why I’m here', api, 'next', 'why I’m here');
    why.append(el('p', null, whyLine(a)));
    page.append(why);

    const done = section('Things I’ve done lately', api, 'shown', 'things I’ve done lately');
    const rows = examplesOf(a);
    if (rows.length) done.append(exampleList(rows));
    else done.append(el('p', 'screen-only not-filled', 'No examples yet. There’s room to write some in.'), blankLines(3, 'print-only'));
    page.append(done);

    const ask = section('What I’d like to ask', api, 'talk', 'what I’d like to ask');
    const asks = asksOf(a);
    if (asks.length) {
      const ul = el('ul');
      asks.forEach(q => ul.append(el('li', null, q)));
      ask.append(ul);
    } else ask.append(el('p', 'screen-only not-filled', 'You didn’t pick any questions. There’s room to write some in.'), blankLines(3, 'print-only'));
    page.append(ask);

    const notes = el('section', 'brief-section');
    notes.append(el('h3', null, 'Notes from our talk'), blankLines(6, 'talk-lines'));
    page.append(notes);
    const end = el('div', 'brief-end');
    const next = el('section', 'brief-section');
    next.append(el('h3', null, 'What we agreed to try next'), blankLines(3, 'talk-lines'));
    const foot = el('footer', 'brief-foot');
    foot.append(el('p', null, 'From Pivot Labs · pivotlabsleadership.com'));
    end.append(next, foot);
    page.append(end);
    return page;
  }

  // The talk page as plain text, for "Copy talk page". Nothing from the want-it step.
  function talkText(a) {
    const out = ['For our talk'];
    if (text(a.role)) out.push('Next step: ' + text(a.role));
    if (text(a.withWhom)) out.push('Talking with: ' + text(a.withWhom));
    out.push('', 'Why I’m here', whyLine(a));
    const rows = examplesOf(a);
    out.push('', 'Things I’ve done lately');
    if (rows.length) rows.forEach(r => {
      let line = '- ' + (r.did || r.changed || r.when);
      if (r.did && r.when) line += ' (' + r.when + ')';
      if (r.did && r.changed) line += '. What changed: ' + r.changed;
      else if (!r.did && r.changed && r.when) line += ' (' + r.when + ')';
      out.push(line);
    });
    else out.push('- ');
    out.push('', 'What I’d like to ask');
    const asks = asksOf(a);
    if (asks.length) asks.forEach(q => out.push('- ' + q)); else out.push('- ');
    out.push('', 'Notes from our talk', '', 'What we agreed to try next', '', 'From Pivot Labs · pivotlabsleadership.com');
    return out.join('\n');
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
    const head = el('div', 'result-head no-print');
    head.append(el('p', 'eyebrow', 'Your pages'), el('h2', null, 'Your moving up reflection'),
      el('p', null, 'Two pages: one just for you, and one to bring to the talk. Use Edit to change an answer, then print one or both.'));
    container.append(head);

    const actions = el('div', 'result-actions no-print');
    const button = (label, primary, fn) => {
      const b = el('button', primary ? 'btn primary' : 'btn', label);
      b.type = 'button';
      b.addEventListener('click', () => fn(b));
      actions.append(b);
      return b;
    };
    button('Print both pages', true, () => printWith(null));
    button('Print my page only', false, () => printWith('print-mine-only'));
    button('Print the talk page only', false, () => printWith('print-talk-only'));
    const fallback = el('div', 'copy-fallback no-print');
    fallback.hidden = true;
    const fbLabel = el('label', null, 'Copy the text below.');
    fbLabel.htmlFor = 'copy-text';
    const fbText = el('textarea');
    fbText.id = 'copy-text';
    fbText.readOnly = true;
    fbText.rows = 8;
    fallback.append(fbLabel, fbText);
    const showFallback = () => {
      fbText.value = talkText(a);
      fallback.hidden = false;
      fbText.focus();
      fbText.select();
    };
    button('Copy talk page', false, b => {
      if (!navigator.clipboard) return showFallback();
      navigator.clipboard.writeText(talkText(a)).then(() => { api.copied(b); api.announce('Talk page copied.'); }, showFallback);
    });
    button('Edit', false, () => api.goTo(0));
    button('Start over', false, () => api.restart());
    container.append(actions, fallback,
      el('p', 'small no-print', 'Your page shows how you feel about the step, so keep it to yourself. The talk page holds only your examples and questions. In the print window, choose “Save as PDF” to keep a digital copy, and turn off browser headers and footers for a cleaner page.'));

    const today = new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
    container.append(el('p', 'eyebrow page-label no-print', 'Page 1, just for you'), buildMine(a, api, today),
      el('p', 'eyebrow page-label no-print', 'Page 2, for the talk'), buildTalk(a, api));
  }

  const steps = [
    {
      id: 'next',
      title: 'The next step',
      intro: 'Let’s start with two quick questions.',
      fields: [
        { id: 'role', type: 'text', optional: true, maxlength: 60, label: 'What’s the next step you’re thinking about?',
          hint: 'A role title is fine, like “team lead” or “program manager.” It only shows on this page and your printout.' },
        { id: 'reason', type: 'choice', label: 'What brought it up?',
          options: reasons.map(r => ({ value: r.value, label: r.label })), error: 'Pick one to continue.' }
      ]
    },
    {
      id: 'want',
      title: 'Do you want it?',
      intro: 'Be honest. Nobody sees this but you. Respond to each line.',
      fields: wantLines.map((l, i) => ({ id: l.id, type: 'choice', label: l.text, options: answers3,
        error: 'Pick an answer for this line.',
        after: i === wantLines.length - 1 ? '“Partly” and “Not really” aren’t wrong answers. They’re things worth thinking about before the talk.' : undefined }))
    },
    {
      id: 'shown',
      title: 'What you’ve shown',
      heading: 'What have you done lately that shows you’re ready?',
      intro: 'Think about the last six months or so. Write down things you did, not words that describe you. “Ran the team meeting for a month while Sam was out” beats “I’m a natural leader.”',
      fields: [examplesField]
    },
    {
      id: 'talk',
      title: 'The talk',
      heading: 'What do you want to ask?',
      intro: 'Pick three to five. You can add your own.',
      nextLabel: 'See my pages',
      fields: [
        { id: 'asks', type: 'multi', optional: true, label: 'Questions for the talk', options: ASKS.map(q => ({ value: q.value, label: q.label })),
          keepEmpty: true, default: a => startAsks(a.reason) },
        { id: 'ownAsk', type: 'text', optional: true, maxlength: 200, label: 'Add your own question' },
        { id: 'withWhom', type: 'text', optional: true, maxlength: 60, label: 'Who will you talk with?',
          hint: 'A role, not a name, like “my manager” or “the program director.” It only shows on your talk page.' },
        { id: 'again', type: 'date', optional: true, label: 'Look again on',
          hint: 'Come back to this page after the talk, or if nothing’s happened by then.', default: () => inOneMonth() }
      ]
    }
  ];

  function initialAnswers() {
    let id = 1;
    const examples = Array.from({ length: START_ROWS }, () => ({ id: id++, did: '', when: '', changed: '' }));
    const a = { role: '', reason: '', examples, nextRow: id, asks: null, ownAsk: '', withWhom: '', again: '' };
    wantLines.forEach(l => { a[l.id] = ''; });
    return a;
  }
  // Empty rows, the row counter, the picked-for-you questions and the filled-in date don't count as work.
  function normalized(a) {
    const copy = { ...a, nextRow: 0, examples: examplesOf(a) };
    if (copy.again === inOneMonth()) copy.again = '';
    if (copy.asks && JSON.stringify(copy.asks) === JSON.stringify(startAsks(a.reason))) copy.asks = null;
    return JSON.stringify(copy);
  }
  const blank = normalized(initialAnswers());
  const isDirty = a => normalized(a) !== blank;

  return { steps, initialAnswers, isDirty, renderResult, resultTitle: 'Your pages', finishLabel: 'See my pages',
    // Exposed for testing.
    wantLines, ASKS, reasons, startAsks, sounds, thinkAbout, notReally, examplesOf, asksOf, whyLine, talkText };
})();
