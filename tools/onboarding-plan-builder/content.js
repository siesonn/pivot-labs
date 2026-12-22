'use strict';
/*
  Onboarding Plan Builder content: the steps, the repeating lists, the decision levels,
  and the plan. The step engine is shared: assets/js/guided-planner.js.

  Written for the person bringing someone in. The plan is written to the new person, with one
  last page for the manager only ("For you, before they start"), which prints on its own page.

  Common onboarding practice, with ideas from Talya N. Bauer (SHRM Foundation, 2010) and
  Oncken and Wass (1974). Credits appear in About this tool only.
  The structure and wording are our own.

  Rules:
  - Every hire gets the same steps. Senior hire or new team member changes only the examples,
    the hints, and one tip.
  - Same suggested decision levels for everyone; check-in questions never judge the person.
  - Some onboarding phrases are registered marks. Check the design notes before adding wording.
*/
const OnboardingPlanBuilder = (() => {
  const el = GuidedPlanner.el;
  const text = value => String(value == null ? '' : value).trim();
  const isSenior = a => a.kind === 'senior';
  // An example that depends on the choice in step 1.
  const by = (a, senior, member) => (isSenior(a) ? senior : member);

  const kinds = [
    { value: 'senior', label: 'A senior hire, who will lead people or a big area of work.' },
    { value: 'member', label: 'A new member of the team.' }
  ];
  const tips = {
    senior: 'People in senior roles often feel they need to make a mark fast. Say out loud that the first month is for learning, so they don’t have to prove themselves right away.',
    member: 'New people often hold back questions so they don’t seem slow. Tell them who to ask, and that asking is expected.'
  };
  const roleHint = a => (a.kind ? 'Example: ' + by(a, 'Director of operations', 'Customer support specialist') : ' ');

  // Step 2: when to meet each person
  // by: the date to meet them by, shown in the plan when there's a start date.
  const whens = [
    { value: 'week', label: 'In the first week', plan: 'In your first week', by: a => weekEnd(a) },
    { value: 'two', label: 'In the first two weeks', plan: 'In your first two weeks', by: a => dateText(a.start, daysToFriday(a.start) + 7) },
    { value: 'month', label: 'In the first month', plan: 'In your first month', by: a => dayDate(a, 30) },
    { value: 'later', label: 'In the first three months', plan: 'In your first three months', by: a => dayDate(a, 90) }
  ];

  // Step 3: before day one
  const readyItems = [
    { value: 'equipment', label: 'The equipment they need' },
    { value: 'access', label: 'Logins and access to the systems they’ll use' },
    { value: 'team', label: 'A note to the team saying who’s joining and when' },
    { value: 'message', label: 'A message to them before they start, with where to go and who to ask for' },
    { value: 'calendar', label: 'Their first week’s calendar, with meetings already booked' },
    { value: 'own', label: 'Write your own' }
  ];
  const readyList = a => readyItems
    .filter(r => (a.ready || []).includes(r.value))
    .map(r => (r.value === 'own' ? text(a.readyOwn) : r.label))
    .filter(Boolean);

  // Step 4: the three stretches
  const stretches = [
    {
      day: 30, from: 1, above: 'Start small. The first month is mostly for learning.',
      what: a => 'Example: ' + by(a, 'Met everyone on the people list and shared what they heard', 'Handles ten simple cases without help'),
      how: a => 'Example: ' + by(a, 'A short summary we go over together', 'The cases are closed without a second check'),
      help: 'Example: Daily questions to Sam, and a weekly hour with me.'
    },
    {
      day: 60, from: 31, above: 'Something they own, with you close by.',
      what: a => 'Example: ' + by(a, 'A plan for the team’s top priority, agreed with me', 'Owns the weekly status report'),
      how: a => 'Example: ' + by(a, 'The plan is shared with the team', 'The report goes out on time for three weeks in a row'),
      help: 'Example: A weekly hour with me.'
    },
    {
      day: 90, from: 61, above: 'Work that shows they’re up to speed.',
      what: a => 'Example: ' + by(a, 'Led the quarterly review with the team', 'Runs client calls on their own'),
      how: a => 'Example: ' + by(a, 'The team leaves the review with clear next steps', 'Clients get answers without being passed along'),
      help: 'Example: Time with me every other week, and help any time it’s needed.'
    }
  ];
  const MAX_PIECES = 3;

  // Step 5: decision levels, with the same labels and printed wording as the Delegation Planner
  const levels = [
    { value: 'decide', label: 'They decide', plan: 'You decide' },
    { value: 'tell', label: 'They decide, then tell you', plan: 'You decide, then let me know' },
    { value: 'check', label: 'Check with you first', plan: 'Check with me first' },
    { value: 'na', label: 'Doesn’t apply' }
  ];
  // The same suggestions for every hire.
  const decisions = [
    { id: 'how', label: 'How to do their own work: methods, tools, and order of steps', plan: 'How to do your own work: methods, tools, and order of steps', suggested: 'decide' },
    { id: 'priorities', label: 'Day-to-day priorities in their work', plan: 'Day-to-day priorities in your work', suggested: 'tell' },
    { id: 'help', label: 'Asking others for help', suggested: 'decide' },
    { id: 'requests', label: 'Saying yes to requests from other teams', suggested: 'tell' },
    { id: 'updates', label: 'Updates to senior leaders, clients, or other teams', suggested: 'tell' },
    { id: 'deadline', label: 'Changing a deadline or a promise made to someone else', suggested: 'check' },
    { id: 'process', label: 'Changing how the team does something', suggested: 'check' },
    { id: 'spending', label: 'Spending money', suggested: 'check' }
  ];
  const MAX_OWN = 3;

  // Step 6: check-in questions, the same list for every hire
  const questions = [
    { value: 'clear', label: 'What’s been clearer than you expected, and what’s been less clear?' },
    { value: 'way', label: 'What’s getting in the way of your work?' },
    { value: 'close', label: 'What have you noticed that we might be too close to see?' },
    { value: 'meet', label: 'Who else would it help you to meet?' },
    { value: 'load', label: 'How’s the workload: too much, too little, or about right?' },
    { value: 'differently', label: 'What’s one thing I could do differently to help?' },
    { value: 'own', label: 'Write your own' }
  ];
  const MAX_QUESTIONS = 4;
  const questionList = a => questions
    .filter(q => (a.questions || []).includes(q.value))
    .map(q => (q.value === 'own' ? text(a.ownQuestion) : q.label))
    .filter(Boolean);

  // Dates. Day 1 is the start date, so day 30 is 29 days later (the same as the 90-Day Leader Plan).
  function dateText(value, days, withYear) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
    if (!m) return '';
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + days);
    const format = { month: 'long', day: 'numeric' };
    if (withYear) format.year = 'numeric';
    return d.toLocaleDateString(undefined, format);
  }
  const inParens = value => (value ? ' (' + value + ')' : '');
  // The end-of-week check-in is the Friday of the week they start.
  // A Friday or weekend start gets the next Friday.
  function daysToFriday(value) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
    if (!m) return 0;
    const day = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getDay();
    return (5 - day + 7) % 7 || 7;
  }
  const weekEnd = a => dateText(a.start, daysToFriday(a.start));
  const dayDate = (a, day) => dateText(a.start, day - 1);

  // A labeled text input inside a repeating row or a stretch
  function textInput(api, o) {
    const field = el('div', 'field');
    const label = el('label', null, o.label);
    label.htmlFor = o.id;
    field.append(label);
    const described = [];
    if (o.hint) {
      const h = el('p', 'small field-hint', o.hint);
      h.id = o.id + '-hint';
      field.append(h);
      described.push(h.id);
    }
    const input = el('input');
    input.type = 'text';
    input.id = o.id;
    input.autocomplete = 'off';
    input.maxLength = o.maxlength;
    input.value = o.value;
    const slot = o.error ? api.errorSlot('err-' + o.id) : null;
    if (slot) described.push(slot.id);
    if (described.length) input.setAttribute('aria-describedby', described.join(' '));
    input.addEventListener('input', () => {
      if (slot && text(input.value)) { slot.hidden = true; input.removeAttribute('aria-invalid'); }
      o.save(input.value);
    });
    field.append(input);
    if (slot) field.append(slot);
    return field;
  }

  function radioOptions(name, options, value, onChange, describedBy) {
    const opts = el('div', 'guide-options four-options');
    options.forEach((o, i) => {
      const lab = el('label');
      const input = el('input');
      input.type = 'radio';
      input.name = name;
      input.value = o.value;
      input.id = name + '-' + i;
      input.checked = value === o.value;
      if (describedBy) input.setAttribute('aria-describedby', describedBy);
      input.addEventListener('change', () => onChange(o.value));
      lab.append(input, el('span', null, o.label));
      opts.append(lab);
    });
    return opts;
  }

  // Step 2: people to meet, one to ten rows
  const MAX_PEOPLE = 10;
  const blankPerson = id => ({ id, who: '', why: '', when: '' });
  const personFilled = p => Boolean(text(p.who) || text(p.why) || p.when);
  const keptPeople = a => a.people.filter(p => text(p.who));

  function renderPeople(wrap, api) {
    const a = api.answers;
    wrap.append(el('p', 'row-question', 'Who should they meet?'));
    wrap.append(el('p', 'small field-hint', 'Think about people they’ll work with, people who rely on their work, and people whose work they rely on. Include the people who do the work day to day, not just leaders.'));
    const list = el('div', 'row-list');
    wrap.append(list);

    function draw(focusId) {
      list.replaceChildren();
      a.people.forEach((row, index) => {
        const card = el('div', 'row-card');
        const set = el('fieldset');
        set.append(el('legend', 'row-legend', 'Person ' + (index + 1)));
        set.append(textInput(api, {
          id: 'person-' + row.id + '-who', label: 'Who', maxlength: 100, value: row.who, error: true,
          hint: 'Example: ' + by(a, 'Head of finance', 'Priya, who handles billing questions'),
          save: v => { row.who = v; api.set('people', a.people); }
        }));
        set.append(textInput(api, {
          id: 'person-' + row.id + '-why', label: 'Why they matter to this role (optional)', maxlength: 200, value: row.why,
          hint: 'Example: ' + by(a, 'Signs off on the budget for this area', 'Sends over most of the cases for this role'),
          save: v => { row.why = v; api.set('people', a.people); }
        }));
        const whenName = 'person-' + row.id + '-when';
        const whenSet = el('fieldset', 'when-set');
        const slot = api.errorSlot('err-' + whenName);
        const opts = radioOptions(whenName, whens, row.when, value => {
          row.when = value;
          slot.hidden = true;
          opts.querySelectorAll('input').forEach(n => n.removeAttribute('aria-invalid'));
          api.set('people', a.people);
        }, slot.id);
        whenSet.append(el('legend', null, 'When'), opts, slot);
        set.append(whenSet);
        if (a.people.length > 1) {
          const remove = el('button', 'btn row-remove', 'Remove');
          remove.type = 'button';
          remove.setAttribute('aria-label', 'Remove person ' + (index + 1));
          remove.addEventListener('click', () => {
            a.people.splice(index, 1);
            api.set('people', a.people);
            draw();
            (wrap.querySelector('button.row-add') || list.querySelector('input'))?.focus();
            api.announce('Removed.');
          });
          set.append(remove);
        }
        card.append(set);
        list.append(card);
      });
      wrap.querySelector('.row-add')?.remove();
      if (a.people.length < MAX_PEOPLE) {
        const add = el('button', 'btn row-add', 'Add another person');
        add.type = 'button';
        add.addEventListener('click', () => {
          const row = blankPerson(a.nextRow++);
          a.people.push(row);
          api.set('people', a.people);
          draw('person-' + row.id + '-who');
        });
        wrap.append(add);
      } else {
        wrap.append(el('p', 'small row-add', 'That’s the most this list holds (' + MAX_PEOPLE + ').'));
      }
      if (focusId) document.getElementById(focusId)?.focus();
    }
    draw();
  }

  function validatePeople(a) {
    const errors = [];
    const missingWho = p => {
      const id = 'person-' + p.id + '-who';
      errors.push({ errorId: 'err-' + id, focusId: id,
        // With one row there is no Remove button, so the message doesn't mention it.
        message: a.people.length > 1 ? 'Add who they’ll meet, or remove this row.' : 'Add at least one person to meet.' });
    };
    // At least one person is needed.
    if (!a.people.some(personFilled)) missingWho(a.people[0]);
    a.people.forEach(p => {
      if (!personFilled(p)) return;
      if (!text(p.who)) missingWho(p);
      if (!p.when) {
        const id = 'person-' + p.id + '-when';
        errors.push({ errorId: 'err-' + id, focusId: id + '-0', message: 'Choose an answer to continue.' });
      }
    });
    return errors;
  }

  // Step 4: one block per stretch, one to three pieces of work each
  const blankPiece = id => ({ id, what: '', how: '' });
  const keptPieces = goal => goal.rows.filter(r => text(r.what) || text(r.how));

  const stretchField = s => ({
    id: 'goal-' + s.day, type: 'custom',
    render(wrap, api) {
      const a = api.answers;
      const goal = a.goals[s.day];
      wrap.classList.add('stretch');
      wrap.append(el('h3', 'stretch-title', 'By day ' + s.day),
        el('p', 'row-question', 'What will they have done by day ' + s.day + '?'),
        el('p', 'small field-hint', s.above));
      const list = el('div', 'row-list');
      const addSlot = el('div');
      wrap.append(list, addSlot);

      function draw(focusId) {
        list.replaceChildren();
        goal.rows.forEach((row, index) => {
          const card = el('div', 'row-card');
          const set = el('fieldset');
          set.append(el('legend', 'row-legend', 'Day ' + s.day + ', piece of work ' + (index + 1)));
          const base = 'goal-' + s.day + '-' + row.id;
          set.append(textInput(api, {
            id: base + '-what', label: 'What (optional)', maxlength: 250, value: row.what, hint: s.what(a),
            save: v => { row.what = v; api.set('goals', a.goals); }
          }));
          set.append(textInput(api, {
            id: base + '-how', label: 'How you’ll both know it’s done (optional)', maxlength: 250, value: row.how, hint: s.how(a),
            save: v => { row.how = v; api.set('goals', a.goals); }
          }));
          if (goal.rows.length > 1) {
            const remove = el('button', 'btn row-remove', 'Remove');
            remove.type = 'button';
            remove.setAttribute('aria-label', 'Remove day ' + s.day + ' piece of work ' + (index + 1));
            remove.addEventListener('click', () => {
              goal.rows.splice(index, 1);
              api.set('goals', a.goals);
              draw();
              (addSlot.querySelector('button') || list.querySelector('input'))?.focus();
              api.announce('Removed.');
            });
            set.append(remove);
          }
          card.append(set);
          list.append(card);
        });
        addSlot.replaceChildren();
        if (goal.rows.length < MAX_PIECES) {
          const add = el('button', 'btn row-add', 'Add another');
          add.type = 'button';
          add.setAttribute('aria-label', 'Add another piece of work by day ' + s.day);
          add.addEventListener('click', () => {
            const row = blankPiece(a.nextRow++);
            goal.rows.push(row);
            api.set('goals', a.goals);
            draw('goal-' + s.day + '-' + row.id + '-what');
          });
          addSlot.append(add);
        } else {
          addSlot.append(el('p', 'small row-add', 'That’s the most this list holds (' + MAX_PIECES + ').'));
        }
        if (focusId) document.getElementById(focusId)?.focus();
      }
      draw();

      wrap.append(textInput(api, {
        id: 'goal-' + s.day + '-help', label: 'What help will they have? (optional)', maxlength: 300, value: goal.help, hint: s.help,
        save: v => { goal.help = v; api.set('goals', a.goals); }
      }));
    }
  });

  // Step 5: one card per decision, plus up to three of the manager's own
  function renderDecisions(wrap, api) {
    const a = api.answers;
    wrap.append(el('p', 'row-question', 'For now, who decides?'),
      el('p', 'small field-hint', 'We’ve marked a suggested starting point. Change any that don’t fit.'));
    const list = el('div', 'decision-list');
    wrap.append(list);
    decisions.forEach(d => {
      const card = el('div', 'decision-card');
      const set = el('fieldset');
      const legend = el('legend', 'decision-legend');
      const tag = el('span', 'tag', 'Suggested');
      legend.append(el('span', null, d.label + ' '), tag);
      const updateTag = () => { tag.hidden = a.decisions[d.id] !== d.suggested; };
      set.append(legend, radioOptions('decision-' + d.id, levels, a.decisions[d.id], value => {
        a.decisions[d.id] = value;
        updateTag();
        api.set('decisions', a.decisions);
      }));
      updateTag();
      card.append(set);
      list.append(card);
    });

    const customList = el('div', 'decision-list');
    const addSlot = el('div');
    wrap.append(customList, addSlot);
    function drawOwn(focusId) {
      customList.replaceChildren();
      a.custom.forEach((c, index) => {
        const card = el('div', 'decision-card');
        const set = el('fieldset');
        set.append(el('legend', 'decision-legend', 'Your decision ' + (index + 1)));
        const textId = 'custom-text-' + c.id;
        set.append(textInput(api, {
          id: textId, label: 'Another decision', maxlength: 200, value: c.text, error: true,
          hint: 'Example: Booking travel',
          save: v => { c.text = v; api.set('custom', a.custom); }
        }));
        const name = 'custom-level-' + c.id;
        const slot = api.errorSlot('err-' + name);
        const opts = radioOptions(name, levels, c.level, value => {
          c.level = value;
          slot.hidden = true;
          opts.querySelectorAll('input').forEach(n => n.removeAttribute('aria-invalid'));
          api.set('custom', a.custom);
        }, slot.id);
        const levelSet = el('fieldset', 'when-set');
        levelSet.append(el('legend', null, 'Who decides?'), opts, slot);
        const remove = el('button', 'btn row-remove', 'Remove');
        remove.type = 'button';
        remove.setAttribute('aria-label', 'Remove your decision ' + (index + 1));
        remove.addEventListener('click', () => {
          a.custom.splice(index, 1);
          api.set('custom', a.custom);
          drawOwn();
          addSlot.querySelector('button')?.focus();
          api.announce('Removed.');
        });
        set.append(levelSet, remove);
        card.append(set);
        customList.append(card);
      });
      addSlot.replaceChildren();
      if (a.custom.length < MAX_OWN) {
        const add = el('button', 'btn row-add', 'Add a decision');
        add.type = 'button';
        add.addEventListener('click', () => {
          const id = a.nextRow++;
          a.custom.push({ id, text: '', level: '' });
          api.set('custom', a.custom);
          drawOwn('custom-text-' + id);
        });
        addSlot.append(add);
      } else {
        addSlot.append(el('p', 'small row-add', 'That’s the most this list holds (' + MAX_OWN + ').'));
      }
      if (focusId) document.getElementById(focusId)?.focus();
    }
    drawOwn();
  }

  function validateDecisions(a) {
    const errors = [];
    a.custom.forEach(c => {
      if (!text(c.text)) errors.push({ errorId: 'err-custom-text-' + c.id, focusId: 'custom-text-' + c.id, message: 'Name this decision, or remove it.' });
      if (!c.level) errors.push({ errorId: 'err-custom-level-' + c.id, focusId: 'custom-level-' + c.id + '-0', message: 'Choose who makes this call.' });
    });
    return errors;
  }

  function decisionGroups(a) {
    const groups = { decide: [], tell: [], check: [] };
    decisions.forEach(d => { if (groups[a.decisions[d.id]]) groups[a.decisions[d.id]].push(d.plan || d.label); });
    a.custom.forEach(c => { if (groups[c.level] && text(c.text)) groups[c.level].push(text(c.text)); });
    return groups;
  }

  // Step 6: up to four questions. Once four are picked, the rest can't be ticked until one is unticked.
  function renderQuestions(wrap, api) {
    const a = api.answers;
    const set = el('fieldset');
    const hint = el('p', 'hint', 'Pick up to four. They’re about what they’ve noticed, not a grade.');
    hint.id = 'hint-questions';
    const opts = el('div', 'guide-options');
    const slot = api.errorSlot('err-questions');
    const boxes = [];
    const limit = () => {
      const full = a.questions.length >= MAX_QUESTIONS;
      boxes.forEach(b => {
        b.disabled = full && !b.checked;
        b.closest('label').classList.toggle('is-off', b.disabled);
      });
    };
    questions.forEach((q, i) => {
      const lab = el('label');
      const input = el('input');
      input.type = 'checkbox';
      input.name = 'questions';
      input.value = q.value;
      input.id = 'questions-' + i;
      input.checked = a.questions.includes(q.value);
      input.addEventListener('change', () => {
        const picked = boxes.filter(b => b.checked).map(b => b.value);
        if (picked.length) { slot.hidden = true; boxes.forEach(b => b.removeAttribute('aria-invalid')); }
        api.set('questions', picked);
        limit();
      });
      boxes.push(input);
      lab.append(input, el('span', null, q.label));
      opts.append(lab);
    });
    set.append(el('legend', null, 'Which questions will you ask at every check-in?'), hint, opts, slot);
    set.setAttribute('aria-describedby', 'hint-questions err-questions');
    limit();
    wrap.append(set);
  }
  const validateQuestions = a => (a.questions.length ? [] : [{ errorId: 'err-questions', focusId: 'questions-0', message: 'Pick at least one question.' }]);

  // The plan
  function section(title, step, api, label) {
    const s = el('section', 'brief-section');
    const head = el('div', 'brief-section-head');
    head.append(el('h3', null, title), editButton(step, api, label));
    s.append(head);
    return s;
  }
  function editButton(step, api, label) {
    const edit = el('button', 'btn brief-edit no-print', 'Edit');
    edit.type = 'button';
    edit.setAttribute('aria-label', 'Edit ' + label);
    edit.addEventListener('click', () => api.goTo(step));
    return edit;
  }
  function list(items, cls) {
    const ul = el('ul', cls);
    items.forEach(t => ul.append(el('li', null, t)));
    return ul;
  }
  // "Label: what they typed," with the typed text keeping its line breaks.
  function labeled(label, value) {
    const p = el('p', 'plan-line');
    p.append(el('strong', null, label + ': '), el('span', 'brief-text', value));
    return p;
  }
  function part(title, value) {
    const box = el('div', 'plan-part');
    box.append(el('h4', null, title), el('p', 'brief-text', value));
    return box;
  }
  function brand() {
    const b = el('div', 'brief-brand', 'Pivot Labs');
    b.append(el('span', null, 'Navigating Everyday Leadership'));
    return b;
  }

  function peopleSection(a, api) {
    const s = section('People you’ll meet', 'people', api, 'the people to meet');
    whens.forEach(w => {
      const rows = keptPeople(a).filter(p => p.when === w.value);
      if (!rows.length) return;
      const box = el('div', 'plan-part');
      const ul = el('ul');
      rows.forEach(p => {
        const li = el('li');
        li.append(el('strong', null, text(p.who)));
        if (text(p.why)) li.append(document.createTextNode(': ' + text(p.why)));
        ul.append(li);
      });
      const date = w.by(a);
      box.append(el('h4', null, w.plan + inParens(date ? 'by ' + date : '')), ul);
      s.append(box);
    });
    if (text(a.goTo)) s.append(labeled('Your go-to person for everyday questions', text(a.goTo)));
    if (text(a.upClose)) s.append(labeled('Seeing the work up close', text(a.upClose)));
    return s;
  }

  function weekSection(a, api) {
    const any = text(a.dayOne) || text(a.restWeek) || text(a.notYet) || a.endCheck === 'yes';
    if (!any) return null;
    const when = dateText(a.start, 0);
    const s = section('Your first week' + (when ? ' (week of ' + when + ')' : ''), 'week', api, 'the first week');
    if (text(a.dayOne)) s.append(part('Day one', text(a.dayOne)));
    if (text(a.restWeek)) s.append(part('The rest of the week', text(a.restWeek)));
    if (text(a.notYet)) {
      const box = part('Not on your plate yet', text(a.notYet));
      box.append(el('p', null, 'So you can focus on learning first.'));
      s.append(box);
    }
    if (a.endCheck === 'yes') {
      s.append(labeled('End of the week' + inParens(weekEnd(a)), 'a short check-in on what’s been clear so far, and what’s still confusing.'));
    }
    return s;
  }

  function goalsSection(a, api) {
    const s = section('Days 30, 60 and 90', 'goals', api, 'days 30, 60 and 90');
    stretches.forEach(st => {
      const goal = a.goals[st.day];
      const box = el('div', 'plan-part plan-stretch');
      box.append(el('h4', null, 'By day ' + st.day + inParens(dayDate(a, st.day))));
      const rows = keptPieces(goal);
      if (rows.length) {
        const ul = el('ul');
        rows.forEach(r => {
          const li = el('li');
          if (text(r.what)) li.append(el('span', 'plan-what', text(r.what)));
          if (text(r.how)) {
            const how = el('span', 'plan-how');
            how.append(el('em', null, 'How we’ll both know: '), document.createTextNode(text(r.how)));
            li.append(how);
          }
          ul.append(li);
        });
        box.append(ul);
      } else box.append(el('p', null, 'Not set yet. We’ll decide this together by day ' + st.day + '.'));
      if (text(goal.help)) box.append(labeled('Help along the way', text(goal.help)));
      s.append(box);
    });
    s.append(el('p', 'plan-after', 'We’ll go over these together in your first week, so we agree on what done looks like.'));
    return s;
  }

  function decisionSection(a, api) {
    const groups = decisionGroups(a);
    const used = levels.slice(0, 3).filter(l => groups[l.value].length);
    if (!used.length && !text(a.howWork)) return null;
    const s = section('How decisions get made here', 'decisions', api, 'how decisions get made');
    if (used.length) {
      const wrap = el('div', 'brief-groups');
      used.forEach(l => {
        const g = el('div');
        g.append(el('h4', null, l.plan), list(groups[l.value]));
        wrap.append(g);
      });
      s.append(wrap);
    }
    if (text(a.howWork)) s.append(labeled('How things work here', text(a.howWork)));
    if (used.length) s.append(el('p', 'plan-after', 'This is for now. We’ll look at it again at the day 60 check-in and move what we can toward “You decide.”'));
    return s;
  }

  // hasSheet: leave out the decisions sheet reminder when the plan has no sheet.
  function checkinSection(a, api, hasSheet) {
    const s = section('Check-ins', 'checkins', api, 'the check-ins');
    const dates = el('ul', 'checkin-list');
    const add = (label, line) => {
      const li = el('li');
      li.append(el('strong', null, label + ': '), document.createTextNode(line));
      dates.append(li);
    };
    if (a.endCheck === 'yes') add('End of the first week' + inParens(weekEnd(a)), 'a short check-in on what’s been clear so far, and what’s still confusing.');
    const lines = {
      30: 'we’ll go over the work for days 1 to 30.',
      60: 'we’ll go over the work for days 31 to 60' + (hasSheet ? ', and look at the decisions sheet again.' : '.'),
      90: 'we’ll go over the work for days 61 to 90, and talk about what comes next: the work for the next three months, and how you’d like to grow.'
    };
    stretches.forEach(st => {
      const date = dayDate(a, st.day);
      add(date ? 'Day ' + st.day + ' (' + date + ')' : 'About ' + st.day + ' days in', lines[st.day]);
    });
    s.append(dates);
    const asked = el('div', 'plan-part');
    asked.append(el('h4', null, 'Questions I’ll ask each time:'), list(questionList(a)));
    s.append(asked);
    return s;
  }

  // The last page, for the manager only. It prints on a page of its own.
  function managerPage(a, api) {
    const page = el('article', 'brief manager-page');
    page.setAttribute('aria-label', 'For you, before they start');
    const top = el('div', 'brief-section-head');
    top.append(el('h3', 'manager-title', 'For you, before they start'), editButton('week', api, 'what to have ready'));
    page.append(brand(), top,
      el('p', null, 'This page is for you. The rest of the plan is written for ' + (text(a.name) || 'them') + '.'));
    if (tips[a.kind]) page.append(el('p', 'manager-tip', tips[a.kind]));
    const ready = readyList(a);
    if (ready.length) {
      const s = el('section', 'brief-section');
      s.append(el('h3', null, 'Before day one'), list(ready, 'check-list'));
      page.append(s);
    }
    const s = el('section', 'brief-section');
    const p = el('p');
    const link = el('a', null, 'Feedback Conversation Planner');
    link.href = '../feedback-conversation-planner/index.html';
    link.target = '_blank';
    link.rel = 'noopener';
    link.append(el('span', 'visually-hidden', ' (opens in a new tab)'));
    p.append('At each check-in, share one thing you’ve seen go well, too. If something needs a harder conversation, the ', link, ' can help.');
    s.append(p);
    page.append(s);
    return page;
  }

  function renderResult(container, a, api) {
    const head = el('div', 'result-head no-print');
    head.append(el('p', 'eyebrow', 'Your plan'), el('h2', null, 'Your onboarding plan'));
    container.append(head);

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

    const brief = el('article', 'brief plan');
    brief.setAttribute('aria-label', 'Onboarding plan');
    const top = el('div', 'brief-top');
    const titleWrap = el('div');
    titleWrap.append(el('h3', 'brief-title', text(a.name) ? 'Welcome, ' + text(a.name) : 'Welcome to the team'));
    const meta = [text(a.role)];
    if (a.start) meta.push('Starts ' + dateText(a.start, 0, true));
    titleWrap.append(el('p', 'brief-meta', meta.filter(Boolean).join(' · ')));
    top.append(titleWrap, editButton('who', api, 'who’s joining'));
    brief.append(brand(), top,
      el('p', 'plan-opening', 'Here’s what we’ve planned for your first three months: who you’ll meet, how your first week goes, the work you’ll take on, and how decisions get made here. It’s a starting point, so tell me what’s missing.'));

    const sheet = decisionSection(a, api);
    [peopleSection(a, api), weekSection(a, api), goalsSection(a, api), sheet]
      .forEach(s => { if (s) brief.append(s); });

    // Check-ins and the footer stay together on paper, so the footer never prints alone.
    const end = el('div', 'brief-end');
    const foot = el('footer', 'brief-foot');
    foot.append(el('p', null, 'Made with the Pivot Labs Onboarding Plan Builder · ' +
      new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })));
    end.append(checkinSection(a, api, Boolean(sheet)), foot);
    brief.append(end);

    container.append(brief, managerPage(a, api));
  }

  const steps = [
    {
      id: 'who',
      title: 'Who’s joining',
      intro: 'A few details about the person and the role. They go at the top of your plan and set its dates.',
      fields: [
        { id: 'kind', type: 'choice', label: 'Which fits best?',
          hint: 'Someone moving over from another team counts too. Your choice changes the examples you see, not the steps.',
          options: kinds },
        { id: 'name', type: 'text', maxlength: 60, optional: true, label: 'Their name',
          hint: 'It goes at the top of the plan. Leave it blank if you’d rather.' },
        { id: 'role', type: 'text', maxlength: 100, label: 'Their role', hint: roleHint, error: 'Add the role, even a rough title.' },
        { id: 'start', type: 'date', optional: true, label: 'Start date',
          hint: 'We’ll put dates on the first week and the check-\u2060ins at 30, 60 and 90 days. Leave it blank if you’d rather not.' }
      ]
    },
    {
      id: 'people',
      title: 'People to meet',
      intro: 'Who they know shapes how quickly they can do the job. List the people who matter most to their success, and when they should meet.',
      fields: [
        { id: 'people', type: 'custom', render: renderPeople, validate: validatePeople },
        { id: 'goTo', type: 'text', maxlength: 100, optional: true, label: 'Who’s their go-to person for everyday questions?',
          hint: 'Someone other than you, so small questions don’t have to wait for your calendar. Example: Sam on the support team.' },
        { id: 'upClose', type: 'textarea', maxlength: 400, optional: true, label: 'Where can they see the work up close?',
          hint: a => 'Example: ' + by(a, 'A morning with the front-line team before planning any changes.', 'Sit in on three client calls with Jordan.') }
      ]
    },
    {
      id: 'week',
      title: 'The first week',
      intro: 'A first week that’s ready for them tells them they were expected. Plan what’s set up before they arrive, how day one goes, and what the rest of the week is for.',
      fields: [
        { id: 'ready', type: 'multi', optional: true, label: 'What will be ready before day one?',
          hint: 'Choose all that fit. They print as a checklist.', options: readyItems },
        { id: 'readyOwn', type: 'text', maxlength: 200, showIf: a => (a.ready || []).includes('own'),
          label: 'Something else to have ready', hint: 'Example: Their name on the team list' },
        { id: 'dayOne', type: 'textarea', maxlength: 500, optional: true, label: 'How will day one go?',
          hint: a => 'Example: ' + by(a, 'Time with me first thing, lunch with the leadership team, and an afternoon to get set up. No big decisions yet.',
            'Meet the team in the morning, lunch with Sam, set up accounts in the afternoon, and a check-in before the end of the day.') },
        { id: 'restWeek', type: 'textarea', maxlength: 500, optional: true, label: 'What’s the rest of the week for?',
          hint: a => 'Example: ' + by(a, 'Meetings from the people list, reading the last two quarters’ reports, and one small piece of real work.',
            'Shadow Jordan, learn the case system, and handle a first simple case with help.') },
        { id: 'notYet', type: 'textarea', maxlength: 400, optional: true, label: 'What will you keep off their plate for now?',
          hint: a => 'Example: ' + by(a, 'Budget planning and new projects, until they’ve met everyone on the people list.',
            'Phone shifts and after-hours coverage, until week three.') },
        { id: 'endCheck', type: 'choice', label: 'Will you check in at the end of the week?',
          options: [{ value: 'yes', label: 'Yes, a short check-in' }, { value: 'no', label: 'Not this week' }] }
      ]
    },
    {
      id: 'goals',
      title: '30, 60 and 90 days',
      intro: 'Real work teaches the role faster than reading about it. For each stretch, name one to three things they’ll have done, and the help they’ll have along the way.',
      fields: stretches.map(stretchField)
    },
    {
      id: 'decisions',
      title: 'How decisions get made here',
      intro: 'New people often don’t know what they’re allowed to decide, so they either ask about everything or guess. Mark what they can decide on their own for now, and what to check with you first.',
      fields: [
        { id: 'decisions', type: 'custom', render: renderDecisions, validate: validateDecisions },
        { id: 'howWork', type: 'textarea', maxlength: 600, optional: true, label: 'Anything else about how things work here?',
          hint: a => 'The unwritten rules a new person usually learns the hard way. Example: ' +
            by(a, 'Big decisions go to the Tuesday leadership meeting. Finance needs two weeks’ notice for anything outside the budget.',
              'If something’s urgent, call instead of emailing. We cover for each other on Fridays.') }
      ]
    },
    {
      id: 'checkins',
      title: 'Check-ins',
      intro: 'A set time at 30, 60 and 90 days gives you both room to say what’s working and what isn’t, before small things grow. Asking the same questions each time makes it easier to see what’s changing.',
      fields: [
        { id: 'questions', type: 'custom', render: renderQuestions, validate: validateQuestions },
        { id: 'ownQuestion', type: 'text', maxlength: 200, showIf: a => a.questions.includes('own'), label: 'Your question',
          hint: 'Example: What do you wish you’d known on day one?', error: 'Write your question, or untick “Write your own.”' }
      ]
    }
  ];

  function initialAnswers() {
    const suggested = {};
    decisions.forEach(d => { suggested[d.id] = d.suggested; });
    const goals = {};
    let id = 1;
    const people = [blankPerson(id++)];
    stretches.forEach(s => { goals[s.day] = { rows: [blankPiece(id++)], help: '' }; });
    return {
      kind: '', name: '', role: '', start: '',
      people, goTo: '', upClose: '',
      ready: [], readyOwn: '', dayOne: '', restWeek: '', notYet: '', endCheck: '',
      goals,
      decisions: suggested, custom: [], howWork: '',
      questions: [], ownQuestion: '',
      nextRow: id
    };
  }
  // Blank rows and the row counter don't count as work.
  function normalized(a) {
    const goals = {};
    stretches.forEach(s => { goals[s.day] = { rows: keptPieces(a.goals[s.day]).map(r => ({ ...r, id: 0 })), help: a.goals[s.day].help }; });
    return JSON.stringify({ ...a, nextRow: 0, goals, people: a.people.filter(personFilled).map(p => ({ ...p, id: 0 })) });
  }
  const blank = normalized(initialAnswers());
  const isDirty = a => normalized(a) !== blank;

  // The role example follows the choice made on the same step. Runs after the engine saves the choice.
  function followKind(planner) {
    document.getElementById('planner-form').addEventListener('change', e => {
      if (e.target.name !== 'kind') return;
      const hint = document.getElementById('hint-role');
      if (hint) hint.textContent = roleHint(planner.answers);
    });
  }

  return { steps, initialAnswers, isDirty, renderResult,
    copy: [{ label: 'Copy plan', done: 'Plan copied.', from: 'article.plan' },
      { label: 'Copy your page', done: 'Your page copied.', from: 'article.manager-page' }],
    resultTitle: 'Your plan', finishLabel: 'Review my plan',
    followKind,
    // Exposed for testing.
    decisionGroups, questionList, readyList, dateText, daysToFriday };
})();
