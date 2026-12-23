'use strict';
/*
  Re-engagement Planner content: the steps, the questions and offers, the plan and the check-in page.
  The step engine is shared: assets/js/guided-planner.js.

  Three of the guesses (say, stretch, connected) come from Richard M. Ryan and Edward L. Deci's
  Self-Determination Theory. Asking what keeps someone draws on Beverly Kaye and Sharon Jordan-Evans's
  stay interviews. The questions and wording are our own. No survey or scale items are used.

  Bias Check: every choice and prompt describes the work or the situation, never the person; the guess
  only adds "if it comes up" questions and offers; "outside work" adds no questions; the plan is for
  the leader only; the same answers always give the same plan; nothing is stored.
*/
const ReEngagementPlanner = (() => {
  const el = GuidedPlanner.el;
  const text = value => (value || '').trim();
  const who = a => text(a.name) || 'them';

  const since = [
    { value: 'weeks', label: 'In the last few weeks', line: 'You started noticing this in the last few weeks.' },
    { value: 'months', label: 'About a month or two ago', line: 'You started noticing this about a month or two ago.' },
    { value: 'longer', label: 'Longer than that', line: 'You’ve been noticing this for a while.' },
    { value: 'unsure', label: 'I’m not sure', line: '' }
  ];

  const guesses = [
    { value: 'workload', label: 'Their workload or pace has changed.',
      ask: ['How does your workload feel now, compared to a few months ago?', 'Is there anything on your plate that could wait, move or go to someone else?'],
      offers: ['Move a deadline, or hand a piece of work to someone else.', 'Take one recurring task off their plate for a while.'] },
    { value: 'say', label: 'They have less say in how they do their work.',
      ask: ['Where would you like more say in how you do your work?', 'Is there a decision you’d rather make yourself?'],
      offers: ['Let them decide how to approach their next project.', 'Agree on what done looks like, then step back from how.'] },
    { value: 'stretch', label: 'The work doesn’t stretch them, or they’re less sure of themselves in part of it.',
      ask: ['Is there part of the work that feels harder than it should?', 'What kind of work would feel like a good stretch for you?'],
      offers: ['One new challenge, with support close by.', 'Pair them with someone on the part that feels hard.'] },
    { value: 'connected', label: 'They seem less connected to the team.',
      ask: ['How are things with the rest of the team?', 'Who do you like working with, or wish you worked with more?'],
      offers: ['Team them up with someone on a piece of work.', 'Give them a regular spot to share their work with the team.'] },
    { value: 'me', label: 'Something about how we work together, or how I lead.',
      ask: ['Is there something I could do differently that would help?', 'How do our one-on-ones feel to you, and what would make them more useful?'],
      offers: ['Change how your one-on-ones run, based on what they tell you.', 'Share the why behind your decisions sooner.'] },
    { value: 'clarity', label: 'Priorities, or what good work looks like, aren’t clear.',
      ask: ['What do you think matters most in your work right now?', 'Is there anything you’re working on where you’re not sure what “done” looks like?'],
      offers: ['Agree on their top two or three priorities together.', 'Write down what a good result looks like for one piece of work.'] },
    { value: 'change', label: 'Something changed around them, like a new role, a reorg, a new manager or new teammates.',
      ask: ['How have the recent changes landed for you?', 'What would help you settle into how things are now?'],
      offers: ['Explain what’s changed and what hasn’t.', 'Check in on how the change is going for them.'] },
    { value: 'outside', label: 'Something outside work. You may never know, and that’s OK.',
      ask: [], offers: ['Be flexible where you can, like timing or deadlines, without asking for details.'] },
    { value: 'unknown', label: 'I don’t know.', ask: [], offers: [] }
  ];
  const picked = a => guesses.filter(g => g.value !== 'unknown' && a.guess.includes(g.value));

  const generalOffers = ['Something new to work on, if they’d like it.', 'A change in the mix of their work.', 'More say in how they do one piece of it.'];
  const offerList = a => picked(a).flatMap(g => g.offers).concat(generalOffers);
  // Only offers still on the list count, so changing a guess drops its offers from the plan.
  const chosenOffers = a => offerList(a).filter(o => a.offers.includes(o));

  const opener = 'I wanted to make some time to hear how things are going for you. Things seem a little different lately, and I’d rather ask than guess. How’s work feeling for you right now?';
  const closer = 'Thanks for telling me. Let me think about what you said, and let’s talk again next week.';
  const startQuestions = [
    'What’s the last month been like for you?',
    'What’s been the best part of your work lately?',
    'What do you most want to keep about your job?',
    'If you could change one thing about your work, what would it be?',
    'Is anything getting in the way that I could help with?'
  ];
  const support = 'If they mention something personal or health-related, listen, and point them to support, such as an employee assistance program, HR, or whoever handles this where you work. You don’t need to solve it. If you’re worried about their safety right now, call your local emergency number. You can also share findahelpline.com, which lists free support wherever they are.';
  const leaving = 'If they say they’re thinking about leaving, thank them for being honest, ask what would make staying worth it, and don’t promise anything on the spot.';
  const questionList = a => a.questions.map(q => text(q.text)).filter(Boolean);

  // Dates, as date field values (YYYY-MM-DD)
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parse = value => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
    return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
  };
  function plusDays(value, days) {
    const d = parse(value);
    if (!d) return '';
    d.setDate(d.getDate() + days);
    return iso(d);
  }
  const longDate = value => {
    const d = parse(value);
    return d ? d.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }) : '';
  };
  const checks = [{ id: 'c1', days: 7 }, { id: 'c2', days: 21 }, { id: 'c3', days: 42 }];
  const checkDates = a => checks.map((c, i) => ({ label: 'Check-in ' + (i + 1), date: longDate(a[c.id]) })).filter(c => c.date);

  const firstLine = a => (longDate(a.first) ? 'First conversation: ' + longDate(a.first) : '');

  // Step fields
  function checkbox(value, label, checked) {
    const lab = el('label');
    const input = el('input');
    input.type = 'checkbox';
    input.value = value;
    input.checked = checked;
    lab.append(input, el('span', null, label));
    return lab;
  }

  function renderGuess(wrap, api) {
    const set = el('fieldset');
    set.append(el('legend', null, 'Your guesses (optional)'));
    const box = el('div', 'guide-options');
    guesses.forEach(g => box.append(checkbox(g.value, g.label, api.answers.guess.includes(g.value))));
    set.append(box);
    box.addEventListener('change', e => {
      const inputs = [...box.querySelectorAll('input')];
      // "I don't know" clears the rest, and any other choice clears "I don't know."
      if (e.target.checked) {
        inputs.forEach(i => { if (i !== e.target && (e.target.value === 'unknown' || i.value === 'unknown')) i.checked = false; });
      }
      api.set('guess', inputs.filter(i => i.checked).map(i => i.value));
    });
    wrap.append(set, el('p', 'planner-tip', 'Whatever you pick, your plan opens the same way and starts with the same questions.'));
  }

  function renderQuestions(wrap, api) {
    const a = api.answers;
    wrap.append(el('p', 'row-question', 'Questions to ask'),
      el('p', 'small field-hint', 'These are starting points. Edit any of them, remove what doesn’t fit, or add your own.'));
    const list = el('div', 'ask-list');
    const add = el('button', 'btn row-add', 'Add a question');
    add.type = 'button';
    const save = () => api.set('questions', a.questions);
    function draw(focusId) {
      list.replaceChildren();
      a.questions.forEach((q, index) => {
        const row = el('div', 'ask-row');
        const input = el('textarea');
        input.id = 'question-' + q.id;
        input.rows = 2;
        input.maxLength = 200;
        input.value = q.text;
        input.setAttribute('aria-label', 'Question ' + (index + 1));
        input.addEventListener('input', () => { q.text = input.value; save(); });
        const remove = el('button', 'btn ask-remove', 'Remove');
        remove.type = 'button';
        remove.setAttribute('aria-label', 'Remove question ' + (index + 1));
        remove.addEventListener('click', () => {
          a.questions.splice(index, 1);
          save();
          draw();
          add.focus();
          api.announce('Question removed.');
        });
        row.append(input, remove);
        list.append(row);
      });
      add.hidden = a.questions.length >= 10;
      if (focusId) document.getElementById(focusId).focus();
    }
    add.addEventListener('click', () => {
      const id = a.questions.reduce((max, q) => Math.max(max, q.id), 0) + 1;
      a.questions.push({ id, text: '' });
      save();
      draw('question-' + id);
    });
    wrap.append(list, add, el('p', 'planner-tip', 'Skip questions that sound like a verdict, like “Why aren’t you as involved anymore?” Ask what’s been happening instead.'));
    draw();
  }

  function ifComesUp(a, level) {
    const frag = document.createDocumentFragment();
    picked(a).filter(g => g.ask.length).forEach(g => {
      const ul = el('ul');
      g.ask.forEach(q => ul.append(el('li', null, q)));
      frag.append(el(level, 'guess-name', g.label), ul);
    });
    return frag;
  }

  function renderExtra(wrap, api) {
    if (picked(api.answers).some(g => g.ask.length)) {
      const box = el('div', 'comes-up');
      box.append(el('p', 'row-question', 'If it comes up'), ifComesUp(api.answers, 'h3'));
      wrap.append(box);
    }
    wrap.append(el('p', 'planner-note', support), el('p', 'planner-note', leaving));
  }

  function renderOffers(wrap, api) {
    const set = el('fieldset');
    set.append(el('legend', null, 'Things you could offer (pick any)'));
    const box = el('div', 'guide-options');
    offerList(api.answers).forEach(o => box.append(checkbox(o, o, api.answers.offers.includes(o))));
    set.append(box);
    box.addEventListener('change', () => api.set('offers', [...box.querySelectorAll('input:checked')].map(i => i.value)));
    wrap.append(set);
  }

  // The first conversation date moves each check-in date the leader hasn't changed.
  function renderDates(wrap, api) {
    const a = api.answers;
    const inputs = {};
    function dateBox(id, label, hintText) {
      const box = el('div', 'date-box');
      const lab = el('label', null, label);
      lab.htmlFor = 'date-' + id;
      const input = el('input');
      input.type = 'date';
      input.id = 'date-' + id;
      input.value = a[id];
      inputs[id] = input;
      box.append(lab);
      if (hintText) {
        const hint = el('p', 'small field-hint', hintText);
        hint.id = 'date-' + id + '-hint';
        input.setAttribute('aria-describedby', hint.id);
        box.append(hint);
      }
      box.append(input);
      return box;
    }
    wrap.append(dateBox('first', 'When’s the first conversation?', 'Change it if it’s later. Your check-in dates count from this day.'));
    checks.forEach((c, i) => wrap.append(dateBox(c.id, 'Check-in ' + (i + 1))));
    wrap.append(el('p', 'planner-tip', 'Change any date you like. A check-in can be short: ten minutes in a one-on-one counts.'));
    inputs.first.addEventListener('input', () => {
      api.set('first', inputs.first.value);
      if (!inputs.first.value) return;
      checks.forEach(c => {
        if (a.edited.includes(c.id)) return;
        inputs[c.id].value = plusDays(a.first, c.days);
        api.set(c.id, inputs[c.id].value);
      });
    });
    checks.forEach(c => inputs[c.id].addEventListener('input', () => {
      if (!a.edited.includes(c.id)) a.edited.push(c.id);
      api.set(c.id, inputs[c.id].value);
    }));
  }

  // The plan and the check-in page
  const list = items => {
    const ul = el('ul');
    items.forEach(i => ul.append(el('li', null, i)));
    return ul;
  };
  function section(title, cls) {
    const s = el('section', 'brief-section' + (cls ? ' ' + cls : ''));
    s.append(el('h3', null, title));
    return s;
  }
  function brandLine() {
    const brand = el('div', 'brief-brand', 'Pivot Labs');
    brand.append(el('span', null, 'Navigating Everyday Leadership'));
    return brand;
  }

  function planPage(a) {
    const name = text(a.name);
    const brief = el('article', 'brief plan-page');
    brief.setAttribute('aria-label', 'Your plan');
    brief.append(brandLine(), el('p', 'eyebrow', 'Re-engagement Planner'),
      el('h2', 'brief-title', name ? 'Your plan: reconnecting with ' + name : 'Your plan for reconnecting'),
      el('p', 'private-note', 'Just for you. This plan includes your guesses about what might be going on, so keep it to yourself rather than handing it to ' + who(a) + '.'));

    const seen = section('What you’ve noticed');
    seen.append(el('p', 'brief-text', text(a.noticed)));
    const when = (since.find(s => s.value === a.since) || {}).line;
    if (when) seen.append(el('p', null, when));
    if (text(a.around)) seen.append(el('p', 'brief-text', 'Around then: ' + text(a.around)));
    brief.append(seen);

    const guess = section('Your guess at what’s behind it');
    guess.append(picked(a).length ? list(picked(a).map(g => g.label)) : el('p', null, 'You’re going in without a guess. That’s a good way to listen.'));
    brief.append(guess);

    const talk = section('The first conversation', 'long');
    const part = (label, node) => {
      const box = el('div', 'part');
      box.append(el('h4', null, label), node);
      talk.append(box);
    };
    const para = value => el('p', 'brief-text', value);
    if (text(a.where)) part('When and where', para(text(a.where)));
    if (text(a.opener)) part('Open with', para(text(a.opener)));
    if (questionList(a).length) part('Ask', list(questionList(a)));
    if (picked(a).some(g => g.ask.length)) {
      const up = el('div');
      up.append(ifComesUp(a, 'h5'));
      part('If it comes up', up);
    }
    if (text(a.value)) part('Say what you value', para(text(a.value)));
    if (text(a.closer)) part('Close with', para(text(a.closer)));
    brief.append(talk);

    const personal = section('If something comes up');
    personal.append(el('p', null, support), el('p', null, leaving));
    brief.append(personal);

    const offers = chosenOffers(a).concat(text(a.otherOffer) ? [text(a.otherOffer)] : []);
    if (offers.length || text(a.okay)) {
      const ready = section('Ready if they’re open to it');
      if (offers.length) ready.append(list(offers));
      if (text(a.okay)) ready.append(el('p', 'brief-text', 'Needs someone else’s OK: ' + text(a.okay)));
      brief.append(ready);
    }
    if (text(a.before)) {
      const before = section('Before your first check-in');
      before.append(el('p', 'brief-text', text(a.before)));
      brief.append(before);
    }
    const first = firstLine(a);
    if (first || checkDates(a).length) {
      const dates = section('Your check-ins');
      dates.append(list((first ? [first] : []).concat(checkDates(a).map(c => c.label + ': ' + c.date))));
      brief.append(dates);
    }
    return brief;
  }

  function checkinPage(a) {
    const name = text(a.name);
    const brief = el('article', 'brief checkin-page');
    brief.setAttribute('aria-label', 'Check-in page');
    brief.append(brandLine(), el('h2', 'brief-title', name ? 'Check-ins with ' + name : 'Check-ins'),
      el('p', null, 'Start each one by asking how things are going, then listen. You’re comparing with where things started, not grading anyone.'));
    const from = section('Where things started');
    if (firstLine(a)) from.append(el('p', null, firstLine(a)));
    from.append(el('p', 'brief-text', text(a.noticed)));
    brief.append(from);
    const notice = section('What you might notice');
    notice.append(el('p', null, 'Things like these often come back before anyone says much:'),
      list(['Sharing ideas in meetings again', 'Offering to take something on', 'Asking about what’s next for them', 'Spending time with teammates again']),
      el('p', null, 'If you see one, a quick thank-you goes a long way.'));
    brief.append(notice);
    checkDates(a).forEach(c => {
      const s = section(c.label + ': ' + c.date, 'check-block');
      const lines = el('div', 'brief-lines');
      lines.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < 3; i++) lines.append(el('div'));
      s.append(el('p', null, 'How are things going?'));
      if (c.label === 'Check-in 1' && text(a.before)) {
        s.append(el('p', null, 'Ask yourself: did you follow through on what you said you’d do?'),
          el('p', 'brief-text', text(a.before)));
      }
      s.append(lines);
      brief.append(s);
    });
    const stuck = section('If nothing has moved by the last check-in');
    const p = el('p', null, 'Be honest with ' + who(a) + ' about what you’re still seeing, and plan a clearer conversation with the ');
    const link = el('a', null, 'Feedback Conversation Planner');
    link.href = '../feedback-conversation-planner/index.html';
    link.target = '_blank';
    link.rel = 'noopener';
    p.append(link, '. If the work is now below what’s expected, ask HR, or whoever handles this where you work, for advice first.');
    stuck.append(p);
    brief.append(stuck);
    return brief;
  }

  function renderResult(container, a, api) {
    const actions = el('div', 'result-actions no-print');
    const print = el('button', 'btn primary', 'Print or save as PDF');
    print.type = 'button';
    print.addEventListener('click', () => window.print());
    const again = el('button', 'btn', 'Start over');
    again.type = 'button';
    again.addEventListener('click', () => api.restart());
    const back = el('button', 'btn', 'Edit my answers');
    back.type = 'button';
    back.addEventListener('click', () => api.goTo('checkins'));
    actions.append(print, back, again);
    container.append(actions,
      el('p', 'small no-print', 'In the print window, choose “Save as PDF” to keep a digital copy, and turn off browser headers and footers for a cleaner page.'),
      planPage(a), checkinPage(a));
  }

  const custom = (id, render) => ({ id, type: 'custom', render });
  const steps = [
    { id: 'changed', title: 'What’s changed', nextLabel: 'Continue',
      intro: 'Start with what you’ve actually seen in their work, not what you think it means. “She hasn’t offered an idea in our last three team meetings” tells you more than “She doesn’t care anymore.”',
      fields: [
        { id: 'name', type: 'text', maxlength: 40, optional: true, label: 'Their first name or initials',
          hint: 'It shows on your plan so it reads naturally. Leave it blank if you’d rather not.' },
        { id: 'noticed', type: 'textarea', maxlength: 500, label: 'What have you noticed?',
          hint: 'For example: Stopped volunteering for new projects. Shorter replies in team chat. Passed on the client training they used to enjoy. A few lines is plenty.' },
        { id: 'since', type: 'choice', optional: true, label: 'About when did you start noticing?',
          options: since.map(s => ({ value: s.value, label: s.label })) },
        { id: 'around', type: 'textarea', maxlength: 300, optional: true, label: 'Did anything change around then?',
          hint: 'For example: a new project, a reorg, a new teammate, or more work after someone left. Leave it blank if nothing comes to mind.' },
        custom('perfNote', wrap => {
          const p = el('p', 'planner-note', 'If the work has slipped below what’s expected and needs to change, that’s a different conversation. The ');
          const link = el('a', null, 'Feedback Conversation Planner');
          link.href = '../feedback-conversation-planner/index.html';
          link.target = '_blank';
          link.rel = 'noopener';
          p.append(link, ' can help you plan it.');
          wrap.append(p);
        })
      ] },
    { id: 'behind', title: 'What might be behind it', nextLabel: 'Continue',
      intro: 'This is your guess, and it’s fine not to have one. The conversation is how you find out. Pick any that might fit. Each one adds a couple of questions to have ready, in case it comes up.',
      fields: [custom('guess', renderGuess)] },
    { id: 'talk', title: 'The first conversation', nextLabel: 'Continue',
      intro: 'The goal of this first talk is to listen and understand, not to fix anything yet. Ask, then let the pauses sit. Most people need a minute before they say what’s really going on.',
      fields: [
        { id: 'where', type: 'text', maxlength: 150, optional: true, label: 'When and where?',
          hint: 'Somewhere private, at a time that isn’t rushed, and not right after a tough meeting. A regular one-on-one works if there’s room in it.' },
        { id: 'opener', type: 'textarea', maxlength: 400, optional: true, label: 'How you’ll open',
          hint: 'Say it in your own words. Keep what you’ve noticed short and kind, then let them talk.' },
        custom('questions', renderQuestions),
        { id: 'value', type: 'textarea', maxlength: 300, optional: true, label: 'One thing you value about their work',
          hint: 'Be specific: a moment, a result, or something people count on them for. For example: “The way you walked the new hires through the system last spring saved us weeks.” Say it because it’s true, not to soften what comes next.' },
        { id: 'closer', type: 'textarea', maxlength: 300, optional: true, label: 'How you’ll close' },
        custom('extra', renderExtra)
      ] },
    { id: 'change', title: 'If they’re open to a change', nextLabel: 'Continue',
      intro: 'Have a few small things ready, but don’t lead with them. Ask what they’d want first. Only offer what you can actually do, and if something needs someone else’s OK, say so.',
      fields: [
        custom('offers', renderOffers),
        { id: 'otherOffer', type: 'textarea', maxlength: 300, optional: true, label: 'Anything else you could offer?',
          hint: 'For example: time for a course, or a seat on a project they’ve asked about.' },
        { id: 'okay', type: 'textarea', maxlength: 300, optional: true, label: 'Does anything need someone else’s OK?',
          hint: 'If it does, say so in the conversation, so you don’t promise what you can’t deliver.' }
      ] },
    { id: 'checkins', title: 'Check-ins',
      intro: 'One conversation is a start. Check back a few times, briefly, so they know you meant it. Each check-in starts with asking how things are going, not with what you’ve seen.',
      fields: [
        custom('dates', renderDates),
        { id: 'before', type: 'textarea', maxlength: 300, optional: true, label: 'Anything you’ll do before the first check-in?',
          hint: 'For example: Ask about moving the Friday report. If you told them you’d do something, do it before you check back.' }
      ] }
  ];

  function initialAnswers() {
    const today = iso(new Date());
    const a = { name: '', noticed: '', since: '', around: '', guess: [], where: '', opener, value: '', closer,
      questions: startQuestions.map((t, i) => ({ id: i + 1, text: t })),
      offers: [], otherOffer: '', okay: '', first: today, edited: [], before: '' };
    checks.forEach(c => { a[c.id] = plusDays(today, c.days); });
    return a;
  }
  const isDirty = a => JSON.stringify(a) !== JSON.stringify(initialAnswers());

  return { steps, initialAnswers, isDirty, renderResult,
    copy: [{ label: 'Copy plan', done: 'Plan copied.' }],
    resultTitle: 'Your plan', finishLabel: 'See my plan' };
})();
