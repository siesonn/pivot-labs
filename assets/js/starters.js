'use strict';
/*
  Pivot Labs starter situations: the questions, the tools each answer leads to, and why each fits.

  One copy, used by the Find pages (find/<name>/index.html,
  through assets/js/find-page.js). Each key in STARTERS is one situation. The questions run on the shared
  situation picker (assets/js/situation-picker.js).

  To add a tool to a situation: add it to TOOLS, add it to the situation's options, add an answer that
  leads to it, and send that answer to it in suggest(). Keep a question to five answers plus "I'm not sure."
  (One exception, November 30, 2026: the team situation's two "What's going on?" questions have six, for the
  low-energy answer. Don't add a seventh; split the question instead.)
  When a situation needs more, add a question in front that splits it (showIf on the later questions).
  The same answers must always give the same suggestion.
*/
window.PivotStarters = (() => {
  const TOOLS = {
    eisenhower: {
      title: 'Eisenhower Matrix', href: 'tools/eisenhower-matrix/index.html',
      guide: { title: 'Urgent vs important', href: 'guides/urgent-vs-important/index.html' },
      summary: 'Work through your priorities. Add your tasks, consider urgency and importance, and decide what to do, schedule, delegate, or reconsider.'
    },
    delegation: {
      title: 'Delegation Planner', href: 'tools/delegation-planner/index.html',
      guide: { title: 'Who decides what', href: 'guides/who-decides-what/index.html' },
      summary: 'Plan one handoff. Agree on what done looks like, who decides what, and when you’ll check in, then print a brief to review together.'
    },
    feedback: {
      title: 'Feedback Conversation Planner', href: 'tools/feedback-conversation-planner/index.html',
      guide: { title: 'Six ways to start the conversation', href: 'guides/six-ways-to-start/index.html' },
      summary: 'Prepare one feedback conversation. Describe what happened, get a suggested approach, and print a plan to bring with you.'
    },
    development: {
      title: 'Team Development Map', href: 'tools/team-development-map/index.html',
      guide: { title: 'Skill and will', href: 'guides/skill-and-will/index.html' },
      summary: 'Plan how to support someone on a specific task. Add a person and a task, consider their skill and willingness, and decide whether to guide, stretch, re-engage, or direct.'
    },
    rootCause: {
      title: 'Root Cause Finder', href: 'tools/root-cause-finder/index.html',
      guide: { title: 'Find the real cause', href: 'guides/find-the-real-cause/index.html' },
      summary: 'Work through one problem. Describe what happened, get a suggested method to find the cause, and print a summary of the fix and how you’ll check it worked.'
    },
    executiveAsk: {
      title: 'Executive Ask Builder', href: 'tools/executive-ask-builder/index.html',
      guide: { title: 'Ask first, ask again', href: 'guides/ask-first-ask-again/index.html' },
      summary: 'Prepare one ask for a decision. Say the ask in one sentence, give just enough context, prepare for concerns, and print a one-page brief.',
      note: { before: 'Could a client, or anyone else, stall the work? The ', link: { title: 'Stakeholder Map', href: 'tools/stakeholder-map/index.html' }, after: ' helps you plan how to bring them along.' }
    },
    coaching: {
      title: 'Coaching Approach Picker', href: 'tools/coaching-approach-picker/index.html',
      guide: { title: 'Coach, share, or direct', href: 'guides/coach-share-or-direct/index.html' },
      summary: 'Plan one coaching conversation. Describe what’s going on, get a suggested approach and why it fits, plan the questions you’ll ask, and print a short plan.'
    },
    roleClarity: {
      title: 'Role Clarity Builder', href: 'tools/role-clarity-builder/index.html',
      guide: { title: 'Runs, shares, or someone else’s', href: 'guides/runs-shares-or-someone-elses/index.html' },
      summary: 'Make one role clear. List what it runs, what it shares, and what belongs to someone else, agree on who decides what, and print a sheet to go through together.'
    },
    ninetyDay: {
      title: '90-Day Leader Plan', href: 'tools/90-day-leader-plan/index.html',
      guide: { title: 'Listen, make sense, then act', href: 'guides/listen-make-sense-then-act/index.html' },
      summary: 'Plan your next 90 days in three parts: listen and learn, make sense of it together, then act and check in. Print a plan with dated check-ins.'
    },
    managingLeading: {
      title: 'Managing or Leading Check', href: 'tools/managing-or-leading-check/index.html',
      guide: { title: 'Through you, or without you', href: 'guides/through-you-or-without-you/index.html' },
      summary: 'Check where your work runs through you and where it runs without you. Respond to ten quick statements about your last two weeks, then print a snapshot with one small thing to try.'
    },
    johari: {
      title: 'Johari Window', href: 'tools/johari-window/index.html',
      guide: { title: 'What others see, and what you share', href: 'guides/johari-window/index.html' },
      summary: 'Pick five or six words that describe you, then a few people pick words for you from the same list. See where you match, what others see that you didn’t name, and the words you picked that others didn’t.'
    },
    timeMethod: {
      title: 'Time Method Picker', href: 'tools/time-method-picker/index.html',
      guide: { title: 'One method, one week', href: 'guides/one-method-one-week/index.html' },
      summary: 'Find one time method to try for a week. Answer a question or two about what’s going on with your time, get a method and why it fits, and print a simple week plan.'
    },
    timeAudit: {
      title: "Strategic Time Audit", href: "tools/strategic-time-audit/index.html",
      guide: { title: 'Where your week went', href: 'guides/where-your-week-went/index.html' },
      summary: "See where last week went, which of it needed you, and one change to try next week. You leave with a one-page audit."
    },
    meeting: {
      title: "Weekly Team Meeting Builder", href: "tools/weekly-team-meeting-builder/index.html",
      guide: { title: 'Report first, then solve', href: 'guides/report-first-then-solve/index.html' },
      summary: "Set the length, the agenda and the ground rules for a weekly team meeting. You leave with a one-page plan."
    },
    onboarding: {
      title: 'Onboarding Plan Builder', href: 'tools/onboarding-plan-builder/index.html',
      guide: { title: 'Ready before day one', href: 'guides/ready-before-day-one/index.html' },
      // An extra line under "Why it fits" on the suggestion card.
      note: { before: 'New to the team yourself? The ', link: { title: '90-Day Leader Plan', href: 'tools/90-day-leader-plan/index.html' }, after: ' is made for that.' }
    },
    readiness: {
      title: 'Readiness Matrix Builder', href: 'tools/readiness-matrix-builder/index.html',
      guide: { title: 'What ready looks like', href: 'guides/what-ready-looks-like/index.html' },
      summary: 'Map what ready looks like in one role. Describe four stages, what you’d see at each one and how you’d know, then print a matrix to use in development conversations.'
    },
    reengage: {
      title: 'Re-engagement Planner', href: 'tools/re-engagement-planner/index.html',
      guide: { title: 'Notice, ask, check back', href: 'guides/notice-ask-check-back/index.html' },
      summary: 'Plan a conversation with someone who seems to have pulled back, then check back over the next few weeks. You leave with a plan and a check-in page.'
    },
    teamCulture: {
      title: 'Team Culture Check', href: 'tools/team-culture-check/index.html',
      guide: { title: 'Open and clear', href: 'guides/open-and-clear/index.html' },
      summary: 'Respond to 12 short statements about the last four weeks. See whether people feel safe to speak up and know what good work looks like, then get questions to ask your team.'
    },
    receivingFeedback: {
      title: 'Receiving Feedback Reflection', href: 'tools/receiving-feedback-reflection/index.html',
      guide: { title: 'Sort what fits', href: 'guides/sort-what-fits/index.html' },
      summary: 'Make sense of feedback you got, then plan a follow-up question and one thing to try. You leave with a one-page reflection.'
    },
    decisionApproach: {
      title: 'Decision Approach Picker', href: 'tools/decision-approach-picker/index.html',
      guide: { title: 'Four ways to decide', href: 'guides/four-ways-to-decide/index.html' },
      summary: 'Make one decision. Describe the situation, get a suggested way to decide and why it fits, work it through, and print a short decision record to share.'
    },
    developmentOptions: {
      title: 'Development Options Finder', href: 'tools/development-options-finder/index.html?for=lead',
      guide: { title: 'Three ways to grow', href: 'guides/three-ways-to-grow/index.html' },
      summary: 'Find a way to grow that fits the time you have and the people around you. Answer three quick questions, get one option to try and two more ideas, and print a short plan.'
    },
    developmentOptionsTeam: {
      title: 'Development Options Finder for teams', href: 'tools/development-options-finder/index.html?for=team',
      guide: { title: 'Three ways to grow', href: 'guides/three-ways-to-grow/index.html' },
      summary: 'Find a way to build learning into your team’s week. Answer three quick questions about your team, get one format to try and two more ideas, and print a short plan.',
      // Points someone planning a full training to the path on Start Here (December 13, 2026; five steps since the Training Follow-Through Planner).
      note: { before: 'Putting together a full training instead? Try the ', link: { title: 'five-step path', href: 'find/putting-together-training/index.html' }, after: '.' }
    },
    stakeholder: {
      title: 'Stakeholder Map', href: 'tools/stakeholder-map/index.html',
      guide: { title: 'Who to bring along', href: 'guides/who-to-bring-along/index.html' },
      summary: 'Map the people around a project or change. Place each by how much say they have and how much the work matters to them, get a next step for each, and print your map.'
    },
    roleRisk: {
      title: 'Role Risk Map', href: 'tools/role-risk-map/index.html',
      guide: { title: 'Cover before you need it', href: 'guides/cover-before-you-need-it/index.html' },
      summary: 'Map the key roles on your team. Place each by how much an empty seat would hurt and how hard the work is to cover, get a next step for each, and print your map.'
    },
    learningApproach: {
      title: 'Learning Approach Picker', href: 'tools/learning-approach-picker/index.html',
      guide: { title: 'Check before you train', href: 'guides/check-before-you-train/index.html' },
      summary: 'Check whether training will fix it. Answer a few questions about the work, get the approach most likely to help and why, and print a short plan.'
    },
    objectiveWriter: {
      title: 'Learning Objective Writer', href: 'tools/learning-objective-writer/index.html',
      guide: { title: 'Name what they’ll do', href: 'guides/name-what-theyll-do/index.html' },
      summary: 'Write objectives that say what people will be able to do after the training. Build each one a step at a time, then print them.'
    },
    evaluationPlanner: {
      title: 'Training Evaluation Planner', href: 'tools/training-evaluation-planner/index.html',
      guide: { title: 'Plan the check first', href: 'guides/plan-the-check-first/index.html' },
      summary: 'Plan how you’ll know a training worked. Start with what should change at work, plan back to the session, and print a short plan.'
    },
    sessionPlanner: {
      title: 'Training Session Planner', href: 'tools/training-session-planner/index.html',
      guide: { title: 'Let them try it', href: 'guides/let-them-try-it/index.html' },
      summary: 'Plan one training session around a real problem and real practice. Pick ideas for each part, then print a one-page run sheet.'
    },
    followThrough: {
      title: 'Training Follow-Through Planner', href: 'tools/training-follow-through-planner/index.html',
      guide: { title: 'Plan the weeks after', href: 'guides/plan-the-weeks-after/index.html' },
      summary: 'Plan the weeks after a training: who backs it up, when to check back, and when people practice again. Get a dated plan and a calendar file.'
    },
    conflict: {
      title: 'Conflict Conversation Planner', href: 'tools/conflict-conversation-planner/index.html',
      guide: { title: 'How much to step in', href: 'guides/how-much-to-step-in/index.html' },
      summary: 'Plan how to help when two people you lead aren’t getting along. Get a suggested way to step in and why, plan what to say, and print a short plan.'
    },
    // On All Tools only for now (owner's call, December 12, 2026): no Find page answer yet.
    readinessTalk: {
      title: 'Readiness Conversation Planner', href: 'tools/readiness-conversation-planner/index.html',
      guide: { title: 'Compare notes on growth', href: 'guides/compare-notes-on-growth/index.html' },
      summary: 'Plan a growth talk with someone you lead, using their role’s readiness matrix. Note what you’ve seen and what’s next, and print a page for them too.'
    },
    // The person's own side of the Readiness Conversation Planner (December 14, 2026): the fifth answer on the talk page.
    movingUp: {
      title: 'Moving Up Reflection', href: 'tools/moving-up-reflection/index.html',
      guide: { title: 'Want it, show it, talk it through', href: 'guides/want-it-show-it-talk-it-through/index.html' },
      summary: 'Thinking about a bigger role? Check if you want it, gather what you’ve done lately, and print a page to bring to the talk.'
    },
    // The "Something’s weighing on me" tile (December 22, 2026): these share its Find page, with the Receiving Feedback Reflection.
    emotion: {
      title: 'Emotion Wheel', href: 'tools/emotion-wheel/index.html',
      guide: { title: 'Emotion Wheel', href: 'guides/emotion-wheel/index.html' },
      summary: 'Find the word for what you’re feeling, think through what’s behind it, and leave with a short note on what to do next.'
    },
    roleFit: {
      title: 'Role Fit Reflection', href: 'tools/role-fit-reflection/index.html',
      guide: { title: 'Three ways a role fits', href: 'guides/three-ways-a-role-fits/index.html' },
      summary: 'Look at your own role three ways: whether you know what it asks, whether you want the work, and whether you have room to do it. You leave with a few questions and one small thing to try.'
    },
    whereToGrow: {
      title: 'Where to Grow Next', href: 'tools/where-to-grow-next/index.html',
      guide: { title: 'Pick one place to grow', href: 'guides/pick-one-place-to-grow/index.html' },
      // The button label when "Open the (title)" doesn't read right.
      open: 'Open Where to Grow Next',
      summary: 'Tick what’s been true this past month, pick one place to grow, and leave with a few questions and one small thing to try.'
    }
  };

  // A tool as a card option. bestFor is the line shown under "Other options".
  const tool = (id, bestFor) => ({ id, title: TOOLS[id].title, summary: TOOLS[id].summary, href: TOOLS[id].href, guide: TOOLS[id].guide, note: TOOLS[id].note, open: TOOLS[id].open, bestFor });
  const pick = (id, reason) => ({ id, reason });

  const WHY = {
    matrix: 'Get everything in one place first. The Eisenhower Matrix helps you sort each task by urgency and importance, then decide what to do now, schedule, delegate, or reconsider.',
    handoff: 'You already know what to hand off. The Delegation Planner helps you agree on what done looks like, who decides what, and when you’ll check in.',
    meeting: "A weekly meeting works best when everyone knows what it’s for. The Weekly Team Meeting Builder asks about the meeting you run, what isn’t working, how long it runs and what each part is for, then gives you a one-page plan with ground rules and a date to check how it’s going. Set aside about 10 minutes.",
    onboarding: 'Someone new can do their best work sooner when their first weeks are planned. The Onboarding Plan Builder helps you plan who they’ll meet, their first week, real work at 30, 60 and 90 days, and how decisions get made, then print a plan to go over with them. Set aside about 20 to 30 minutes.',
    method: 'Most time methods are good at one thing. The Time Method Picker asks a question or two about what’s going on, then suggests one method to try for a week, with a simple plan.',
    audit: "Before you pick a fix, it helps to see where last week went. The Strategic Time Audit asks for rough hours in a few kinds of work, checks which of it needed you, and helps you pick one change for next week. Set aside about 15 minutes.",
    busy: 'When the work keeps coming back to you, it helps to see where it runs through you and where it doesn’t. The Managing or Leading Check has ten quick statements about your last two weeks and suggests one small thing to try.'
  };

  const STARTERS = {
    time: {
      questions: [
        { id: 'time', type: 'choice', label: 'Which sounds closest?', options: [
          { value: 'list', label: 'I have a long list and don’t know where to start.' },
          { value: 'handoff', label: 'I do too much myself. I want to hand some of it off.' },
          { value: 'busy', label: 'I’m busy all the time, and the work keeps coming back to me.' },
          { value: 'method', label: 'I want a better way to run my day or my week.' },
          { value: 'audit', label: 'My week goes to meetings and interruptions, not my priorities.' },
          { value: 'unsure', label: 'I’m not sure.' }
        ] }
      ],
      options: [
        tool('eisenhower', 'When you have a list to sort.'),
        tool('delegation', 'When you do too much yourself and want to hand some off.'),
        tool('managingLeading', 'When the work keeps coming back to you.'),
        tool('timeMethod', 'When you want a new way to run your day or week.'),
        tool('timeAudit', "When your week doesn’t match what matters.")
      ],
      suggest(a) {
        if (a.time === 'list') return pick('eisenhower', WHY.matrix);
        if (a.time === 'handoff') return pick('delegation', 'Start with one thing. The Delegation Planner helps you agree on what done looks like, who decides what, and when you’ll check in. Not sure what to hand off? Sort your list in the Eisenhower Matrix first.');
        if (a.time === 'busy') return pick('managingLeading', WHY.busy);
        if (a.time === 'method') return pick('timeMethod', WHY.method);
        if (a.time === 'audit') return pick('timeAudit', WHY.audit);
        if (a.time === 'unsure') return pick('eisenhower', WHY.matrix + ' If a task could go to someone else, the matrix links you to the Delegation Planner.');
        return null;
      }
    },

    team: {
      questions: [
        { id: 'scope', type: 'choice', label: 'Who is this about?', options: [
          { value: 'person', label: 'One person.' },
          { value: 'joining', label: 'Someone new who’s joining the team.' },
          { value: 'team', label: 'The whole team.' },
          { value: 'meeting', label: 'A meeting I run with my team.' },
          { value: 'learning', label: 'How my team learns.' },
          { value: 'unsure', label: 'I’m not sure.' }
        ],
        // The question is full, so this one is a line under it (December 22, 2026).
        note: { before: 'Two people who aren’t getting along? Try the ', link: { title: 'Conflict Conversation Planner', href: 'tools/conflict-conversation-planner/index.html' }, after: '.' } },
        { id: 'owners', type: 'choice', label: 'What’s going on?', showIf: a => a.scope === 'team', options: [
          { value: 'owns', label: 'People aren’t sure who owns what.' },
          { value: 'new', label: 'I’m new to this team, or the team is going through a change.' },
          { value: 'seeEachOther', label: 'We want to understand how we see each other.' },
          { value: 'readiness', label: 'I want to set clear expectations for how people grow in a role.' },
          { value: 'culture', label: 'I want a better sense of how the team is really doing.' },
          { value: 'energy', label: 'People seem checked out or low on energy.' },
          { value: 'unsure', label: 'I’m not sure.' }
        ] },
        { id: 'team', type: 'choice', label: 'What’s going on?', showIf: a => a.scope === 'person' || a.scope === 'unsure', options: [
          { value: 'talk', label: 'I need to talk with someone about their work.' },
          { value: 'handoff', label: 'I want to hand off some work to someone.' },
          { value: 'support', label: 'I’m not sure how much support someone needs on a task.' },
          { value: 'hesitant', label: 'Someone seems hesitant about their work lately.' },
          { value: 'grow', label: 'I want to help someone grow.' },
          { value: 'energy', label: 'Someone seems checked out or low on energy.' },
          { value: 'unsure', label: 'I’m not sure.' }
        ] },
        { id: 'hesitantScope', type: 'choice', label: 'Is it about one task, or their work in general?', showIf: a => (a.scope === 'person' || a.scope === 'unsure') && a.team === 'hesitant', options: [
          { value: 'task', label: 'One task or project.' },
          { value: 'general', label: 'Their work in general, over the last few weeks.' },
          { value: 'unsure', label: 'I’m not sure.' }
        ] },
        { id: 'growTask', type: 'choice', label: 'Where are you starting from?', showIf: a => (a.scope === 'person' || a.scope === 'unsure') && a.team === 'grow', options: [
          { value: 'task', label: 'I have a task or project that could stretch them.' },
          { value: 'ideas', label: 'They know what they want to work on, and I have ideas to share.' },
          { value: 'notTalked', label: 'We haven’t talked yet about where they want to grow.' },
          { value: 'learnIdeas', label: 'I’d like ideas for how they could learn.' },
          { value: 'unsure', label: 'I’m not sure.' }
        ] }
      ],
      options: [
        tool('feedback', 'When you need to talk with someone about their work.'),
        tool('delegation', 'When you want to hand off a piece of work.'),
        tool('development', 'When you’re deciding how much support someone needs on a task.'),
        tool('coaching', 'When you want to help someone think something through.'),
        tool('reengage', 'When someone seems to have pulled back from their work.'),
        tool('roleClarity', 'When people aren’t sure who owns what.'),
        tool('ninetyDay', 'When you’re new to a team, or the team is going through a change.'),
        tool('onboarding', 'When someone new is joining the team.'),
        tool('johari', 'When you want to see how others see you.'),
        tool('readiness', 'When you want to map what ready looks like in a role.'),
        tool('teamCulture', 'When you want a read on how the team is doing.'),
        tool('meeting', "When your team meeting isn’t working."),
        tool('developmentOptions', 'When you want ideas for how someone could learn.'),
        tool('developmentOptionsTeam', 'When you want to build learning into your team’s week.')
      ],
      suggest(a) {
        if (a.scope === 'joining') return pick('onboarding', WHY.onboarding);
        if (a.scope === 'meeting') return pick('meeting', WHY.meeting);
        if (a.scope === 'learning') return pick('developmentOptionsTeam', 'Learning doesn’t need a training budget. The Development Options Finder asks what would help your team, how it works and how much time you have, then suggests one format to try, like a five-minute tip or a look back after a project, with a short plan. Set aside about 5 minutes.');
        if (a.scope === 'team') {
          if (a.owners === 'owns') return pick('roleClarity', 'The Role Clarity Builder helps you make one role clear: what it runs, what it shares, what belongs to someone else, and who decides what. Then you go through the sheet together.');
          if (a.owners === 'new') return pick('ninetyDay', 'When you’re new, or things are changing, it pays to learn before you act. The 90-Day Leader Plan helps you decide who to meet and what to ask, plan how to work with your manager, and set check-ins at day 30, 60 and 90. You leave with a plan you can print.');
          if (a.owners === 'seeEachOther') return pick('johari', 'Seeing how others see you, and sharing how you see yourself, builds trust. Every word on the list is a strength, so it works well as a team activity, with each person making their own window.');
          if (a.owners === 'readiness') return pick('readiness', 'The Readiness Matrix Builder helps you describe four stages in one role, what you’d see at each and how you’d know, then print a matrix for coaching and development conversations. Set aside about an hour.');
          if (a.owners === 'culture') return pick('teamCulture', 'When something feels off but you can’t name it, a quick read helps. The Team Culture Check asks about the last four weeks and shows whether people feel safe to speak up and clear on what good work looks like. It’s your view, so it ends with questions to ask your team. Set aside about 10 minutes.');
          if (a.owners === 'energy') return pick('teamCulture', 'Low energy across a team often comes back to whether people feel safe to speak up and clear on what good work looks like. The Team Culture Check asks about the last four weeks, shows where the team sits, and ends with questions to ask your team. Set aside about 10 minutes.');
          if (a.owners === 'unsure') return pick('roleClarity', 'Start with one role. The Role Clarity Builder lists what the role runs, what it shares, and what belongs to someone else, and marks anything that isn’t settled yet.');
          return null;
        }
        switch (a.team) {
          case 'talk': return pick('feedback', 'Whether it’s praise, a concern, or a nudge to grow, the Feedback Conversation Planner suggests an approach and helps you plan what to say, what to ask, and how to follow up.');
          case 'handoff': return pick('delegation', WHY.handoff);
          case 'support': return pick('development', 'The Team Development Map looks at one person and one task. It asks about their skill and willingness for that task and suggests whether to guide, stretch, re-engage, or direct.');
          case 'hesitant':
            if (a.hesitantScope === 'task') return pick('development', 'Start with that task. The Team Development Map asks what might be behind the hesitation, such as workload, confidence, clarity, or interest, and the answer shapes your next step.');
            if (a.hesitantScope === 'general' || a.hesitantScope === 'unsure') return pick('reengage', 'When someone pulls back, the first step is understanding why. The Re-engagement Planner helps you put words to what you’ve noticed, plan a conversation that opens things up, and check back over the next few weeks. Set aside 10 to 15 minutes.');
            return null;
          case 'grow':
            if (a.growTask === 'task') return pick('development', 'Real work is a good place to grow. The Team Development Map helps you decide how far to stretch them and how much support to give.');
            if (a.growTask === 'ideas') return pick('feedback', 'The Feedback Conversation Planner helps you agree on one thing to work toward and talk through ideas they can try next time.');
            if (a.growTask === 'learnIdeas') return pick('developmentOptions', 'Growth doesn’t have to mean a course. The Development Options Finder asks what they want to grow, how much time there is and who’s around to learn from, then suggests one option to try, two more ideas, and a short plan. Set aside about 5 minutes.');
            if (a.growTask === 'notTalked') return pick('coaching', 'Start with a conversation about where they want to go. The Coaching Approach Picker suggests an approach and helps you plan the questions you’ll ask.');
            if (a.growTask === 'unsure') return pick('coaching', 'The Coaching Approach Picker asks a few questions about the situation, then suggests whether to coach, share your experience, or give direction.');
            return null;
          case 'energy': return pick('reengage', 'When someone pulls back, the first step is understanding why. The Re-engagement Planner helps you put words to what you’ve noticed, plan a conversation that opens things up, and check back over the next few weeks. Set aside 10 to 15 minutes.');
          case 'unsure': return pick('development', 'Start with one person and one task. The Team Development Map suggests a next step and links to the planner that helps you carry it out.');
          default: return null;
        }
      }
    },

    talk: {
      questions: [
        { id: 'talk', type: 'choice', label: 'Who’s the conversation with?', options: [
          { value: 'team', label: 'Someone I lead.' },
          { value: 'conflict', label: 'Two people I lead who aren’t getting along.' },
          { value: 'senior', label: 'Someone higher up, or a client.' },
          { value: 'movingUp', label: 'Talking with someone higher up about moving up.' },
          { value: 'gotFeedback', label: 'Someone who gave me feedback.' },
          { value: 'unsure', label: 'I’m not sure.' }
        ] }
      ],
      options: [
        tool('feedback', 'When you need to talk with someone about their work.'),
        tool('executiveAsk', 'When you need a decision from someone higher up, or a client.'),
        tool('movingUp', 'When you’re thinking about a bigger role and want to talk about it.'),
        tool('receivingFeedback', 'When someone gave you feedback and it’s still on your mind.'),
        tool('conflict', 'When two people you lead aren’t getting along.')
      ],
      suggest(a) {
        switch (a.talk) {
          case 'team': return pick('feedback', 'Whether it’s praise, a concern, or a nudge to grow, the Feedback Conversation Planner suggests an approach and helps you plan what to say, what to ask, and how to follow up.');
          case 'conflict': return pick('conflict', 'You don’t have to pick a side to help. The Conflict Conversation Planner asks a few questions, suggests how much to step in, and helps you plan what to say.');
          case 'senior': return pick('executiveAsk', 'You need a decision. The Executive Ask Builder helps you say the ask in one sentence, give just enough context, prepare for concerns, and close by asking again.');
          case 'movingUp': return pick('movingUp', 'Moving Up Reflection helps you check if you want the step, gather what you’ve done, and plan what to ask.');
          case 'gotFeedback': return pick('receivingFeedback', 'Before you go back to them, sort out what was said and what fits. The Receiving Feedback Reflection helps you plan a follow-up question and one thing to try. About 10 minutes.');
          case 'unsure': return pick('feedback', 'Start here. If the conversation is a request for a decision from senior leaders, use the Executive Ask Builder instead.');
          default: return null;
        }
      }
    },

    // The "I have a decision to make" tile (December 10, 2026, with the Stakeholder Map). The Role Risk Map added a third answer (December 10, 2026).
    decide: {
      questions: [
        { id: 'decide', type: 'choice', label: 'What do you need help with?', options: [
            { value: 'how', label: 'Choosing how to make the decision.' },
            { value: 'people', label: 'Getting the right people on board with a project, change or decision.' },
            { value: 'roles', label: 'Seeing which roles would leave a gap if someone were away or left.' },
            { value: 'unsure', label: 'I’m not sure.' }
          ] }
      ],
      options: [
        tool('decisionApproach', 'When you need to choose how to make the decision.'),
        tool('stakeholder', 'When you need the right people on board.'),
        tool('roleRisk', 'When you want to plan cover for key roles.')
      ],
      suggest(a) {
        switch (a.decide) {
          case 'how': return pick('decisionApproach', 'The Decision Approach Picker asks a few questions about your decision, suggests a way to make it, and leaves you with a record of what you decided and why.');
          case 'people': return pick('stakeholder', 'The Stakeholder Map helps you see who has a say and who cares most, then suggests how to work with each of them.');
          case 'roles': return pick('roleRisk', 'The Role Risk Map helps you see which roles would be hardest to cover if the seat sat empty, then suggests a next step for each. It rates roles, not people.');
          case 'unsure': return pick('decisionApproach', 'Start with how you’ll decide. If getting people on board is the harder part, try the Stakeholder Map.');
          default: return null;
        }
      }
    },

    wrong: {
      questions: [
        { id: 'wrong', type: 'choice', label: 'What keeps happening?',
          hint: 'Most repeat problems come from how the work is set up, even when one person is involved.',
          options: [
            { value: 'process', label: 'A process, handoff, or tool keeps breaking down.' },
            { value: 'fires', label: 'The same urgent problem keeps landing on my desk.' },
            { value: 'person', label: 'It’s about one person’s work, and it has come up more than once.' },
            { value: 'training', label: 'People still aren’t doing it, and training has come up.' },
            { value: 'unsure', label: 'I’m not sure yet.' }
          ] },
        // December 13, 2026 (owner's pick B, step A): the training answer splits so the learning tools are reachable, in path order. The session answer (Training Session Planner) and the stick answer (Training Follow-Through Planner) came the same day. That's five answers plus I'm not sure, the most a question holds.
        { id: 'trainingStage', type: 'choice', label: 'Where are you with the training?', showIf: a => a.wrong === 'training', options: [
            { value: 'deciding', label: 'We’re not sure training’s the answer, or we tried it and it didn’t help.' },
            { value: 'goals', label: 'Training’s a go. I need clear goals for it.' },
            { value: 'check', label: 'Training’s a go. I want to know if it works.' },
            { value: 'session', label: 'Training’s a go. I need to plan the session itself.' },
            { value: 'stick', label: 'It’s planned or done. I want it to stick.' },
            { value: 'unsure', label: 'I’m not sure.' }
          ] }
      ],
      options: [
        tool('rootCause', 'When a process, handoff, or tool is part of the problem.'),
        tool('feedback', 'When it’s about one person’s work, and it has come up more than once.'),
        tool('learningApproach', 'When people still aren’t doing it, and training has come up.'),
        tool('objectiveWriter', 'When training’s a go and you need clear goals for it.'),
        tool('evaluationPlanner', 'When you want to know if the training works.'),
        tool('sessionPlanner', 'When training’s a go and you need to plan the session itself.'),
        tool('followThrough', 'When the training is planned or done, and you want it to stick.')
      ],
      suggest(a) {
        switch (a.wrong) {
          case 'process': return pick('rootCause', 'The Root Cause Finder suggests a method that fits your problem, helps you find the cause, and ends with a fix and a way to check it worked.');
          case 'fires': return pick('rootCause', 'When the same fire keeps coming back, the cause is usually upstream. The Root Cause Finder helps you find it and plan a fix that lasts.');
          case 'person': return pick('feedback', 'A repeat issue with one person’s work calls for a conversation, not a guess. The Feedback Conversation Planner helps you describe what you’ve seen, ask what’s getting in the way, and agree on next steps. If a process or tool is part of it, it points you to the Root Cause Finder.');
          case 'training':
            if (a.trainingStage === 'deciding') return pick('learningApproach', 'Before anyone builds a course, or runs one again, it helps to know whether training will fix it. Sometimes it will. Often something quicker works better, and this tool helps you find which.');
            if (a.trainingStage === 'goals') return pick('objectiveWriter', 'Clear goals make the whole training easier to plan. The Learning Objective Writer helps you say what people will be able to do when the training’s over, in a way you can see and check. Set aside about 5 minutes.');
            if (a.trainingStage === 'check') return pick('evaluationPlanner', 'The best time to plan the check is before the training starts. The Training Evaluation Planner starts with what should change at work, then works back to the session. Set aside about 10 minutes.');
            if (a.trainingStage === 'stick') return pick('followThrough', 'No training team to keep it going? The Training Follow-Through Planner puts the weeks after on your calendar: who backs it up, when to check back, and when people practice again. Set aside about 10 minutes.');
            if (a.trainingStage === 'session') return pick('sessionPlanner', 'No training team behind you? The Training Session Planner walks you through one session, a part at a time. It starts with the problem you’re solving and builds the session around practice. Set aside about 15 minutes.');
            if (a.trainingStage === 'unsure') return pick('learningApproach', 'Start with the problem you’re trying to solve. The Learning Approach Picker helps you name it and check whether training is the answer. If it is, the Learning Objective Writer and the Training Evaluation Planner come next.');
            return null;
          case 'unsure': return pick('rootCause', 'Start with what happened and what should have happened. The Root Cause Finder suggests a method from your answers and keeps the focus on what failed, not who.');
          default: return null;
        }
      }
    },

    // The "Something’s weighing on me" tile (December 22, 2026). It opened the Emotion Wheel until Role Fit Reflection and Where to Grow Next joined it.
    weighing: {
      questions: [
        { id: 'weighing', type: 'choice', label: 'What’s it mostly about?', options: [
          { value: 'feeling', label: 'How I’m feeling. I want to put a word to it.' },
          { value: 'role', label: 'My role. I’m not sure it fits me right now.' },
          { value: 'leading', label: 'How I’m leading. I want to pick one thing to get better at.' },
          { value: 'feedback', label: 'Feedback I got. It stung, or I can’t stop thinking about it.' },
          { value: 'unsure', label: 'I’m not sure.' }
        ] }
      ],
      options: [
        tool('emotion', 'When you want to put a word to what you’re feeling.'),
        tool('roleFit', 'When you’re not sure your role fits you right now.'),
        tool('whereToGrow', 'When you want to pick one place to grow as a leader.'),
        tool('receivingFeedback', 'When someone gave you feedback and it’s still on your mind.')
      ],
      suggest(a) {
        switch (a.weighing) {
          case 'feeling': return pick('emotion', '“Stressed” and “fine” cover a lot of ground. Once you have the right word, it’s easier to see what to do next.');
          case 'role': return pick('roleFit', 'When a role feels off, it helps to see which part is off. This one is just for you. There’s no score, and it won’t tell you to stay or go. It takes about 5 minutes.');
          case 'leading': return pick('whereToGrow', 'You don’t have to work on everything at once. Look back at your last month and pick one place to start. There’s no score, and it takes about 5 minutes.');
          case 'feedback': return pick('receivingFeedback', 'Feedback can sting even when some of it’s useful. The Receiving Feedback Reflection helps you sort what fits from what doesn’t, then pick one thing to try. It takes about 10 minutes.');
          case 'unsure': return pick('emotion', 'Start with the feeling. Once you can name it, it’s easier to tell what’s behind it, whether that’s your role, your team, or something else.');
          default: return null;
        }
      }
    }
  };
  return { TOOLS, STARTERS };
})();
