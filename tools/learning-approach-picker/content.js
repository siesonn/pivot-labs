'use strict';
/*
  Learning Approach Picker content: the need, the situation questions, the nine approaches,
  the routing, and the plan.
  Shared engines: assets/js/guided-planner.js (the steps) and
  assets/js/situation-picker.js (the questions, the suggestion card, and the choice).

  Credits (About this tool and Sources only): the order of the questions and "could they do it if
  they really had to?" come from Mager and Pipe, Analyzing Performance Problems (1970; 1997).
  Looking at information, tools and what happens when people do it right, before skills, comes from
  Gilbert, Human Competence (1978). When a job aid fits comes from Rossett and Schafer (2007).
  Feedback tips follow Kluger and DeNisi (1996); "fix the setup too" follows Blume and colleagues (2010).
  The rest is common practice. Method names (Behavior Engineering Model, action mapping) are not used.
  No "75 to 85%" figure anywhere: it rests on opinion surveys, so the copy says "often."
  Slide 58 of the infographic set was inspiration only; its wording and layout are not used.

  Bias Check: every question is about how the work is set up, never about the people.
  The "get in the way" choices name the setup, not attitudes. The same answers always give
  the same suggestion. Nothing is stored.
  Plan: builds/learning-solutions-guide/plan.md in the project files (owner approved Dec 12, 2026).
*/
const LearningApproachPicker = (() => {
  const el = GuidedPlanner.el;
  const text = value => (value || '').trim();
  const stop = value => {
    const s = text(value);
    return s && !/[.!?]$/.test(s) ? s + '.' : s;
  };
  const cap = value => value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
  const lower = value => value ? value.charAt(0).toLowerCase() + value.slice(1) : value;

  const tools = {
    roleClarity: { name: 'Role Clarity Builder', href: '../role-clarity-builder/index.html', before: 'If it’s about who owns what, the ' },
    rootCause: { name: 'Root Cause Finder', href: '../root-cause-finder/index.html', before: 'To find what’s in the way, try the ' },
    feedback: { name: 'Feedback Conversation Planner', href: '../feedback-conversation-planner/index.html', before: 'To plan the conversation, try the ' },
    coaching: { name: 'Coaching Approach Picker', href: '../coaching-approach-picker/index.html', before: 'To plan a coaching conversation, try the ' }
  };

  // The nine approaches, simplest first. Titles read as things to do.
  const approaches = [
    { id: 'expect', title: 'Make what’s expected clear',
      bestFor: 'When people aren’t sure what good looks like.',
      tips: ['Say what good looks like, with one real example.', 'Tell them why it matters, and by when.'],
      tool: 'roleClarity' },
    { id: 'obstacles', title: 'Clear what’s in the way',
      bestFor: 'When the tools, time or information they need aren’t there.',
      tips: ['Ask two or three people what slows them down. They usually know.', 'Fix one thing, then check again.'],
      tool: 'rootCause' },
    { id: 'easier', title: 'Make the right way the easy way',
      bestFor: 'When the old way is easier, or doing it well goes unnoticed.',
      tips: ['Cut a step, or make the right way the default.', 'When someone does it well, say so.'] },
    { id: 'feedback', title: 'Let them know how they’re doing',
      bestFor: 'When people don’t find out how they did until much later.',
      tips: ['Tell them soon after, while they still remember it.', 'Talk about the work, not the person.'],
      tool: 'feedback' },
    { id: 'jobaid', title: 'Give them a job aid',
      bestFor: 'When it comes up rarely, and the steps are easy to forget.',
      tips: ['Make a short checklist or list of steps, with one example.', 'Put it where the work happens, so it’s there when they need it.'] },
    { id: 'practice', title: 'Set up practice',
      bestFor: 'When they used to know how, and it’s been a while.',
      tips: ['Give them a few chances to do it again soon, on real work.', 'Have someone who knows it watch once and tell them how it went.'] },
    { id: 'coaching', title: 'Coach them on the job',
      bestFor: 'When one or a few people need it, or some can already show the others.',
      tips: ['Pair them with someone who does it well.', 'Meet briefly after each try to talk about what worked.'],
      tool: 'coaching' },
    { id: 'training', title: 'Plan training',
      bestFor: 'When a group needs to learn something they’ve never done.',
      tips: ['Write what they’ll be able to do by the end.', 'Build in practice, and plan support for after.'] },
    { id: 'findout', title: 'Find out more first',
      bestFor: 'When you can’t tell yet whether they could do it.',
      tips: ['Pick two ways to check from the list below.', 'Then come back and answer the questions again.'] }
  ];

  // How to find out: shown only on the "Find out more first" result (owner card, Dec 16).
  // Ways and "mix them" draw on Newstrom and Lilyquist (1979); grouping by what's happening / why is common practice.
  // No ratings or scores of people. Plan: builds/learning-find-out/plan.md.
  const FIND_INTRO = 'Each way shows part of the picture.';
  const FIND_GROUPS = [
    { title: 'Shows what’s happening', ways: [
      { title: 'Watch the work.', good: 'seeing what really happens, step by step.', misses: 'people work differently when someone’s watching. One visit can also be a fluke.' },
      { title: 'Look at the work itself.', good: 'patterns over time, like errors, redos or wait times. Stick to things you can count.', misses: 'it shows what’s happening, not why.' },
      { title: 'Try a short task together.', good: 'answering the big question. Could they do it if they really had to?', misses: 'a calm try isn’t a busy day. Make it about the task, not a test of them.' }
    ] },
    { title: 'Tells you why', ways: [
      { title: 'Ask a few people who see the work.', good: 'what gets in the way, from more than one angle.', misses: 'you hear what they think, and people tend to be polite.' },
      { title: 'Ask the person.', good: 'what makes it hard, from the one who does it.', misses: 'they may not say they’re stuck, especially to you. Try “Walk me through the last time you did it.” Skip “Do you need training?” because it assumes the answer.' }
    ] }
  ];
  const FIND_TIP = 'Use two, not one. Each way misses something. Pair one that shows what’s happening with one that tells you why.';
  const wayText = w => 'Good for: ' + w.good + ' Misses: ' + w.misses;
  const find = id => approaches.find(x => x.id === id) || null;

  const SKILL = ['jobaid', 'practice', 'coaching', 'training'];
  const NOT_SKILL = 'They could do it if they had to, so it isn’t a skill gap. ';

  // Which approach the answers point to first. Checked in the order the questions run.
  function route(a) {
    if (!a.expect || !a.could || !a.often || !a.size) return null;
    const blocks = a.blocks || [];
    if (a.expect === 'no') return 'expect';
    if (a.could === 'yes') {
      if (blocks.includes('tools')) return 'obstacles';
      if (blocks.includes('harder') || blocks.includes('unnoticed')) return 'easier';
      return 'feedback';
    }
    if (a.could === 'used') return a.often === 'rare' ? 'jobaid' : 'practice';
    if (a.could === 'some') return 'coaching';
    if (a.could === 'never') {
      if (a.often === 'rare') return 'jobaid';
      if (a.size === 'one') return 'coaching';
      return 'training';
    }
    return 'findout';
  }

  function baseReason(a, id) {
    const blocks = a.blocks || [];
    switch (id) {
      case 'expect': return 'It isn’t clear what’s expected yet. People can’t hit a target they can’t see, so start there.';
      case 'obstacles': return NOT_SKILL + 'Something at work is in the way, and clearing it will help more than training.';
      case 'easier': {
        const why = blocks.includes('harder') && blocks.includes('unnoticed') ? 'Right now the old way is easier, and doing it well goes unnoticed.'
          : blocks.includes('harder') ? 'Right now the old way is easier.' : 'Right now, doing it well goes unnoticed.';
        return NOT_SKILL + why + ' Change that, and people are more likely to do it the right way.';
      }
      case 'feedback': return NOT_SKILL + 'People often don’t know they’re off track until someone tells them.';
      case 'jobaid': return a.could === 'used'
        ? 'They used to know how, and it doesn’t come up often. A job aid gives them the steps when they need them.'
        : 'They’ve never learned how, and it doesn’t come up often. A job aid may be enough. If it takes judgment, not just steps, plan training instead.';
      case 'practice': return 'They used to know how. A few chances to do it again, with someone telling them how it went, usually bring it back.';
      case 'coaching': return a.could === 'some'
        ? 'Some people can already do it. Let them show the others. That’s often quicker than a course.'
        : 'One person needs to learn something new. Learning on the job, with someone who knows it, is often quicker than a course.';
      case 'training': return 'They’ve never learned how, and several people need it. That’s what training is for.';
      default: return 'It isn’t clear yet whether they could do it. That’s the question that matters most, so find out first.';
    }
  }

  function suggest(a) {
    const id = route(a);
    if (!id) return null;
    const extra = [];
    if ((a.expect === 'some' || a.expect === 'unsure') && id !== 'expect') extra.push('It’s also worth making sure everyone knows what’s expected.');
    if ((a.blocks || []).length && SKILL.includes(id)) extra.push('Building the skill won’t fix what’s in the way at work. Fix that too, or the new skill won’t stick.');
    return { id, reason: [baseReason(a, id), ...extra].join(' ') };
  }

  // Other approaches the answers point to, besides the one chosen. Each shows its first tip.
  function alsoWorth(a, chosenId) {
    const blocks = a.blocks || [];
    const ids = [];
    if (a.expect === 'some' || a.expect === 'unsure') ids.push('expect');
    if (blocks.includes('tools')) ids.push('obstacles');
    if (blocks.includes('harder') || blocks.includes('unnoticed')) ids.push('easier');
    if (blocks.includes('late')) ids.push('feedback');
    return ids.filter(id => id !== chosenId).map(find);
  }

  const picker = SituationPicker.create({
    options: approaches.map(x => ({ id: x.id, title: x.title, bestFor: x.bestFor })),
    suggest,
    questions: [
      { id: 'expect', type: 'choice', label: 'Do they know what’s expected?', options: [
        { value: 'yes', label: 'Yes, it’s been made clear.' },
        { value: 'some', label: 'Some do, and some don’t.' },
        { value: 'no', label: 'Not really, or it changed recently.' },
        { value: 'unsure', label: 'I’m not sure.' }
      ] },
      { id: 'could', type: 'choice', label: 'If they really had to, could they do it today?',
        hint: 'Picture a time it really mattered. Would they get it right?', options: [
          { value: 'yes', label: 'Yes, they could.' },
          { value: 'used', label: 'They used to, but it’s been a while.' },
          { value: 'some', label: 'Some could, and some couldn’t.' },
          { value: 'never', label: 'No. They’ve never learned how.' },
          { value: 'unsure', label: 'I’m not sure.' }
        ] },
      { id: 'blocks', type: 'multi', optional: true, label: 'Does anything at work get in the way?',
        hint: 'Pick any. These are about how the work is set up, not about the people. Leave it blank if nothing does.', options: [
          { value: 'tools', label: 'They don’t have the tools, time or information they need.' },
          { value: 'harder', label: 'The right way is slower or harder than the old way.' },
          { value: 'unnoticed', label: 'Doing it well goes unnoticed.' },
          { value: 'late', label: 'They don’t find out how they did until much later, if at all.' }
        ] },
      { id: 'often', type: 'choice', label: 'How often does it come up?', options: [
        { value: 'daily', label: 'Most days.' },
        { value: 'weeks', label: 'Every few weeks.' },
        { value: 'rare', label: 'Rarely, and the steps are easy to forget.' }
      ] },
      { id: 'size', type: 'choice', label: 'How many people need it?', options: [
        { value: 'one', label: 'One person.' },
        { value: 'few', label: 'A few people.' },
        { value: 'many', label: 'A whole team or more.' }
      ] }
    ]
  });

  // Check-back dates, counted from today.
  const checks = [
    { value: 'two', label: 'In two weeks', add: d => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 14) },
    { value: 'month', label: 'In a month', add: d => new Date(d.getFullYear(), d.getMonth() + 1, d.getDate()) },
    { value: 'twomonths', label: 'In two months', add: d => new Date(d.getFullYear(), d.getMonth() + 2, d.getDate()) }
  ];
  const fmt = d => d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  function checkDate(a, today) {
    const c = checks.find(x => x.value === a.check) || checks[1];
    return fmt(c.add(today || new Date()));
  }

  const steps = [
    {
      id: 'need',
      title: 'The need',
      intro: 'Start with what people should be doing. Only the first box is needed.',
      fields: [
        { id: 'should', type: 'textarea', maxlength: 300, label: 'What should people be doing?',
          hint: 'Describe something you could see or hear, like “update the customer record before the call ends.”',
          error: 'Add what people should be doing, so the plan has something to work from.' },
        { id: 'now', type: 'textarea', optional: true, maxlength: 300, label: 'What’s happening now?',
          hint: 'A sentence is plenty.', placeholder: 'Records get updated a day or two later, if at all.' },
        // December 13, 2026 (owner's call): her second consult question, so the plan starts from what's already been done.
        { id: 'tried', type: 'textarea', optional: true, maxlength: 300, label: 'What’s been tried so far?',
          hint: 'A sentence is plenty. If nothing has, that’s worth knowing too.', placeholder: 'A reminder email went out last month.' },
        { id: 'who', type: 'text', optional: true, maxlength: 60, label: 'Who’s it for?',
          hint: 'For example, “new team leads.” It shows in your heading and printout.' },
        { id: 'asker', type: 'text', optional: true, maxlength: 60, label: 'Who asked for this?',
          hint: 'If someone asked for training, note who. You’ll want to share what you find with them. It might be you.',
          placeholder: 'my director' }
      ]
    },
    {
      id: 'situation',
      title: 'What’s going on',
      intro: 'Answer for most of the people involved. If it’s a mix, pick the closest.',
      fields: picker.questions
    },
    {
      id: 'approach',
      title: 'Your approach',
      intro: 'Here’s the approach that fits your answers, and why. You can choose another.',
      nextLabel: 'See my plan',
      fields: [
        picker.field({ id: 'approach', pickedKey: 'approachPicked', legend: 'Which one will you start with?' }),
        { id: 'first', type: 'text', optional: true, maxlength: 160, label: 'What will you do first?',
          hint: 'One small thing you can do this week.', placeholder: 'Ask three people what slows them down.' },
        { id: 'check', type: 'choice', label: 'When will you check back?', default: () => 'month',
          options: checks.map(c => ({ value: c.value, label: c.label })) }
      ]
    }
  ];

  // Plain sentences for each part of the plan. Used on screen, in print and in Copy plan.
  function plan(a, today) {
    const chosen = find(a.approach) || find(route(a));
    const s = suggest(a);
    const why = s && s.id === chosen.id ? s.reason : 'You chose this one. It fits best ' + lower(chosen.bestFor);
    const asker = text(a.asker);
    let share = '';
    if (asker) {
      if (chosen.id === 'training') share = 'Share this plan with ' + asker + ', and agree on what success looks like.';
      else if (chosen.id === 'findout') share = 'Share what you found with ' + asker + '. You could say: “I looked into it, and I want to find out one thing before we build anything: could they do it if they really had to?”';
      else share = 'Share what you found with ' + asker + '. You could say: “I looked into what’s getting in the way. Training may not fix this on its own. Here’s what I’d try first: ' + lower(chosen.title) + '.”';
    }
    return {
      chosen, why,
      also: alsoWorth(a, chosen.id),
      share,
      first: text(a.first) ? cap(stop(a.first)) : 'Pick one small thing you can do this week.',
      check: chosen.id === 'findout'
        ? 'By ' + checkDate(a, today) + ', come back and answer the questions again with what you found.'
        : 'Check back on ' + checkDate(a, today) + '. Are people doing it more often? If not, try the next idea on your list.'
    };
  }
  const NEXT_TRAINING = 'Next, write what they’ll be able to do with the Learning Objective Writer. Then plan how you’ll check it with the Training Evaluation Planner.';
  const KEEP = 'It’s often more than one thing. Start with one, and check before you add more.';
  const resultTitle = a => 'Your plan' + (text(a.who) ? ' for ' + text(a.who) : '');

  function plainText(a) {
    const p = plan(a);
    const out = [resultTitle(a), '', 'What people should be doing: ' + stop(a.should)];
    if (text(a.now)) out.push('What’s happening now: ' + stop(a.now));
    if (text(a.tried)) out.push('What’s been tried so far: ' + stop(a.tried));
    out.push('', 'Start with: ' + p.chosen.title, p.why);
    p.chosen.tips.forEach(t => out.push('- ' + t));
    if (p.chosen.tool) out.push(tools[p.chosen.tool].before + tools[p.chosen.tool].name + '.');
    if (p.chosen.id === 'training') out.push(NEXT_TRAINING);
    if (p.chosen.id === 'findout') {
      out.push('', 'How to find out', FIND_INTRO);
      FIND_GROUPS.forEach(g => {
        out.push(g.title + ':');
        g.ways.forEach(w => out.push('- ' + w.title + ' ' + wayText(w)));
      });
      out.push(FIND_TIP);
    }
    if (p.also.length) {
      out.push('', 'Also worth doing');
      p.also.forEach(x => out.push('- ' + x.title + '. ' + x.tips[0]));
    }
    if (p.share) out.push('', 'Before you build anything', p.share);
    out.push('', 'Your first step', p.first, p.check, '', 'Keep in mind', KEEP);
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
  function toolLine(key) {
    const t = tools[key];
    const p = el('p', 'plan-link');
    const link = el('a', null, t.name);
    link.href = t.href;
    p.append(t.before, link, '.');
    return p;
  }
  const labelled = (label, value) => {
    const p = el('p', 'plan-line');
    p.append(el('strong', null, label + ' '), value);
    return p;
  };

  function renderResult(container, a, api) {
    const p = plan(a);
    const head = el('div', 'result-head no-print');
    head.append(el('p', 'eyebrow', 'Your plan'), el('h2', null, 'Your learning approach plan'),
      el('p', null, 'Here’s where to start, and why. Use Edit to change anything, then copy it or print it.'));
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
      el('p', 'small no-print', 'In the print window, choose “Save as PDF” to keep a digital copy, and turn off browser headers and footers for a cleaner page.'),
      fallback);

    const today = new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
    const brief = el('article', 'brief');
    brief.setAttribute('aria-label', 'My learning approach plan');
    const brand = el('div', 'brief-brand', 'Pivot Labs');
    brand.append(el('span', null, 'Navigating Everyday Leadership'));
    const top = el('div', 'brief-top');
    const titleWrap = el('div');
    titleWrap.append(el('p', 'eyebrow', 'Learning Approach Picker'), el('h3', 'brief-title', resultTitle(a)),
      el('p', 'brief-meta', 'Made ' + today + '.'));
    top.append(titleWrap);
    brief.append(brand, top);

    const s0 = section('The need', 0, api, 'the need');
    s0.append(labelled('What people should be doing:', stop(a.should)));
    if (text(a.now)) s0.append(labelled('What’s happening now:', stop(a.now)));
    if (text(a.tried)) s0.append(labelled('What’s been tried so far:', stop(a.tried)));
    brief.append(s0);

    const s1 = section('Start with: ' + p.chosen.title, 2, api, 'your approach');
    s1.append(el('p', 'plan-why', p.why));
    const tips = el('ul');
    p.chosen.tips.forEach(t => tips.append(el('li', null, t)));
    s1.append(tips);
    if (p.chosen.tool) s1.append(toolLine(p.chosen.tool));
    if (p.chosen.id === 'training') {
      const n = el('p', 'plan-link');
      const low = el('a', null, 'Learning Objective Writer');
      low.href = '../learning-objective-writer/index.html';
      const tep = el('a', null, 'Training Evaluation Planner');
      tep.href = '../training-evaluation-planner/index.html';
      n.append('Next, write what they’ll be able to do with the ', low, '. Then plan how you’ll check it with the ', tep, '.');
      s1.append(n);
    }
    brief.append(s1);

    if (p.chosen.id === 'findout') {
      const sf = section('How to find out', null, api, '');
      sf.classList.add('find-out');
      sf.append(el('p', null, FIND_INTRO));
      FIND_GROUPS.forEach(g => {
        sf.append(el('h4', null, g.title));
        const ul = el('ul');
        g.ways.forEach(w => {
          const li = el('li');
          li.append(el('strong', null, w.title + ' '), wayText(w));
          ul.append(li);
        });
        sf.append(ul);
      });
      sf.append(el('p', 'plan-say', FIND_TIP));
      brief.append(sf);
    }

    if (p.also.length) {
      const s2 = section('Also worth doing', 1, api, 'what’s going on');
      const ul = el('ul');
      p.also.forEach(x => {
        const li = el('li');
        li.append(el('strong', null, x.title + '. '), x.tips[0]);
        ul.append(li);
      });
      s2.append(ul);
      brief.append(s2);
    }

    if (p.share) {
      const s3 = section('Before you build anything', 0, api, 'who asked for this');
      s3.append(el('p', 'plan-say', p.share));
      brief.append(s3);
    }

    const s4 = section('Your first step', 2, api, 'your first step');
    s4.append(el('p', null, p.first), el('p', null, p.check));
    brief.append(s4);

    const s5 = section('Keep in mind', null, api, '');
    s5.append(el('p', null, KEEP));
    brief.append(s5);

    const end = el('div', 'brief-end');
    const foot = el('footer', 'brief-foot');
    foot.append(el('p', null, 'There’s no one proven way to decide whether training is the answer. Use this as a starting point, and adjust it as you learn more.'));
    foot.append(el('p', null, 'Made with the Pivot Labs Learning Approach Picker tool · ' + today));
    end.append(foot);
    brief.append(end);
    container.append(brief);
  }

  function initialAnswers() {
    return { should: '', now: '', tried: '', who: '', asker: '',
      expect: '', could: '', blocks: [], often: '', size: '',
      approach: '', approachPicked: false, first: '', check: '' };
  }
  const blank = JSON.stringify({ ...initialAnswers(), check: '' });
  const isDirty = a => JSON.stringify({ ...a, check: '' }) !== blank;

  return { steps, initialAnswers, isDirty, renderResult, resultTitle: 'Your plan', finishLabel: 'See my plan',
    // Exposed for testing.
    suggest, route, plan, plainText, alsoWorth, approaches, checkDate };
})();
