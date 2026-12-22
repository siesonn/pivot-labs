'use strict';
/*
  Conflict Conversation Planner content: what's happening, the safety check, the situation questions,
  the five ways to step in, the routing, and the plan.
  Shared engines: assets/js/guided-planner.js (the steps) and
  assets/js/situation-picker.js (the questions, the suggestion card, and the choice).

  Credits (About this tool and Sources only): choosing how much to step in, by guiding the process,
  deciding the outcome or both, comes from Sheppard (1984) and Elangovan (1995). Conflict about the work,
  about who does what, and about how people treat each other comes from Jehn (1995, 1997), with
  de Wit, Greer and Jehn (2012). Hearing both sides first follows Jehn, Rispens and Thatcher (2010).
  Describing the problem as an outsider would comes from Stone, Patton and Heen (1999). Asking what
  matters to each person comes from Fisher and Ury (1981). Separate meetings first, the HR check and
  check-back dates are common practice. Not used: Thomas-Kilmann, TKI or its five modes, Crucial
  Conversations, Elangovan's strategy names, "third story."

  Bias Check: no names are asked for, and nothing asks the leader to judge either person. Hints ask for
  what happened, not what people are like. The same answers always give the same suggestion.
  Harassment, discrimination, threats or safety stop the planner and point to HR. Nothing is stored.
  Plan: builds/conflict-conversation-planner/plan.md in the project files (owner approved Dec 12, 2026).
*/
const ConflictPlanner = (() => {
  const el = GuidedPlanner.el;
  const text = value => (value || '').trim();
  const stop = value => {
    const s = text(value);
    return s && !/[.!?”"]$/.test(s) ? s + '.' : s;
  };
  const cap = value => value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
  const lower = value => value ? value.charAt(0).toLowerCase() + value.slice(1) : value;

  const HR_STOP = 'This needs more than a conversation with the two of them. Talk with HR, or whoever handles these concerns where you work, before you do anything else. They can tell you what to do next and what not to do on your own. This planner isn’t built for that, so it stops here.';
  const HR_UNSURE = 'If you’re not sure, check with HR, or whoever handles this where you work, before you talk with either of them. You can keep planning while you wait to hear back.';
  const HR_PLAN = 'You weren’t sure whether this involves harassment, discrimination, threats or safety. Check with HR, or whoever handles this where you work, before you talk with either of them.';

  // The five ways to step in, light to hands-on.
  const approaches = [
    { id: 'talk', title: 'Encourage them to talk it through',
      summary: 'Let each of them know you’ve noticed, and that you trust them to work it out.',
      bestFor: 'When it’s new, it’s about the work, and they haven’t tried yet.',
      tips: ['Say what you’ve noticed in a sentence, with no blame.', 'Tell them to come back to you if it stays stuck.'],
      next: 'hear' },
    { id: 'hear', title: 'Hear each of them first',
      summary: 'Meet with each one on their own, and listen before you decide anything.',
      bestFor: 'When you’ve heard one side or heard it secondhand, or you’re not sure what it’s about.',
      tips: ['Ask both of them the same questions, so neither feels singled out.', 'Listen, and don’t promise an outcome yet.'],
      next: 'together' },
    { id: 'together', title: 'Bring them together and guide the talk',
      summary: 'You guide how the talk goes. They work out what happens next.',
      bestFor: 'When they’ve tried on their own, or it keeps coming back.',
      tips: ['Meet with each one first, so nothing in the room is a surprise.', 'End with one next step that each of them says out loud.'],
      next: 'hr' },
    { id: 'roles', title: 'Clear up who does what',
      summary: 'Sit down with both of them and agree who owns each piece, and by when.',
      bestFor: 'When the friction comes from unclear roles, handoffs or deadlines.',
      tips: ['Talk about the tasks, not about who dropped what.', 'Write down what you agree, and share it with both of them.'],
      next: 'together' },
    { id: 'decide', title: 'Make the call, then explain it',
      summary: 'Decide the part that’s yours to decide. Tell them both together, and say why.',
      bestFor: 'When the work is stuck on a decision only you can make.',
      tips: ['Decide only what’s yours to decide. Leave how they work together to them.', 'Explain your reasons, and listen to their concerns before you close.'],
      next: 'together' }
  ];
  const find = id => approaches.find(x => x.id === id) || null;
  const nextStep = id => {
    const n = find(id).next;
    return n === 'hr' ? 'talk with HR or your own manager about what to do next' : lower(find(n).title);
  };

  const AGAIN = 'so it needs more than a nudge. You guide the talk. They decide what happens next, so the plan is theirs.';

  // Which way to step in the answers point to. Checked in this order.
  function route(a) {
    if (!a.about || !a.source || !a.length || !a.tried || !a.decision) return null;
    if (a.decision === 'yes') return 'decide';
    if (a.about === 'roles') return 'roles';
    if (a.source === 'other' || a.source === 'one' || a.about === 'unsure') return 'hear';
    if (a.tried === 'yes' || a.length === 'months') return 'together';
    if (a.about === 'treat') return 'hear';
    return 'talk';
  }

  function baseReason(a, id) {
    switch (id) {
      case 'decide': return 'Part of this is a decision that’s yours to make. While it’s open, they’re left to argue it out. Make the call, explain why, and then help them work together on the rest.';
      case 'roles': return 'It sounds like the friction comes from how the work is set up, not from either of them. Agreeing who does what often takes the heat out of it.';
      case 'hear':
        if (a.source === 'other') return 'You heard about it from someone else. Hear from each of them before you decide what to do.';
        if (a.source === 'one') return 'So far you’ve heard one side. People in the same disagreement often see it very differently, so hear from the other person before you decide anything.';
        if (a.about === 'unsure') return 'It isn’t clear yet what it’s about. Talking with each of them on their own is the quickest way to find out.';
        return 'When it’s about how they treat each other, it’s easy for one of them to feel singled out. Start by hearing each one on their own.';
      case 'together': return (a.tried === 'yes' ? 'They’ve tried on their own, ' : 'It keeps coming back, ') + AGAIN;
      default: return 'It’s about the work, and it’s still early. Disagreeing about the work isn’t always a bad thing. Give them the first chance to sort it out.';
    }
  }

  function suggest(a) {
    const id = route(a);
    if (!id) return null;
    const extra = a.decision === 'unsure' && id !== 'decide' ? ' If part of this turns out to be your call, make it soon, so they aren’t left to argue it out.' : '';
    return { id, reason: baseReason(a, id) + extra };
  }

  const picker = SituationPicker.create({
    options: approaches.map(x => ({ id: x.id, title: x.title, summary: x.summary, bestFor: x.bestFor })),
    suggest,
    questions: [
      { id: 'about', type: 'choice', label: 'What does it seem to be mostly about?', options: [
        { value: 'work', label: 'The work itself: what to do, or how to do it.' },
        { value: 'roles', label: 'Who does what, or when it’s due.' },
        { value: 'treat', label: 'How they talk to or treat each other.' },
        { value: 'unsure', label: 'A mix, or I’m not sure.' }
      ] },
      { id: 'source', type: 'choice', label: 'How do you know about it?', options: [
        { value: 'saw', label: 'I’ve seen it myself.' },
        { value: 'one', label: 'One of them told me.' },
        { value: 'both', label: 'Both of them told me.' },
        { value: 'other', label: 'Someone else told me.' }
      ] },
      { id: 'length', type: 'choice', label: 'How long has it been going on?', options: [
        { value: 'new', label: 'It just started.' },
        { value: 'weeks', label: 'A few weeks.' },
        { value: 'months', label: 'Months, or it keeps coming back.' }
      ] },
      { id: 'tried', type: 'choice', label: 'Have they tried to sort it out between them?', options: [
        { value: 'no', label: 'Not yet, as far as I know.' },
        { value: 'yes', label: 'Yes, and it didn’t work.' },
        { value: 'unknown', label: 'I don’t know.' }
      ] },
      { id: 'decision', type: 'choice', label: 'Is part of it a decision that’s yours to make?',
        hint: 'For example, which project comes first, or who gets a shared resource.', options: [
          { value: 'yes', label: 'Yes.' },
          { value: 'no', label: 'No.' },
          { value: 'unsure', label: 'I’m not sure.' }
        ] }
    ]
  });

  // The stop box shown when the answer is "Yes, or it might be." It keeps the planner from going on.
  const hrStop = {
    id: 'hrStop', type: 'custom', showIf: a => a.safety === 'yes',
    render(wrap, api) {
      const box = el('div', 'stop-box');
      box.setAttribute('role', 'note');
      box.append(el('h3', null, 'Talk with HR first'), el('p', null, HR_STOP));
      const again = el('button', 'btn', 'Start over');
      again.type = 'button';
      again.id = 'hr-restart';
      again.addEventListener('click', () => api.restart());
      box.append(again, api.errorSlot('err-hrStop'));
      wrap.append(box);
    },
    validate: a => (a.safety === 'yes'
      ? [{ errorId: 'err-hrStop', focusId: 'hr-restart', message: 'This planner stops here. Talk with HR, or whoever handles this where you work, before you go further.' }]
      : [])
  };

  // Questions to ask, by approach. Each list can be added to with your own.
  const hearQuestions = [
    { value: 'side', label: 'What’s been happening, from your side?' },
    { value: 'matters', label: 'What matters most to you here?' },
    { value: 'help', label: 'What would help you two work well together?' },
    { value: 'other', label: 'How do you think the other person sees it?' }
  ];
  const rules = [
    { value: 'one', label: 'One person talks at a time.' },
    { value: 'what', label: 'Talk about what happened, not about each other.' },
    { value: 'matters', label: 'Each of you says what matters most before anyone suggests a fix.' },
    { value: 'private', label: 'What’s said here stays here.' }
  ];
  const togetherQuestions = [
    { value: 'matters', label: 'What matters most to each of you?' },
    { value: 'try', label: 'What could each of you try?' },
    { value: 'first', label: 'What will each of you do first?' }
  ];
  const on = (...ids) => a => ids.includes(a.approach);
  const picked = (list, values) => list.filter(o => (values || []).includes(o.value)).map(o => o.label);

  // Check-back dates, counted from today.
  const checks = [
    { value: 'week', label: 'In a week', add: d => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7) },
    { value: 'two', label: 'In two weeks', add: d => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 14) },
    { value: 'month', label: 'In a month', add: d => new Date(d.getFullYear(), d.getMonth() + 1, d.getDate()) }
  ];
  const fmt = d => d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  function checkDate(a, today) {
    const c = checks.find(x => x.value === a.check) || checks[1];
    return fmt(c.add(today || new Date()));
  }

  const steps = [
    {
      id: 'happening',
      title: 'What’s happening',
      intro: 'Start with what you’ve seen or heard. No names needed.',
      fields: [
        { id: 'seen', type: 'textarea', maxlength: 600, label: 'What have you seen or heard?',
          hint: 'Describe what happened, the way a video would. Leave out what you think they’re like.',
          placeholder: 'In the last two team meetings, they talked over each other about the launch date.',
          error: 'Add what you’ve seen or heard, so the plan has something to work from.' },
        { id: 'safety', type: 'choice', label: 'Is any of this about harassment, discrimination, threats or someone’s safety?',
          options: [
            { value: 'no', label: 'No.' },
            { value: 'yes', label: 'Yes, or it might be.' },
            { value: 'unsure', label: 'I’m not sure.' }
          ],
          note: a => (a.safety === 'unsure' ? HR_UNSURE : ''),
          error: 'Choose an answer, so the plan fits.' },
        hrStop
      ]
    },
    {
      id: 'situation',
      title: 'What’s going on',
      intro: 'Your best guess is fine. It may change once you hear from them.',
      fields: picker.questions
    },
    {
      id: 'say',
      title: 'What you’ll say',
      intro: 'Here’s a way to step in that fits your answers, and why. You can choose another. Then plan what you’ll say.',
      nextLabel: 'See my plan',
      fields: [
        picker.field({ id: 'approach', pickedKey: 'approachPicked', legend: 'How will you step in?' }),
        { id: 'describe', type: 'textarea', maxlength: 400, label: 'How will you describe it?',
          hint: 'Describe the problem the way someone outside it would, without taking a side.',
          placeholder: 'There’s a disagreement about the launch date, and it’s showing up in meetings.',
          after: 'Leave out words like difficult or stubborn, and guesses about why. You’ll hear why when you ask.',
          error: 'Add how you’ll describe it, so you have words ready.' },
        { id: 'sayEach', type: 'textarea', optional: true, maxlength: 400, showIf: on('talk'),
          label: 'What will you say to each of them?',
          placeholder: 'I trust you two to work this out. If it stays stuck, come to me and we’ll sort it out together.' },
        { id: 'askEach', type: 'multi', optional: true, showIf: on('hear'), label: 'What will you ask each of them?',
          hint: 'Pick any.', options: hearQuestions,
          default: () => ['side', 'matters'], keepEmpty: true },
        { id: 'open', type: 'textarea', optional: true, maxlength: 400, showIf: on('together'), label: 'How will you open?',
          hint: 'Say what you’re both there to do.',
          placeholder: 'I’d like us to find a way to work on the launch that works for both of you.' },
        { id: 'rules', type: 'multi', optional: true, showIf: on('together'), label: 'Ground rules to agree at the start',
          hint: 'Pick any.', options: rules, default: () => ['one', 'what', 'matters'], keepEmpty: true },
        { id: 'askBoth', type: 'multi', optional: true, showIf: on('together'), label: 'What will you ask?',
          hint: 'Pick any.', options: togetherQuestions, default: () => ['matters', 'try', 'first'], keepEmpty: true },
        { id: 'ownQuestion', type: 'text', optional: true, maxlength: 200, showIf: on('hear', 'together'),
          label: 'Your own question', hint: 'Add one more, if you like.' },
        { id: 'unclear', type: 'textarea', optional: true, maxlength: 400, showIf: on('roles'),
          label: 'Which tasks or handoffs are unclear?', placeholder: 'Who signs off on the launch date.',
          after: 'The Role Clarity Builder can help you sort out who does what.' },
        { id: 'deciding', type: 'textarea', maxlength: 300, showIf: on('decide'), label: 'What are you deciding?',
          placeholder: 'The client launch comes before the internal update.',
          error: 'Add what you’re deciding.' },
        { id: 'why', type: 'textarea', optional: true, maxlength: 400, showIf: on('decide'), label: 'Why?',
          hint: 'One or two sentences.' },
        { id: 'leave', type: 'textarea', optional: true, maxlength: 300, showIf: on('decide'), label: 'What will you leave to them?',
          placeholder: 'How they hand work over from here.' },
        { id: 'check', type: 'choice', label: 'When will you check back?', default: () => 'two',
          options: checks.map(c => ({ value: c.value, label: c.label })) },
        { id: 'better', type: 'textarea', optional: true, maxlength: 300, label: 'What would tell you it’s getting better?',
          placeholder: 'They raise concerns with each other first, before they come to me.' }
      ]
    }
  ];

  const KEEP = [
    'Stay neutral. Don’t side with either of them in front of the other, or in front of the team.',
    'Keep what each of them tells you private, unless they say it’s okay to share.',
    'If it turns out to involve harassment, discrimination, threats or safety, stop and talk with HR, or whoever handles this where you work.'
  ];

  // Everything the plan says, in order. Used on screen, in print and in Copy plan.
  function plan(a, today) {
    const chosen = find(a.approach) || find(route(a));
    const s = suggest(a);
    const why = s && s.id === chosen.id ? s.reason : 'You chose this one. It fits best ' + lower(chosen.bestFor);
    const own = text(a.ownQuestion) ? cap(text(a.ownQuestion)) : '';
    const detail = [];
    if (chosen.id === 'talk' && text(a.sayEach)) detail.push({ label: 'What you’ll say to each of them', say: stop(a.sayEach) });
    if (chosen.id === 'hear') {
      const qs = picked(hearQuestions, a.askEach).concat(own ? [own] : []);
      if (qs.length) detail.push({ label: 'What you’ll ask each of them', list: qs });
    }
    if (chosen.id === 'together') {
      if (text(a.open)) detail.push({ label: 'How you’ll open', say: stop(a.open) });
      const r = picked(rules, a.rules);
      if (r.length) detail.push({ label: 'Ground rules to agree at the start', list: r });
      const qs = picked(togetherQuestions, a.askBoth).concat(own ? [own] : []);
      if (qs.length) detail.push({ label: 'What you’ll ask', list: qs });
    }
    if (chosen.id === 'roles' && text(a.unclear)) detail.push({ label: 'What’s unclear', text: stop(a.unclear) });
    if (chosen.id === 'decide') {
      detail.push({ label: 'What you’re deciding', text: stop(a.deciding) });
      if (text(a.why)) detail.push({ label: 'Why', text: stop(a.why) });
      if (text(a.leave)) detail.push({ label: 'What you’ll leave to them', text: stop(a.leave) });
    }
    return {
      chosen, why, detail,
      unsure: a.safety === 'unsure',
      check: 'Check back on ' + checkDate(a, today) + '. Ask each of them how it’s going. If it isn’t better, try the next step up: ' + nextStep(chosen.id) + '.',
      better: text(a.better) ? stop(cap(text(a.better))) : ''
    };
  }

  function plainText(a) {
    const p = plan(a);
    const out = ['Your plan', ''];
    if (p.unsure) out.push(HR_PLAN, '');
    out.push('What you’ve seen: ' + stop(a.seen), '', 'Start with: ' + p.chosen.title, p.why);
    p.chosen.tips.forEach(t => out.push('- ' + t));
    if (p.chosen.id === 'roles') out.push('The Role Clarity Builder can help you sort out who does what.');
    out.push('', 'How you’ll describe it: “' + stop(a.describe) + '”');
    p.detail.forEach(d => {
      if (d.list) { out.push('', d.label); d.list.forEach(x => out.push('- ' + x)); }
      else out.push('', d.label + ': ' + (d.say ? '“' + d.say + '”' : d.text));
    });
    out.push('', 'Checking back', p.check);
    if (p.better) out.push('What would tell you it’s getting better: ' + p.better);
    out.push('', 'Keep in mind');
    KEEP.forEach(k => out.push('- ' + k));
    return out.join('\n');
  }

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
  const labelled = (label, value) => {
    const p = el('p', 'plan-line');
    p.append(el('strong', null, label + ' '), value);
    return p;
  };
  const listOf = items => {
    const ul = el('ul');
    items.forEach(t => ul.append(el('li', null, t)));
    return ul;
  };

  function renderResult(container, a, api) {
    const p = plan(a);
    const head = el('div', 'result-head no-print');
    head.append(el('p', 'eyebrow', 'Your plan'), el('h2', null, 'Your conversation plan'),
      el('p', null, 'This plan is for you, not to hand to either of them. Use Edit to change anything, then copy it or print it.'));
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

    // If the browser won't copy, show the text so it can be copied by hand.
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
      el('p', 'small no-print', 'Printed plans include what you typed. Keep yours private. In the print window, choose “Save as PDF” to keep a digital copy, and turn off browser headers and footers for a cleaner page.'),
      fallback);

    const today = new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
    const brief = el('article', 'brief');
    brief.setAttribute('aria-label', 'My conversation plan');
    const brand = el('div', 'brief-brand', 'Pivot Labs');
    brand.append(el('span', null, 'Navigating Everyday Leadership'));
    const top = el('div', 'brief-top');
    const titleWrap = el('div');
    titleWrap.append(el('p', 'eyebrow', 'Conflict Conversation Planner'), el('h3', 'brief-title', 'Your conversation plan'),
      el('p', 'brief-meta', 'Made ' + today + '.'));
    top.append(titleWrap);
    brief.append(brand, top);

    if (p.unsure) {
      const n = el('p', 'plan-hr');
      n.append(el('strong', null, 'Check with HR first. '), HR_PLAN);
      brief.append(n);
    }

    const s0 = section('What you’ve seen', 0, api, 'what you’ve seen');
    s0.append(el('p', 'plan-line', stop(a.seen)));
    brief.append(s0);

    const s1 = section('Start with: ' + p.chosen.title, 2, api, 'how you’ll step in');
    s1.append(el('p', 'plan-why', p.why), listOf(p.chosen.tips));
    if (p.chosen.id === 'roles') {
      const line = el('p', 'plan-link');
      const link = el('a', null, 'Role Clarity Builder');
      link.href = '../role-clarity-builder/index.html';
      line.append('The ', link, ' can help you sort out who does what.');
      s1.append(line);
    }
    brief.append(s1);

    const s2 = section('What you’ll say', 2, api, 'what you’ll say');
    s2.append(el('p', 'plan-label', 'How you’ll describe it'), el('p', 'plan-say', '“' + stop(a.describe) + '”'));
    p.detail.forEach(d => {
      s2.append(el('p', 'plan-label', d.label));
      if (d.list) s2.append(listOf(d.list));
      else if (d.say) s2.append(el('p', 'plan-say', '“' + d.say + '”'));
      else s2.append(el('p', 'plan-line', d.text));
    });
    brief.append(s2);

    const s3 = section('Checking back', 2, api, 'when you’ll check back');
    s3.append(el('p', null, p.check));
    if (p.better) s3.append(labelled('What would tell you it’s getting better:', p.better));
    brief.append(s3);

    const s4 = section('Keep in mind', null, api, '');
    s4.append(listOf(KEEP));
    brief.append(s4);

    const end = el('div', 'brief-end');
    const foot = el('footer', 'brief-foot');
    foot.append(el('p', null, 'There’s no single proven way to help two people who aren’t getting along. Use this as a starting point, and adjust it as you learn more.'));
    foot.append(el('p', null, 'Made with the Pivot Labs Conflict Conversation Planner tool · ' + today));
    end.append(foot);
    brief.append(end);
    container.append(brief);
  }

  function initialAnswers() {
    return { seen: '', safety: '',
      about: '', source: '', length: '', tried: '', decision: '',
      approach: '', approachPicked: false, describe: '', sayEach: '', askEach: null, open: '', rules: null, askBoth: null,
      ownQuestion: '', unclear: '', deciding: '', why: '', leave: '', check: '', better: '' };
  }
  const blank = JSON.stringify({ ...initialAnswers() });
  const quiet = a => ({ ...a, check: '', askEach: null, rules: null, askBoth: null });
  const isDirty = a => JSON.stringify(quiet(a)) !== JSON.stringify(quiet(JSON.parse(blank)));

  return { steps, initialAnswers, isDirty, renderResult, resultTitle: 'Your plan', finishLabel: 'See my plan',
    // Exposed for testing.
    suggest, route, plan, plainText, approaches, checkDate };
})();
