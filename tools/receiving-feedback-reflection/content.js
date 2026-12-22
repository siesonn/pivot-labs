'use strict';
/*
  Receiving Feedback Reflection content: the steps, the follow-up questions and the one-page reflection.
  The step engine is shared: assets/js/guided-planner.js.

  Separating what was said from how it landed, and noticing when feedback gets tangled up with who gave it
  or with how you see yourself, draws on Douglas Stone and Sheila Heen's Thanks for the Feedback (Viking,
  2014). Their trigger labels are not used. Writing feedback down, asking for an example and circling back
  are common practice. The questions and wording are our own. Nothing from the Cicely Simpson infographic
  is used.

  Bias Check: the tool never decides whether the feedback was right; every answer to "Where do you land"
  gets a respectful next step and a closing line; reactions are named as information, not verdicts; a
  note points comments about identity, health or personal life to HR, not to "work on"; nothing labels the
  person who gave the feedback or the person receiving it; the same answers always give the same page;
  nothing is stored.
*/
const ReceivingFeedbackReflection = (() => {
  const el = GuidedPlanner.el;
  const text = value => (value || '').trim();

  const places = [
    { value: 'oneonone', label: 'A one-on-one or check-in', line: 'Came up in a one-on-one or check-in.' },
    { value: 'review', label: 'A review', line: 'Came up in a review.' },
    { value: 'meeting', label: 'In a meeting or in passing', line: 'Came up in a meeting or in passing.' },
    { value: 'writing', label: 'In writing, like an email or survey', line: 'Came up in writing.' },
    { value: 'other', label: 'Somewhere else', line: '' }
  ];
  const examples = [
    { value: 'yes', label: 'Yes, a specific one' },
    { value: 'sort', label: 'Sort of' },
    { value: 'no', label: 'No' }
  ];
  const reactions = [
    { value: 'stung', label: 'It stung.' },
    { value: 'surprised', label: 'It surprised me.' },
    { value: 'unfair', label: 'It felt unfair.' },
    { value: 'sense', label: 'It made sense.' },
    { value: 'confused', label: 'It confused me.' },
    { value: 'tangled', label: 'It’s hard to hear it apart from who said it, or how they said it.' },
    { value: 'personal', label: 'It felt like it was about me, not my work.' },
    { value: 'unsure', label: 'I’m not sure yet.' }
  ];
  const lands = [
    { value: 'agree', label: 'I mostly agree',
      close: 'You’ve got a plan. The follow-up and the circle-back are what show you took it seriously.' },
    { value: 'some', label: 'Some of it fits',
      close: 'You don’t have to take all of it. Act on the part that fits, and use the conversation to understand the rest.' },
    { value: 'disagree', label: 'I mostly disagree',
      close: 'If you still disagree after the conversation, that’s OK. You’ve heard them out and shared your view. What you do with it is your call.' },
    { value: 'unsure', label: 'I’m not sure yet',
      close: 'You don’t have to decide yet. The follow-up conversation is how you’ll find out.' }
  ];
  const landOf = a => lands.find(l => l.value === a.landing);
  // "One thing to try" is optional when the person mostly disagrees or isn't sure yet.
  const tryIsOptional = a => a.landing === 'disagree' || a.landing === 'unsure';

  const opener = 'Thanks for the feedback the other day. I’ve been thinking about it, and I’d like to understand it better.';
  const sendNote = 'I’ve been working on what you mentioned about ___. So far I’ve tried ___. Is that what you had in mind?';

  // The questions, in order. The first three are added only when the earlier answers call for them.
  const qDefs = [
    { key: 'example', rank: 1, text: 'Can you give me an example of when you saw this?',
      when: a => a.example === 'sort' || a.example === 'no' },
    { key: 'unclear', rank: 2, text: 'When you said ___, what would that look like?',
      when: a => !!text(a.unclear) },
    { key: 'differently', rank: 3, text: 'I see some of it a little differently. Can I share what I’ve noticed, and you tell me what I’m missing?',
      when: a => a.landing === 'some' || a.landing === 'disagree' },
    { key: 'good', rank: 4, always: true, text: 'What would it look like if I were doing this well?' },
    { key: 'one', rank: 5, always: true, text: 'If I changed one thing, what would make the biggest difference?' }
  ];
  const rankOf = q => (qDefs.find(d => d.key === q.key) || { rank: 99 }).rank;
  const alwaysQuestions = () => qDefs.filter(d => d.always).map((d, i) => ({ id: i + 1, key: d.key, text: d.text }));

  // Adds a question when its answer calls for it (once, so a removed question stays removed) and takes
  // back one the person never edited when the answer changes. Edited questions are never touched.
  function syncQuestions(a) {
    qDefs.filter(d => !d.always).forEach(d => {
      const at = a.questions.findIndex(q => q.key === d.key);
      if (d.when(a)) {
        if (at >= 0 || a.seen.includes(d.key)) return;
        const id = a.questions.reduce((max, q) => Math.max(max, q.id), 0) + 1;
        let pos = a.questions.findIndex(q => rankOf(q) > d.rank);
        if (pos < 0) pos = a.questions.length;
        a.questions.splice(pos, 0, { id, key: d.key, text: d.text });
        a.seen.push(d.key);
      } else if (at >= 0 && a.questions[at].text === d.text) {
        a.questions.splice(at, 1);
        a.seen = a.seen.filter(k => k !== d.key);
      }
    });
  }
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

  function renderLanded(wrap, api) {
    const set = el('fieldset');
    set.append(el('legend', null, 'How did it land? (pick any)'));
    const box = el('div', 'guide-options');
    reactions.forEach(r => box.append(checkbox(r.value, r.label, api.answers.landed.includes(r.value))));
    set.append(box);
    box.addEventListener('change', () => api.set('landed', [...box.querySelectorAll('input:checked')].map(i => i.value)));
    wrap.append(set);
  }
  const note = (id, line, showIf) => ({
    id, type: 'custom', showIf, render: wrap => wrap.append(el('p', 'planner-note', line))
  });

  function renderQuestions(wrap, api) {
    const a = api.answers;
    syncQuestions(a);
    wrap.append(el('p', 'row-question', 'Questions to ask'));
    const hint = el('p', 'small field-hint');
    const setHint = () => {
      hint.textContent = 'These are starting points. Edit any of them, remove what doesn’t fit, or add your own.' +
        (a.questions.some(q => q.text.includes('___')) ? ' Where you see ___, fill in their words.' : '');
    };
    wrap.append(hint);
    const list = el('div', 'ask-list');
    const add = el('button', 'btn row-add', 'Add a question');
    add.type = 'button';
    const save = () => { api.set('questions', a.questions); setHint(); };
    function draw(focusId) {
      list.replaceChildren();
      a.questions.forEach((q, index) => {
        const row = el('div', 'ask-row');
        const input = el('textarea');
        input.id = 'question-' + q.id;
        input.rows = 2;
        input.maxLength = 250;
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
      setHint();
      if (focusId) document.getElementById(focusId).focus();
    }
    add.addEventListener('click', () => {
      const id = a.questions.reduce((max, q) => Math.max(max, q.id), 0) + 1;
      a.questions.push({ id, text: '' });
      save();
      draw('question-' + id);
    });
    wrap.append(list, add, el('p', 'planner-tip', 'Then listen. Hold off on explaining yourself until you’ve heard the whole answer, and let a pause sit if they need a moment.'));
    draw();
  }

  // "One thing to try" is required unless the person mostly disagrees or isn't sure yet.
  function renderTry(wrap, api) {
    const a = api.answers;
    const optional = tryIsOptional(a);
    const lab = el('label', null, 'One thing to try' + (optional ? ' (optional)' : ''));
    lab.htmlFor = 'field-tryIt';
    const hint = el('p', 'small field-hint', 'Make it something you’d actually notice yourself doing. For example: “Open my updates with the ask, and keep them to five minutes.”');
    hint.id = 'hint-tryIt';
    const input = el('textarea');
    input.id = 'field-tryIt';
    input.dataset.answer = 'tryIt';
    input.maxLength = 300;
    input.value = a.tryIt;
    input.setAttribute('aria-describedby', 'hint-tryIt err-tryIt');
    wrap.append(lab, hint, input, api.errorSlot('err-tryIt'));
    if (optional) wrap.append(el('p', 'planner-note', 'This one is optional. If none of it fits, the conversation in step 4 may be your next step on its own.'));
  }
  const validateTry = a => (tryIsOptional(a) || text(a.tryIt)) ? [] :
    [{ errorId: 'err-tryIt', focusId: 'field-tryIt', fieldId: 'tryIt', message: 'Fill this in to continue.' }];

  // The page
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
  const para = value => el('p', 'brief-text', value);
  function part(parent, label, node) {
    const box = el('div', 'part');
    box.append(el('h4', null, label), node);
    parent.append(box);
  }

  function reflectionPage(a) {
    const giver = text(a.giver);
    const brief = el('article', 'brief reflection-page');
    brief.setAttribute('aria-label', 'Your reflection');
    brief.append(brandLine(), el('p', 'eyebrow', 'Receiving Feedback Reflection'),
      el('h2', 'brief-title', giver ? 'Your reflection on feedback from ' + giver : 'Your feedback reflection'),
      el('p', 'private-note', 'Just for you. This includes your first reactions, so keep it to yourself.'));

    const said = section('What was said');
    said.append(para(text(a.said)));
    const where = (places.find(p => p.value === a.where) || {}).line;
    if (where) said.append(el('p', null, where));
    brief.append(said);

    const reactionsPicked = reactions.filter(r => a.landed.includes(r.value)).map(r => r.label);
    if (reactionsPicked.length || text(a.landedMore)) {
      const landed = section('How it landed');
      if (reactionsPicked.length) landed.append(list(reactionsPicked));
      if (text(a.landedMore)) landed.append(para(text(a.landedMore)));
      brief.append(landed);
    }

    const sort = section('Sorting it out');
    if (text(a.rings)) part(sort, 'What rings true', para(text(a.rings)));
    if (text(a.nofit)) part(sort, 'What doesn’t fit', para(text(a.nofit)));
    if (text(a.unclear)) part(sort, 'What’s unclear', para(text(a.unclear)));
    if (landOf(a)) part(sort, 'Where you land', el('p', null, landOf(a).label));
    brief.append(sort);

    const follow = section('Your follow-up');
    let any = false;
    if (text(a.opener)) { part(follow, 'Open with', para(text(a.opener))); any = true; }
    if (questionList(a).length) { part(follow, 'Ask', list(questionList(a))); any = true; }
    if (longDate(a.askOn)) { part(follow, 'When', el('p', null, longDate(a.askOn))); any = true; }
    if (any) brief.append(follow);

    if (text(a.tryIt) || text(a.know) || longDate(a.circle)) {
      const tryThis = section('One thing to try');
      if (text(a.tryIt)) tryThis.append(para(text(a.tryIt)));
      if (text(a.know)) part(tryThis, 'How you’ll know', para(text(a.know)));
      if (longDate(a.circle)) tryThis.append(el('p', null, 'Circle back by ' + longDate(a.circle) + '.'));
      brief.append(tryThis);
    }
    return brief;
  }

  // The note to send is editable on screen. A copy of it prints, so a long note is never cut off.
  function sendSection(a, api) {
    const s = section('A note you could send when you circle back');
    const box = el('textarea', 'send-note no-print');
    box.rows = 3;
    box.maxLength = 500;
    box.value = a.sendNote;
    box.setAttribute('aria-label', 'Note to send when you circle back');
    const printed = el('p', 'brief-text print-only', a.sendNote);
    box.addEventListener('input', () => { api.set('sendNote', box.value); printed.textContent = box.value; });
    s.append(box, printed);
    return s;
  }

  function renderResult(container, a, api) {
    syncQuestions(a);
    const actions = el('div', 'result-actions no-print');
    const print = el('button', 'btn primary', 'Print or save as PDF');
    print.type = 'button';
    print.addEventListener('click', () => window.print());
    const back = el('button', 'btn', 'Edit my answers');
    back.type = 'button';
    back.addEventListener('click', () => api.goTo('tryit'));
    const again = el('button', 'btn', 'Start over');
    again.type = 'button';
    again.addEventListener('click', () => api.restart());
    actions.append(print, back, again);
    const page = reflectionPage(a);
    page.append(sendSection(a, api));
    if (landOf(a)) page.append(el('p', 'closing-line', landOf(a).close));
    container.append(actions,
      el('p', 'small no-print', 'In the print window, choose “Save as PDF” to keep a digital copy, and turn off browser headers and footers for a cleaner page.'),
      page);
  }

  const custom = (id, render, extra) => Object.assign({ id, type: 'custom', render }, extra);
  const steps = [
    { id: 'said', title: 'What was said', nextLabel: 'Continue',
      intro: 'Write it down while it’s fresh, as close to their words as you can. A hard conversation blurs quickly into a general feeling, and the details are what you’ll need later.',
      fields: [
        { id: 'giver', type: 'text', maxlength: 40, optional: true, label: 'Who gave it?',
          hint: 'A first name or a role is enough, like “my manager” or “a peer.” It shows on your page so it reads naturally.' },
        { id: 'said', type: 'textarea', maxlength: 800, label: 'What did they say?',
          hint: 'Their words, as best you remember. For example: “Your updates in the team meeting run long, and people tune out before you get to the ask.”' },
        { id: 'where', type: 'choice', optional: true, label: 'Where did it come up?',
          options: places.map(p => ({ value: p.value, label: p.label })) },
        { id: 'example', type: 'choice', optional: true, label: 'Did they give an example?',
          options: examples }
      ] },
    { id: 'landed', title: 'How it landed', nextLabel: 'Continue',
      intro: 'Your first reaction is information, not a verdict. Naming it can make it easier to set aside while you look at what was actually said.',
      fields: [
        custom('landed', renderLanded),
        note('noteUnfair', 'That’s worth noticing. In the next step, you can pull apart what might still be useful from what doesn’t fit.',
          a => a.landed.includes('unfair') || a.landed.includes('tangled')),
        note('notePersonal', 'Feedback should be about what you do, not who you are. If it was about your work but felt personal, the next step can help you find the work part.',
          a => a.landed.includes('personal')),
        { id: 'landedMore', type: 'textarea', maxlength: 300, optional: true, label: 'Anything else about how it landed?',
          hint: 'For example: “I felt fine in the room and kept replaying it that night.”' },
        note('lineNote', 'If something crossed a line, such as comments about your identity, health or personal life, that isn’t feedback to work on. Talk to HR, or someone you trust where you work.')
      ] },
    { id: 'rings', title: 'What rings true', nextLabel: 'Continue',
      intro: 'Feedback is rarely all right or all wrong. Before you decide, look for the part that might be true, even if it’s small, and be honest about the part that doesn’t fit.',
      fields: [
        { id: 'rings', type: 'textarea', maxlength: 400, optional: true, label: 'What rings true, even a little?',
          hint: 'For example: “My updates have gotten longer since the project grew.”' },
        { id: 'nofit', type: 'textarea', maxlength: 400, optional: true, label: 'What doesn’t fit, and why?',
          hint: 'Stick to what you’ve seen. For example: “The last two updates were short, and people still asked questions after.”' },
        { id: 'unclear', type: 'textarea', maxlength: 300, optional: true, label: 'What’s unclear?',
          hint: 'Vague words are worth flagging, like “take more ownership” or “be more visible.” Ask yourself what it would look like if you were already doing it.' },
        { id: 'landing', type: 'choice', label: 'Where do you land right now?',
          options: lands.map(l => ({ value: l.value, label: l.label })),
          after: 'Any answer is fine. Your page suggests a next step either way.' }
      ] },
    { id: 'ask', title: 'A question to take back', nextLabel: 'Continue',
      intro: 'Going back with a question shows you took it seriously, and it’s often how vague feedback becomes specific. Wait until you’re calm. A day or two later is fine.',
      fields: [
        { id: 'opener', type: 'textarea', maxlength: 400, optional: true, label: 'How you’ll open',
          hint: 'Say it in your own words.' },
        custom('questions', renderQuestions),
        { id: 'askOn', type: 'date', optional: true, label: 'When will you ask?',
          hint: 'Put it on your calendar so it doesn’t slide.' },
        note('writingNote', 'You can reply in writing, but a short conversation usually gets you a clearer answer.',
          a => a.where === 'writing')
      ] },
    { id: 'tryit', title: 'One thing to try',
      intro: 'Pick one change that’s small enough to start this week. One change you actually make does more than five you mean to make.',
      fields: [
        custom('tryIt', renderTry, { validate: validateTry }),
        { id: 'know', type: 'textarea', maxlength: 300, optional: true, label: 'How will you know it’s working?',
          hint: 'Something you or they could notice. For example: “Fewer follow-up questions after my updates.”' },
        { id: 'circle', type: 'date', optional: true, label: 'When will you circle back with them?',
          hint: 'A short note works: what you’ve tried and how it’s going. It shows you took the feedback seriously.' }
      ] }
  ];

  function initialAnswers() {
    return { giver: '', said: '', where: '', example: '', landed: [], landedMore: '',
      rings: '', nofit: '', unclear: '', landing: '',
      opener, questions: alwaysQuestions(), seen: [], askOn: '',
      tryIt: '', know: '', circle: plusDays(iso(new Date()), 14), sendNote };
  }
  const isDirty = a => JSON.stringify(a) !== JSON.stringify(initialAnswers());

  return { steps, initialAnswers, isDirty, renderResult,
    copy: [{ label: 'Copy reflection', done: 'Reflection copied.' }],
    resultTitle: 'Your reflection', finishLabel: 'See my reflection' };
})();
