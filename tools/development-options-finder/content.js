'use strict';
/*
  Development Options Finder content: the questions, the growth options (one person) and team
  learning formats, the routing, and the plan.
  Shared engines: assets/js/guided-planner.js (the steps) and the situation picker's card styles.

  Three starting points: my own growth, someone I lead, my team. Each path asks three questions,
  one per step, so a phone shows one question at a time.
  Suggestions come from the situation (what to grow, time, who's around; or for a team, what would
  help, how the team works, time), never from who the person is. The same answers always give the
  same result. No learning-styles question: matching people to learning styles isn't supported by research.
  No budget question: free options come first, and paid ones show only under "If there's budget."
  70-20-10 is named as a rule of thumb only, never as a target split.
  Approved copy: claude/pivot-labs-development-options-finder-copy.md in the project docs.
*/
const DevelopmentOptionsFinder = (() => {
  const el = GuidedPlanner.el;
  const text = value => (value || '').trim();
  const resolve = (value, a) => (typeof value === 'function' ? value(a) : value);

  const OPENING = 'This is an idea to try, not a prescription. Give it a few weeks, then look back at what helped.';
  const RULE_OF_THUMB = 'A common rule of thumb says most growth comes from doing the work, a good share from other people, and a smaller share from courses and reading. Treat it as a nudge, not a formula.';

  const GROUPS = {
    doing: 'Learn by doing',
    people: 'Learn from other people',
    own: 'Learn on your own or in a course'
  };

  // One person. tags: goal (now, next, new, tough), time (few, hour, block), people (ahead, peers, few).
  // Scoring: goal 3, time 2, who's around 2; ties go to the earlier option in this list.
  const personOptions = [
    { id: 'stepin', group: 'doing', title: 'Step in while someone’s away',
      what: 'Cover part of a bigger role when someone’s out, whether it’s planned or sudden.',
      why: 'You get a real taste of the next level, with an end date.',
      watch: 'Absences don’t always come with notice, so agree ahead of time what you’d pick up and what’s yours to decide.',
      steps: ['Let your manager know you’d like to step in the next time someone’s out, planned or not.', 'Agree now which pieces you’d cover, so you’re ready when it happens.', 'Talk it through with them when they’re back.'],
      tags: { goal: ['next'], time: ['block'], people: ['ahead'] } },
    { id: 'stretch', group: 'doing', title: 'A stretch task',
      what: 'Real work that’s a little beyond what you’ve done before, with support close by.',
      why: 'You learn the skill while doing work that matters.',
      watch: 'Too big a stretch with no support turns into sink or swim.',
      steps: ['Pick one task in the next month that’s a step beyond today.', 'Agree who to go to when you’re stuck.', 'Set a check-in halfway through.'],
      tags: { goal: ['now', 'next'], time: ['block'], people: [] } },
    { id: 'project', group: 'doing', title: 'Lead a small project',
      what: 'Own something from start to finish, even if it’s small.',
      why: 'You practice planning, deciding and bringing people along.',
      watch: 'Pick something small enough to finish.',
      steps: ['Choose a project that takes weeks, not months.', 'Write what “done” looks like.', 'Share progress once a week.'],
      tags: { goal: ['new', 'next'], time: ['block', 'hour'], people: ['few'] } },
    { id: 'otherteam', group: 'doing', title: 'Spend time in another team',
      what: 'A short swap or visit to see how other work gets done.',
      why: 'You see the bigger picture and build connections.',
      watch: 'It takes arranging. Start with a few days, not months.',
      steps: ['Pick one team your work depends on.', 'Ask for a day or two alongside them.', 'Bring back one thing to try.'],
      tags: { goal: ['new'], time: ['block'], people: ['peers'] } },
    { id: 'teach', group: 'doing', title: 'Teach it to someone',
      what: 'Explain something you’re learning to someone else.',
      why: 'Teaching shows you what you really understand.',
      watch: 'Keep it short and practical.',
      steps: ['Pick one thing you know reasonably well.', 'Offer a 15-minute walk-through.', 'Ask what was unclear.'],
      tags: { goal: ['now'], time: ['few'], people: ['peers'] } },
    { id: 'mentor', group: 'people', title: 'A mentor',
      what: 'Someone further along who shares what they’ve learned.',
      why: 'Builds judgment and confidence, and opens doors.',
      watch: 'It drifts without a reason to meet.',
      steps: ['Name two or three people a step or two ahead.', 'Ask one for a 30-minute chat, with one question in mind.', 'Agree whether to meet again.'],
      tags: { goal: ['next', 'tough'], time: ['few', 'hour'], people: ['ahead'] } },
    { id: 'peer', group: 'people', title: 'A peer coaching partner',
      what: 'Two people at a similar level who help each other think things through, on a set rhythm.',
      why: 'Low cost and honest: you’re in the same boat.',
      watch: 'Keep it about real problems, not updates.',
      steps: ['Pick a peer you trust.', 'Meet for 30 minutes every two weeks.', 'Each of you brings one real problem.'],
      tags: { goal: ['now', 'tough'], time: ['hour'], people: ['peers'] } },
    { id: 'shadow', group: 'people', title: 'Shadow someone',
      what: 'Spend time with someone while they do the work you want to learn.',
      why: 'You see what good looks like in real life.',
      watch: 'Watching alone isn’t enough. Talk it through after.',
      steps: ['Pick one meeting or task to sit in on.', 'Note what they did and why.', 'Ask them about one choice afterward.'],
      tags: { goal: ['now', 'new'], time: ['hour'], people: ['ahead'] } },
    { id: 'journal', group: 'own', title: 'Write down what happened',
      what: 'After something important, write what happened and what you’d do differently.',
      why: 'Free, and it turns experience into learning.',
      watch: 'Few people keep it up, so make it small.',
      steps: ['After your next big meeting or decision, write three lines.', 'Do it weekly for a month.', 'Look back for patterns.'],
      tags: { goal: ['tough'], time: ['few'], people: ['few'] } },
    { id: 'feedback', group: 'people', title: 'Ask for feedback on one thing',
      what: 'One specific question to a few people who see the work.',
      why: 'Quick, free, and tied to what you’re actually doing.',
      watch: 'Ask about one thing, not everything.',
      steps: ['Pick one skill.', 'Ask two or three people, “What’s one thing I could do differently?”', 'Try one change for two weeks.'],
      tags: { goal: ['now', 'tough'], time: ['few'], people: ['few', 'ahead'] } },
    { id: 'problems', group: 'people', title: 'A small group that works on real problems',
      what: 'A few people meet to help each member with a live problem.',
      why: 'You learn from each other’s situations, not case studies.',
      watch: 'It needs someone to keep time and keep it on track.',
      steps: ['Find three to five people with similar challenges.', 'Meet once a month.', 'One person brings a problem each time.'],
      tags: { goal: ['tough', 'next'], time: ['hour'], people: ['peers'] } },
    { id: 'community', group: 'people', title: 'A group of people who do the same work',
      what: 'A standing group for people in the same kind of role, sharing what works.',
      why: 'You learn from people who get it, beyond your own team.',
      watch: 'Join with a question, not just to listen.',
      steps: ['Look for one inside or outside your workplace.', 'Go once, with one question.', 'Share one thing back.'],
      tags: { goal: ['new'], time: ['hour'], people: ['few', 'peers'] } },
    { id: 'newer', group: 'people', title: 'Learn from someone newer',
      what: 'Someone earlier in their career shares what they know, often about tools or how the front line sees things.',
      why: 'A fresh view you won’t get from above.',
      watch: 'Make it two-way, not a favor.',
      steps: ['Pick one topic they know well.', 'Ask for 20 minutes.', 'Offer something back.'],
      tags: { goal: ['new'], time: ['few'], people: ['peers'] } },
    { id: 'reads', group: 'own', title: 'Short reads or podcasts tied to one question',
      what: 'Reading or listening around one thing you’re working on.',
      why: 'Fits into small pockets of time.',
      watch: 'Easy to collect, hard to use. Tie it to one thing to try.',
      steps: ['Write down your one question.', 'Pick two short pieces.', 'Note one idea you’ll try this week.'],
      tags: { goal: ['new', 'next'], time: ['few'], people: ['few'] } },
    { id: 'lesson', group: 'own', title: 'A short online lesson',
      what: 'A self-paced lesson on one skill.',
      why: 'Covers the basics fast, on your schedule.',
      watch: 'Finishing it isn’t the same as doing it.',
      steps: ['Find one lesson under an hour.', 'Do it this week.', 'Use one thing from it at work within a few days.'],
      tags: { goal: ['now', 'new'], time: ['hour'], people: ['few'] } }
  ];
  const BUDGET = { title: 'A workshop, a coach, or a conference',
    what: 'A workshop with practice built in, a coach for one-on-one work on real problems, or a conference for ideas from outside.',
    why: 'Structure and an outside view.',
    watch: 'Without a plan to use it, it fades fast.',
    steps: ['Pick the one that fits your goal.', 'Write what you want from it before you go.', 'Plan one thing to try the week after.'] };

  // My team. tags: goal (share, change, work, know), setting (same, remote, zones), time (week, month, block).
  const teamFormats = [
    { id: 'showtell', title: 'Show and tell',
      what: 'Someone shows a piece of work and how they did it.',
      why: 'Spreads know-how and recognizes good work.',
      watch: 'Keep it short and real, not polished.',
      steps: ['Add 10 minutes to a team meeting.', 'Rotate who presents.', 'Ask, “What would you do the same way?”'],
      tags: { goal: ['share'], setting: ['same', 'remote'], time: ['week'] } },
    { id: 'teachskill', title: 'One person teaches a skill',
      what: 'A team member teaches something they’re good at.',
      why: 'Builds on what’s already in the room.',
      watch: 'Keep it hands-on.',
      steps: ['Ask who’d like to teach something.', 'Book 30 minutes.', 'Have people try it during the session.'],
      tags: { goal: ['share'], setting: ['same', 'remote'], time: ['month'] } },
    { id: 'lunch', title: 'Lunch and learn',
      what: 'An informal session over a meal or a break, in a room or on a call.',
      why: 'Easy to join and low pressure.',
      watch: 'Too short to build a skill. Use it to spark interest.',
      steps: ['Pick a topic people have asked about.', 'Set a monthly slot.', 'End with one thing to try.'],
      tags: { goal: ['change'], setting: ['same'], time: ['month'] } },
    { id: 'tip', title: 'A five-minute tip at the team meeting',
      what: 'One person shares one useful tip.',
      why: 'Small, steady, and almost no time.',
      watch: 'Keep it to one tip.',
      steps: ['Add it to the agenda.', 'Rotate who shares.', 'Keep a running list of tips.'],
      tags: { goal: ['share', 'change'], setting: ['remote', 'zones'], time: ['week'] } },
    { id: 'sameWork', title: 'A group for people who do the same work',
      what: 'People across teams in similar roles meet to swap what works.',
      why: 'Spreads good practice and breaks down walls.',
      watch: 'It fades without a reason to meet.',
      steps: ['Find people in similar roles.', 'Meet once a month.', 'Bring one question each time.'],
      tags: { goal: ['know', 'share'], setting: ['zones'], time: ['month'] } },
    { id: 'coffee', title: 'Coffee with a leader',
      what: 'A small, informal chat with a senior leader.',
      why: 'People see how decisions get made and feel heard.',
      watch: 'Keep it a conversation, not a presentation.',
      steps: ['Invite one leader.', 'Keep the group small.', 'Collect questions ahead of time.'],
      tags: { goal: ['change'], setting: ['remote', 'zones'], time: ['month'] } },
    { id: 'walk', title: a => (a.teamSetting === 'remote' || a.teamSetting === 'zones' ? 'Talk it through in pairs (or walk and talk)' : 'Walk and talk (or talk only)'),
      what: 'Two people talk through a topic while walking, or on a call if walking doesn’t suit.',
      why: 'A change of setting helps people open up.',
      watch: 'Offer the talk-only version every time.',
      steps: ['Pair people across roles.', 'Give each pair one question.', 'Share one takeaway after.'],
      tags: { goal: ['know'], setting: ['same', 'remote'], time: ['week'] } },
    { id: 'lookback', title: 'Look back after a piece of work',
      what: 'The team asks what went well, what didn’t, and what to try next.',
      why: 'You learn from your own work, right away.',
      watch: 'It’s about the work, never about blaming people.',
      steps: ['Pick a recent project.', 'Ask the three questions.', 'Choose one change to try.'],
      tags: { goal: ['work'], setting: ['same', 'remote', 'zones'], time: ['week', 'month'] } },
    { id: 'learnday', title: 'A learning day',
      what: 'A set day, or half day, for learning something new together.',
      why: 'Room for deeper learning.',
      watch: 'It needs planning and cover.',
      steps: ['Pick a date a month out.', 'Choose one theme.', 'End with what you’ll use.'],
      tags: { goal: ['change', 'work'], setting: ['same', 'remote'], time: ['block'] } },
    { id: 'club', title: 'A discussion club',
      what: 'The team reads or watches one short thing, then talks about it.',
      why: 'Shared language and ideas.',
      watch: 'Only worth it if it ends in something to try.',
      steps: ['Pick one short piece.', 'Meet for 30 minutes.', 'End with one thing to try.'],
      tags: { goal: ['change', 'know'], setting: ['zones', 'remote'], time: ['month'] } }
  ];

  const isTeam = a => a.who === 'team';
  const isLead = a => a.who === 'lead';
  // "I'm not sure" on the first question goes to My own.
  const pathOf = a => (a.who === 'team' ? 'team' : a.who === 'lead' ? 'lead' : a.who ? 'me' : '');

  // Unsure answers use a stated default, so every answer set gives one result.
  const personKey = a => ({
    goal: a.goal && a.goal !== 'unsure' ? a.goal : 'now',
    time: a.time && a.time !== 'unsure' ? a.time : 'hour',
    people: a.people && a.people !== 'unsure' ? a.people : null
  });
  const teamKey = a => ({
    goal: a.teamGoal && a.teamGoal !== 'unsure' ? a.teamGoal : 'share',
    setting: a.teamSetting && a.teamSetting !== 'unsure' ? a.teamSetting : null,
    time: a.teamTime && a.teamTime !== 'unsure' ? a.teamTime : 'week'
  });

  function scorePerson(o, k) {
    return (o.tags.goal.includes(k.goal) ? 3 : 0) + (o.tags.time.includes(k.time) ? 2 : 0) +
      (k.people && o.tags.people.includes(k.people) ? 2 : 0);
  }
  function scoreTeam(o, k) {
    // Unsure setting: formats that work in a room or on a call (tagged both same and remote) get the point.
    const settingFit = k.setting ? o.tags.setting.includes(k.setting) : (o.tags.setting.includes('same') && o.tags.setting.includes('remote'));
    return (o.tags.goal.includes(k.goal) ? 3 : 0) + (settingFit ? 2 : 0) + (o.tags.time.includes(k.time) ? 2 : 0);
  }
  const ranked = (list, score) => list.map((o, i) => ({ o, s: score(o), i })).sort((x, y) => y.s - x.s || x.i - y.i).map(x => x.o);

  const answered = a => {
    if (!a.who) return false;
    return isTeam(a) ? !!(a.teamGoal && a.teamSetting && a.teamTime) : !!(a.goal && a.time && a.people);
  };

  // The main pick, then two more. One person: the two more come from the other two groups,
  // so a result covers doing, other people, and learning on your own. Team: the next two by fit.
  function suggest(a) {
    if (!answered(a)) return null;
    if (isTeam(a)) {
      const k = teamKey(a);
      const r = ranked(teamFormats, o => scoreTeam(o, k));
      return { main: r[0].id, more: [r[1].id, r[2].id] };
    }
    const k = personKey(a);
    const r = ranked(personOptions, o => scorePerson(o, k));
    const main = r[0];
    const more = Object.keys(GROUPS).filter(g => g !== main.group).map(g => r.find(o => o.group === g).id);
    return { main: main.id, more };
  }
  const listFor = a => (isTeam(a) ? teamFormats : personOptions);
  const findIn = (a, id) => listFor(a).find(o => o.id === id) || null;
  const titleOf = (o, a) => resolve(o.title, a);

  // Why it fits: built from the answers, in plain words.
  const GOAL_WHY = {
    now: 'you want to get better at something in the current role',
    next: 'you’re getting ready for a bigger role or the next step',
    new: 'you want to try a new kind of work',
    tough: 'you want to handle tough moments with more confidence'
  };
  const TIME_WHY = { few: 'it fits into a few minutes here and there', hour: 'it fits into an hour or two a week', block: 'it makes good use of a bigger block of time' };
  const PEOPLE_WHY = { ahead: 'it uses someone a step or two ahead', peers: 'it uses peers doing similar work', few: 'it doesn’t depend on having many people nearby' };
  const TEAM_GOAL_WHY = {
    share: 'you want to share what people already know',
    change: 'you want to keep up with change',
    work: 'you want to learn from your own work',
    know: 'you want people to get to know each other’s work'
  };
  const TEAM_SETTING_WHY = { same: 'it works well in the same place', remote: 'it works on a call as well as in a room', zones: 'it works across time zones' };
  const TEAM_TIME_WHY = { week: 'it fits in about 15 minutes a week', month: 'it fits in an hour or so a month', block: 'it uses a bigger block now and then' };

  function whyFits(o, a) {
    const parts = [];
    if (isTeam(a)) {
      const k = teamKey(a);
      if (o.tags.goal.includes(k.goal)) parts.push(TEAM_GOAL_WHY[k.goal]);
      if (k.setting && o.tags.setting.includes(k.setting)) parts.push(TEAM_SETTING_WHY[k.setting]);
      if (o.tags.time.includes(k.time)) parts.push(TEAM_TIME_WHY[k.time]);
    } else {
      const k = personKey(a);
      const goal = GOAL_WHY[k.goal];
      if (o.tags.goal.includes(k.goal)) parts.push(isLead(a) ? goal.replace('you want', 'they want').replace('you’re', 'they’re') : goal);
      if (o.tags.time.includes(k.time)) parts.push(TIME_WHY[k.time]);
      if (k.people && o.tags.people.includes(k.people)) parts.push(PEOPLE_WHY[k.people]);
    }
    if (!parts.length) return o.why;
    const joined = parts.length === 1 ? parts[0] : parts.slice(0, -1).join(', ') + (parts.length > 2 ? ',' : '') + ' and ' + parts.at(-1);
    return o.why + ' It fits because ' + joined + '.';
  }

  const unsureNote = {
    who: 'Start with your own. It’s the quickest way to see how this works, and you can come back for someone else.',
    goal: 'That’s OK. We’ll start with getting better at something in the current role. It’s the most common place to start.',
    time: 'We’ll plan for an hour or two a week. You can scale it up or down.',
    people: 'We’ll look for options that work either way.',
    teamGoal: 'We’ll start with sharing what people already know. It costs nothing and builds on what’s there.',
    teamSetting: 'We’ll suggest formats that work in a room or on a call.',
    teamTime: 'We’ll start small: about 15 minutes a week.'
  };
  const unsure = key => a => (a[key] === 'unsure' ? unsureNote[key] : '');
  const theyYou = (a, you, they) => (isLead(a) ? they : you);

  const steps = [
    {
      id: 'who', title: 'Whose growth',
      intro: 'Three quick questions after this one. Nothing is saved.',
      fields: [
        { id: 'who', type: 'choice', label: 'Whose growth is this about?', note: unsure('who'), options: [
          { value: 'me', label: 'My own.' },
          { value: 'lead', label: 'Someone I lead.' },
          { value: 'team', label: 'My team.' },
          { value: 'unsure', label: 'I’m not sure.' }
        ] }
      ]
    },
    {
      id: 'goal', title: a => (isTeam(a) ? 'What would help' : 'What to grow'),
      fields: [
        { id: 'goal', type: 'choice', showIf: a => !isTeam(a), note: unsure('goal'),
          label: a => theyYou(a, 'What do you want to grow?', 'What do they want to grow?'), options: [
            { value: 'now', label: 'Get better at something in the current role.' },
            { value: 'next', label: 'Get ready for a bigger role or the next step.' },
            { value: 'new', label: 'Try a new kind of work.' },
            { value: 'tough', label: 'Handle tough moments with more confidence, like a hard conversation, a big decision or a room full of senior people.' },
            { value: 'unsure', label: 'I’m not sure.' }
          ] },
        { id: 'teamGoal', type: 'choice', showIf: isTeam, note: unsure('teamGoal'),
          label: 'What would help your team most right now?', options: [
            { value: 'share', label: 'Sharing what people already know.' },
            { value: 'change', label: 'Keeping up with change, like new tools, new rules or new ways of working.' },
            { value: 'work', label: 'Learning from our own work.' },
            { value: 'know', label: 'Getting to know each other’s work.' },
            { value: 'unsure', label: 'I’m not sure.' }
          ] }
      ]
    },
    {
      id: 'time', title: 'Time',
      fields: [
        { id: 'time', type: 'choice', showIf: a => !isTeam(a), note: unsure('time'),
          label: 'How much time is there for it?', options: [
            { value: 'few', label: 'A few minutes here and there.' },
            { value: 'hour', label: 'An hour or two a week.' },
            { value: 'block', label: 'A bigger block now and then, like a day or a project.' },
            { value: 'unsure', label: 'I’m not sure.' }
          ] },
        { id: 'teamTime', type: 'choice', showIf: isTeam, note: unsure('teamTime'),
          label: 'How much time can you set aside?', options: [
            { value: 'week', label: 'About 15 minutes a week.' },
            { value: 'month', label: 'An hour or so a month.' },
            { value: 'block', label: 'A half day or more now and then.' },
            { value: 'unsure', label: 'I’m not sure.' }
          ] }
      ]
    },
    {
      id: 'around', title: a => (isTeam(a) ? 'How your team works' : 'Who’s around'),
      fields: [
        { id: 'people', type: 'choice', showIf: a => !isTeam(a), note: unsure('people'),
          label: 'Who’s around to learn from?', options: [
            { value: 'ahead', label: 'Someone a step or two ahead.' },
            { value: 'peers', label: 'Peers doing similar work.' },
            { value: 'few', label: 'Not many people nearby.' },
            { value: 'unsure', label: 'I’m not sure.' }
          ] },
        { id: 'teamSetting', type: 'choice', showIf: isTeam, note: unsure('teamSetting'),
          label: 'How does your team work?', options: [
            { value: 'same', label: 'Mostly in the same place.' },
            { value: 'remote', label: 'Remote or hybrid.' },
            { value: 'zones', label: 'Across time zones.' },
            { value: 'unsure', label: 'I’m not sure.' }
          ] }
      ]
    }
  ];

  // Step 5: the suggestion and why it fits, with the two others to choose from, then the optional details.
  // A choice the person made is kept while it is still one of the three; otherwise the suggestion is used.
  const threeOf = a => { const s = suggest(a); return s ? [s.main].concat(s.more) : []; };
  function syncChoice(a) {
    const three = threeOf(a);
    if (!three.length) return;
    if (!a.choice || !three.includes(a.choice) || !a.choicePicked) {
      a.choice = three[0];
      a.choicePicked = false;
    }
    // Steps follow the chosen option until the person edits one.
    if (a.stepsFor !== a.choice && !a.stepsEdited) {
      a.firstSteps = findIn(a, a.choice).steps.slice();
      a.stepsFor = a.choice;
    }
  }

  const choiceField = {
    id: 'choice', type: 'custom',
    render(wrap, api) {
      const a = api.answers;
      const s = suggest(a);
      if (!s) { wrap.append(el('p', 'planner-note', 'Answer the questions in the earlier steps to see a suggestion.')); return; }
      syncChoice(a);
      const main = findIn(a, s.main);
      const card = el('section', 'picker-card');
      card.setAttribute('aria-label', 'Suggested: ' + titleOf(main, a));
      card.append(el('p', 'eyebrow', 'Suggested'), el('h3', 'picker-card-title', titleOf(main, a)), el('p', null, main.what));
      const why = el('p', 'picker-why');
      why.append(el('strong', null, 'Why it fits: '), whyFits(main, a));
      card.append(why);
      wrap.append(card);

      const set = el('fieldset', 'picker-choice');
      set.append(el('legend', null, 'Which one will you try first?'));
      const choices = el('div', 'guide-options picker-options');
      const err = api.errorSlot('err-choice');
      [s.main].concat(s.more).forEach((id, i) => {
        const o = findIn(a, id);
        const lab = el('label');
        const input = el('input');
        input.type = 'radio';
        input.name = 'choice';
        input.value = id;
        input.id = 'choice-' + i;
        input.checked = a.choice === id;
        input.setAttribute('aria-describedby', 'err-choice');
        input.addEventListener('change', () => {
          a.choicePicked = id !== s.main;
          err.hidden = true;
          a.choice = id;
          syncChoice(a);
          api.set('choice', id);
        });
        const label = el('span', 'picker-option');
        const t = el('span', 'picker-option-title', titleOf(o, a));
        if (id === s.main) t.append(' ', el('span', 'tag', 'Suggested'));
        label.append(t, el('span', 'picker-option-detail', (isTeam(a) ? '' : GROUPS[o.group] + '. ') + o.what));
        lab.append(input, label);
        choices.append(lab);
      });
      set.append(choices, err);
      wrap.append(set);
    },
    validate(a) {
      return a.choice ? [] : [{ errorId: 'err-choice', focusId: 'choice-0', message: 'Choose one to continue.' }];
    }
  };

  // Step 6: three first steps, filled in from the chosen option and editable.
  const stepsField = {
    id: 'firstSteps', type: 'custom',
    render(wrap, api) {
      const a = api.answers;
      syncChoice(a);
      const set = el('fieldset');
      set.append(el('legend', null, 'Your first steps'));
      const hint = el('p', 'hint', 'Filled in from your choice. Change any of them to fit.');
      hint.id = 'hint-firstSteps';
      set.append(hint);
      (a.firstSteps || ['', '', '']).forEach((value, i) => {
        const id = 'first-step-' + i;
        const lab = el('label', 'visually-hidden', 'Step ' + (i + 1));
        lab.htmlFor = id;
        const input = el('input');
        input.type = 'text';
        input.id = id;
        input.maxLength = 160;
        input.autocomplete = 'off';
        input.value = value;
        input.className = 'first-step';
        input.setAttribute('aria-describedby', 'hint-firstSteps');
        input.addEventListener('input', () => {
          a.firstSteps[i] = input.value;
          a.stepsEdited = true;
        });
        const row = el('div', 'first-step-row');
        const num = el('span', 'first-step-num', String(i + 1));
        num.setAttribute('aria-hidden', 'true');
        row.append(num, lab, input);
        set.append(row);
      });
      const reset = el('button', 'btn btn-small', 'Use the suggested steps');
      reset.type = 'button';
      reset.addEventListener('click', () => {
        a.stepsEdited = false;
        a.stepsFor = '';
        syncChoice(a);
        api.goTo('plan');
      });
      const resetRow = el('p', 'first-step-reset');
      resetRow.append(reset);
      set.append(resetRow);
      wrap.append(set);
    }
  };

  // Dates read as local dates (YYYY-MM-DD). The look-back date starts about a month out.
  function parseDate(value) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text(value));
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const fmt = d => d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  const monthOut = () => { const d = new Date(); return iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 28)); };

  steps.push(
    {
      id: 'option', title: 'Your option',
      intro: 'Here’s the option that fits your answers, and why. You can pick one of the other two instead.',
      fields: [choiceField]
    },
    {
      id: 'plan', title: 'Your first steps',
      intro: 'All optional. Jot a few words to make the plan your own.',
      fields: [
        { id: 'name', type: 'text', optional: true, maxlength: 60,
          label: a => (isTeam(a) ? 'Team name' : 'Whose growth?'),
          hint: a => (isTeam(a) ? 'Shows at the top of your plan.' : 'A first name, or “me.” Shows at the top of your plan.') },
        stepsField,
        { id: 'lookBack', type: 'date', optional: true, keepEmpty: true, default: monthOut,
          label: 'Look back on', hint: 'About a month out. Clear it to leave it off the plan.' },
        { id: 'notes', type: 'textarea', optional: true, maxlength: 400, label: 'Notes' }
      ]
    }
  );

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

  function renderResult(container, a, api) {
    syncChoice(a);
    const s = suggest(a);
    const o = findIn(a, a.choice);
    const head = el('div', 'result-head no-print');
    head.append(el('p', 'eyebrow', 'Your plan'), el('h2', null, 'Your growth plan'),
      el('p', null, 'Use Edit to change any part, then print it, save it as a PDF, or take a screenshot.'));
    container.append(head);

    const actions = el('div', 'result-actions no-print');
    const print = el('button', 'btn primary', 'Print or save as PDF');
    print.type = 'button';
    print.addEventListener('click', () => window.print());
    const shot = el('button', 'btn', 'Screenshot view');
    shot.type = 'button';
    shot.id = 'screenshot-view';
    shot.addEventListener('click', () => enterCapture());
    const editAll = el('button', 'btn', 'Edit my answers');
    editAll.type = 'button';
    editAll.addEventListener('click', () => api.goTo(0));
    const again = el('button', 'btn', 'Start over');
    again.type = 'button';
    again.addEventListener('click', () => api.restart());
    actions.append(print, shot, editAll, again);
    container.append(actions,
      el('p', 'small no-print', 'In the print window, choose “Save as PDF” to keep a digital copy, and turn off browser headers and footers for a cleaner page.'));

    const plan = el('article', 'brief');
    plan.id = 'growth-plan';
    plan.setAttribute('aria-label', 'Growth plan');
    const brand = el('div', 'brief-brand', 'Pivot Labs');
    brand.append(el('span', null, 'Navigating Everyday Leadership'));
    const top = el('div', 'brief-top');
    const titleWrap = el('div');
    const meta = [];
    if (text(a.name)) meta.push((isTeam(a) ? 'Team: ' : 'For: ') + text(a.name));
    const d = parseDate(a.lookBack);
    if (d) meta.push('Look back on ' + fmt(d));
    titleWrap.append(el('p', 'eyebrow', isTeam(a) ? 'Team learning plan' : 'Growth plan'), el('h3', 'brief-title', titleOf(o, a)));
    if (meta.length) titleWrap.append(el('p', 'brief-meta', meta.join(' · ')));
    const editTop = el('button', 'btn brief-edit no-print', 'Edit');
    editTop.type = 'button';
    editTop.setAttribute('aria-label', 'Edit the name and look-back date');
    editTop.addEventListener('click', () => api.goTo('plan'));
    top.append(titleWrap, editTop);
    plan.append(brand, top, el('p', 'brief-habit', OPENING));
    if (isLead(a)) plan.append(el('p', 'small', 'Written to the person doing the growing, so you can go over it together.'));

    const what = section('Your option', 'option', api, 'your option');
    what.append(el('p', null, o.what));
    if (!isTeam(a)) what.append(el('p', 'small', GROUPS[o.group] + '.'));

    const why = el('p');
    why.append(el('strong', null, 'Why it fits: '), whyFits(o, a));
    const watch = el('p');
    watch.append(el('strong', null, 'Watch out for: '), o.watch);
    what.append(why, watch);
    plan.append(what);

    const first = section('Your first steps', 'plan', api, 'your first steps');
    const ol = el('ol');
    (a.firstSteps || []).map(text).filter(Boolean).forEach(t => ol.append(el('li', null, t)));
    if (ol.children.length) first.append(ol);
    else first.append(el('p', null, 'None yet. Use Edit to add your first steps.'));
    first.append(el('p', 'small', 'Aim to start these in the next two weeks.'));
    plan.append(first);

    const back = section('Look back', 'plan', api, 'your look-back date');
    back.append(el('p', null, d ? 'On ' + fmt(d) + ', ask: What helped? What got in the way? What’s next?' : 'In a few weeks, ask: What helped? What got in the way? What’s next?'));
    plan.append(back);

    const others = [s.main].concat(s.more).filter(id => id !== o.id).slice(0, 2).map(id => findIn(a, id));
    const more = section('Two more to try', null);
    const ul = el('ul');
    others.forEach(x => {
      const li = el('li');
      li.append(el('strong', null, titleOf(x, a) + '. '), x.what + (isTeam(a) ? '' : ' (' + GROUPS[x.group] + ')'));
      ul.append(li);
    });
    more.append(ul);
    if (!isTeam(a)) more.append(el('p', 'small rule-of-thumb', RULE_OF_THUMB));
    plan.append(more);

    if (!isTeam(a)) {
      const budget = el('details', 'brief-section budget');
      const sum = el('summary');
      sum.append(el('span', 'budget-title', 'If there’s budget'));
      budget.append(sum);
      const p = el('p');
      p.append(el('strong', null, BUDGET.title + '. '), BUDGET.what);
      const bsteps = el('ol');
      BUDGET.steps.forEach(t => bsteps.append(el('li', null, t)));
      budget.append(p, el('p', null, 'Watch out for: ' + BUDGET.watch), bsteps);
      plan.append(budget);
    }

    const notes = el('section', 'brief-section');
    notes.append(el('h3', null, 'Notes'));
    if (text(a.notes)) notes.append(el('p', 'brief-text', text(a.notes)));
    else {
      notes.append(el('p', 'small no-print', 'Space to write on the printout.'));
      const ruled = el('div', 'brief-lines');
      ruled.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < 3; i++) ruled.append(el('div'));
      notes.append(ruled);
    }
    const end = el('div', 'brief-end');
    end.append(notes);
    const foot = el('footer', 'brief-foot');
    foot.append(el('p', null, 'Made with the Pivot Labs Development Options Finder · ' +
      new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })));
    foot.append(el('p', 'small', 'Sources: the 70-20-10 rule of thumb, from Center for Creative Leadership research (McCall, Lombardo and Morrison, 1988), as summarized by Lombardo and Eichinger (1996). Communities of practice: Lave and Wenger (1991). Other options are common practice. Adapted by Pivot Labs.'));
    end.append(foot);
    plan.append(end);
    container.append(plan);
  }

  // Screenshot view: only the plan shows, with a bar to go back or print.
  function enterCapture() {
    document.body.classList.add('capture-mode');
    const bar = document.getElementById('capture-toolbar');
    bar.hidden = false;
    window.scrollTo(0, 0);
    document.getElementById('exit-capture').focus();
  }
  function exitCapture() {
    document.body.classList.remove('capture-mode');
    document.getElementById('capture-toolbar').hidden = true;
    const b = document.getElementById('screenshot-view');
    if (b) b.focus();
  }

  // A Find page link can open the tool on a path: ?for=lead or ?for=team.
  function startingWho() {
    try {
      const v = new URLSearchParams(window.location.search).get('for');
      return ['me', 'lead', 'team'].includes(v) ? v : '';
    } catch (e) { return ''; }
  }

  function initialAnswers() {
    return { who: typeof window === 'undefined' ? '' : startingWho(), goal: '', time: '', people: '', teamGoal: '', teamSetting: '', teamTime: '',
      choice: '', choicePicked: false, firstSteps: null, stepsFor: '', stepsEdited: false,
      name: '', lookBack: null, notes: '' };
  }
  const blank = () => { const b = initialAnswers(); b.who = ''; return JSON.stringify(b); };
  const isDirty = a => {
    const c = Object.assign({}, a, { who: a.who === startingWho() ? '' : a.who });
    return JSON.stringify(c) !== blank();
  };

  return { steps, initialAnswers, isDirty, renderResult,
    copy: [{ label: 'Copy plan', done: 'Plan copied.' }],
    resultTitle: 'Your plan', finishLabel: 'See my plan',
    enterCapture, exitCapture,
    // Exposed for testing.
    suggest, personOptions, teamFormats, whyFits, pathOf };
})();
