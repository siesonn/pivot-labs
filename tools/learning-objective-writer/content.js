'use strict';
/*
  Learning Objective Writer content: about the training, one to five objectives, and the one-page result.
  The step engine is shared: assets/js/guided-planner.js.

  No one way of writing objectives is proven best (research: builds/objective-writer/research.md in the
  project files, December 12, 2026). The sentence follows the ABCD format (who, do what, in what situation,
  how well), usually credited to Heinich, Molenda and Russell's Instructional Media textbooks, which built
  on Robert F. Mager's three parts. ABCD is NOT Mager's: his model has no audience part. The six levels
  follow Anderson and Krathwohl's 2001 revision of Bloom's taxonomy, in our own plain names. The "I can"
  version follows Moss and Brookhart's learning targets (2012). Starting from what should change at work,
  and the closing check, follow backward design (Wiggins and McTighe, 1998). "Is training the answer?"
  is common practice. SMART is left out on purpose (made for management goals, not learning).
  Names (ABCD, Bloom, Understanding by Design, SMART) appear only in About this tool and Sources.

  Bias Check: nothing here is about a person. "Who's it for?" names a group, defaults to "people", and
  only shows on this page and the printout. "How you'll know" lines work in person or on a video call.
  The same answers always give the same result.
*/
const LearningObjectiveWriter = (() => {
  const el = GuidedPlanner.el;
  const text = value => (value || '').trim();
  const MAX = 5;

  const tools = {
    rootCause: { name: 'Root Cause Finder', href: '../root-cause-finder/index.html' },
    roleClarity: { name: 'Role Clarity Builder', href: '../role-clarity-builder/index.html' },
    learningApproach: { name: 'Learning Approach Picker', href: '../learning-approach-picker/index.html' }
  };

  // Step 1: what's behind the need. Three answers point away from training, gently.
  const needs = [
    { value: 'skill', label: 'They haven’t learned how yet.' },
    { value: 'support', label: 'They know how, but they don’t have the time, tools, or support.',
      line: 'Training may not fix this. When people already know how, look at what’s getting in the way.', tool: 'rootCause' },
    { value: 'clear', label: 'They know how, but it isn’t clear what’s expected.',
      line: 'Training may not fix this, but clear expectations might.', tool: 'roleClarity' },
    { value: 'unsure', label: 'I’m not sure yet.',
      line: 'That’s worth finding out first.', tool: 'learningApproach' }
  ];
  const need = a => needs.find(n => n.value === a.need);
  const needLine = a => {
    const n = need(a);
    if (!n || !n.line) return '';
    return n.line + (n.tool ? ' The ' + tools[n.tool].name + ' can help.' : '');
  };

  // Step 2: the six levels, low to high (Anderson and Krathwohl, 2001), in our own words.
  const levels = [
    { value: 'remember', label: 'Remember it', meaning: 'Recall facts, steps, or terms.',
      words: 'list, name, recall, identify, define', check: 'Ask them to list or name it without notes.' },
    { value: 'explain', label: 'Explain it', meaning: 'Say what it means in their own words.',
      words: 'explain, describe, summarize, give an example of', check: 'Ask them to explain it to someone in their own words.' },
    { value: 'use', label: 'Use it', meaning: 'Do it in a real or practice situation.',
      words: 'use, apply, carry out, demonstrate, complete', check: 'Watch them do it on a real or practice example.' },
    { value: 'break', label: 'Break it down', meaning: 'Look at the parts and how they connect.',
      words: 'compare, sort, tell apart, find the cause of', check: 'Give them a case and ask them to sort it out.' },
    { value: 'judge', label: 'Judge it', meaning: 'Decide what’s best and say why.',
      words: 'choose, rank, recommend, defend', check: 'Give them two or three options. Ask which they’d pick and why.' },
    { value: 'make', label: 'Make something new', meaning: 'Put pieces together into something of their own.',
      words: 'create, design, plan, write', check: 'Ask them to make one, then look at it together.' }
  ];
  const level = value => levels.find(l => l.value === value);

  // Words you can't see someone do. Checked at the start of "Do what?".
  const fuzzy = ['be familiar with', 'be aware of', 'understand', 'appreciate', 'realize', 'learn', 'grasp', 'know'];
  // People often type the words the sentence already has. Drop them so it never says "be able to be able to".
  function cleanWhat(value) {
    let s = text(value).replace(/[.!]+$/, '');
    s = s.replace(/^(will\s+)?(be\s+able\s+to|able\s+to)\s+/i, '').replace(/^to\s+/i, '');
    return s;
  }
  const cleanPart = value => text(value).replace(/^,\s*/, '').replace(/[.!]+$/, '');
  function fuzzyWord(value) {
    const s = cleanWhat(value).toLowerCase();
    return fuzzy.find(w => s === w || s.startsWith(w + ' ') || s.startsWith(w + ','));
  }
  const twoInOne = value => /\band\b/i.test(cleanWhat(value));

  function tail(row) {
    const where = cleanPart(row.where);
    const well = cleanPart(row.well);
    return cleanWhat(row.what) + (where ? ' ' + where : '') + (well ? ', ' + well : '') + '.';
  }
  const who = a => text(a.who) || 'people';
  const sentence = (a, row) => 'By the end, ' + who(a) + ' will be able to ' + tail(row);
  const iCan = row => 'I can ' + tail(row);
  function preview(a, row) {
    const what = cleanWhat(row.what) || '[do what]';
    const where = cleanPart(row.where) || '[in what situation]';
    const well = cleanPart(row.well) || '[how well]';
    return 'By the end, ' + who(a) + ' will be able to ' + what + ' ' + where + ', ' + well + '.';
  }

  const rowFilled = r => text(r.what) || text(r.where) || text(r.well);
  const keptRows = a => a.objectives.filter(rowFilled);
  const blankRow = id => ({ id, level: '', what: '', where: '', well: '' });
  const inputId = (rowId, col) => 'objective-' + rowId + '-' + col;
  const errId = (rowId, col) => 'err-' + inputId(rowId, col);
  // Every objective is about remembering or explaining.
  const allLow = a => {
    const rows = keptRows(a);
    return rows.length > 0 && rows.every(r => r.level === 'remember' || r.level === 'explain');
  };

  const columns = [
    { id: 'what', label: 'Do what?', maxlength: 160, hint: 'Start with a word you could watch them do, like one from the list.',
      placeholder: 'give feedback on a recent piece of work' },
    { id: 'where', label: 'In what situation?', optional: true, maxlength: 120,
      hint: 'Where, or with what help? For example, “using the checklist” or “in a practice conversation.”' },
    { id: 'well', label: 'How well?', optional: true, maxlength: 120,
      hint: 'What does good enough look like? For example, “with no missed steps” or “in under five minutes.”' }
  ];

  function renderObjectives(wrap, api) {
    const a = api.answers;
    const list = el('div', 'row-list');
    wrap.append(list);

    function notesFor(row) {
      const out = [];
      const word = fuzzyWord(row.what);
      if (word) {
        const shown = word.charAt(0).toUpperCase() + word.slice(1);
        out.push('“' + shown + '” is hard to see from the outside. What would someone do to show it? Try a word from the list above.');
      }
      if (text(row.what) && twoInOne(row.what)) out.push('This might be two things. If someone could do one without the other, split it into two objectives.');
      return out;
    }

    function draw(focusId) {
      list.replaceChildren();
      a.objectives.forEach((row, index) => {
        const card = el('div', 'row-card');
        const set = el('fieldset');
        set.append(el('legend', 'row-legend', 'Objective ' + (index + 1)));

        // The level, as a radio list. "Words that fit" shows only for the level picked, so the card stays short.
        const levelSet = el('fieldset', 'level-set');
        const levelErr = api.errorSlot(errId(row.id, 'level'));
        levelSet.append(el('legend', null, 'What should they be able to do with it?'));
        const levelHint = el('p', 'hint', 'If people need to do this at work, aim for Use it or higher.');
        levelHint.id = inputId(row.id, 'level') + '-hint';
        levelSet.append(levelHint);
        levelSet.setAttribute('aria-describedby', levelHint.id + ' ' + levelErr.id);
        const opts = el('div', 'guide-options level-options');
        levels.forEach((l, i) => {
          const lab = el('label');
          const input = el('input');
          input.type = 'radio';
          input.name = 'level-' + row.id;
          input.value = l.value;
          input.id = inputId(row.id, 'level') + '-' + i;
          input.checked = row.level === l.value;
          input.addEventListener('change', () => {
            row.level = l.value;
            levelErr.hidden = true;
            opts.querySelectorAll('input').forEach(n => n.removeAttribute('aria-invalid'));
            api.set('objectives', a.objectives);
            update();
          });
          const span = el('span');
          span.append(el('strong', null, l.label + '. '), document.createTextNode(l.meaning));
          lab.append(input, span);
          opts.append(lab);
        });
        const words = el('p', 'level-words');
        words.setAttribute('aria-live', 'polite');
        levelSet.append(opts, words, levelErr);
        set.append(levelSet);

        const inputs = {};
        columns.forEach(c => {
          const field = el('div', 'field');
          const id = inputId(row.id, c.id);
          const label = el('label', null, c.label + (c.optional ? ' (optional)' : ''));
          label.htmlFor = id;
          const h = el('p', 'small field-hint', c.hint);
          h.id = id + '-hint';
          const slot = api.errorSlot(errId(row.id, c.id));
          const input = el('input');
          input.type = 'text';
          input.autocomplete = 'off';
          input.maxLength = c.maxlength;
          input.id = id;
          if (c.placeholder) input.placeholder = c.placeholder;
          input.value = row[c.id];
          input.setAttribute('aria-describedby', h.id + ' ' + slot.id);
          input.addEventListener('input', () => {
            row[c.id] = input.value;
            if (text(input.value)) { slot.hidden = true; input.removeAttribute('aria-invalid'); }
            api.set('objectives', a.objectives);
            update();
          });
          inputs[c.id] = input;
          field.append(label, h, input, slot);
          if (c.id === 'what') {
            const note = el('p', 'planner-note objective-note');
            note.setAttribute('aria-live', 'polite');
            field.append(note);
            inputs.note = note;
          }
          set.append(field);
        });

        const prev = el('div', 'objective-preview');
        prev.append(el('p', 'objective-preview-label', 'Your objective so far'));
        const prevText = el('p', 'objective-preview-text');
        prev.append(prevText);
        set.append(prev);

        function update() {
          const l = level(row.level);
          words.textContent = l ? 'Words that fit: ' + l.words + '.' : '';
          words.hidden = !l;
          inputs.note.textContent = notesFor(row).join(' ');
          prevText.textContent = preview(a, row);
        }
        update();

        if (a.objectives.length > 1) {
          const remove = el('button', 'btn row-remove', 'Remove');
          remove.type = 'button';
          remove.setAttribute('aria-label', 'Remove objective ' + (index + 1));
          remove.addEventListener('click', () => {
            a.objectives.splice(index, 1);
            api.set('objectives', a.objectives);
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
      if (a.objectives.length < MAX) {
        const add = el('button', 'btn row-add', 'Add another objective');
        add.type = 'button';
        add.addEventListener('click', () => {
          const row = blankRow(a.nextRow++);
          a.objectives.push(row);
          api.set('objectives', a.objectives);
          draw(inputId(row.id, 'level') + '-0');
        });
        wrap.append(add);
      } else {
        wrap.append(el('p', 'small row-add', 'Five is the most. Fewer objectives are easier to teach and check.'));
      }
      if (focusId) document.getElementById(focusId)?.focus();
    }
    draw();
  }

  function validateObjectives(a) {
    const errors = [];
    const rows = a.objectives;
    if (!rows.some(rowFilled)) {
      const r = rows[0];
      if (!r.level) errors.push({ errorId: errId(r.id, 'level'), focusId: inputId(r.id, 'level') + '-0', message: 'Pick what they should be able to do with it.' });
      errors.push({ errorId: errId(r.id, 'what'), focusId: inputId(r.id, 'what'), message: 'Write at least one objective. A rough first try is fine.' });
      return errors;
    }
    rows.forEach(r => {
      if (!rowFilled(r)) return;
      if (!r.level) errors.push({ errorId: errId(r.id, 'level'), focusId: inputId(r.id, 'level') + '-0', message: 'Pick what they should be able to do with it.' });
      if (!text(r.what)) errors.push({ errorId: errId(r.id, 'what'), focusId: inputId(r.id, 'what'), message: 'Say what they’ll do, or remove this objective.' });
    });
    return errors;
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
  function list(items, tag) {
    const ul = el(tag || 'ul');
    items.forEach(item => {
      const li = el('li');
      if (typeof item === 'string') li.textContent = item; else li.append(...item);
      ul.append(li);
    });
    return ul;
  }

  const lowLine = 'All of these are about remembering or explaining. If people need to do this at work, try adding one at Use it or higher.';
  const noWellTip = 'Tip: Add how well, so you’ll know when it’s good enough.';
  const beforeYouUse = [
    'Could you watch someone do each one?',
    'Would two people agree on whether it was done?',
    'Does each one lead to what should change at work?',
    'Will people get to practice it during the session?',
    'What will they do differently at work? How will you know?'
  ];
  const resultTitle = a => 'Learning objectives' + (text(a.topic) ? ' for ' + text(a.topic) : '');

  // Plain text for Copy objectives: one objective per line, numbered when there's more than one.
  function plainText(a) {
    const rows = keptRows(a);
    return rows.map((r, i) => {
      const n = rows.length > 1 ? (i + 1) + '. ' : '';
      return n + sentence(a, r) + (a.iCan ? '\n' + (rows.length > 1 ? '   ' : '') + iCan(r) : '');
    }).join('\n');
  }

  function renderResult(container, a, api) {
    const head = el('div', 'result-head no-print');
    head.append(el('p', 'eyebrow', 'Your objectives'), el('h2', null, 'Your learning objectives'),
      el('p', null, 'Here’s each objective as a full sentence, with a way to check it. Use Edit to change anything, then copy them or print them.'));
    container.append(head);

    const actions = el('div', 'result-actions no-print');
    const print = el('button', 'btn primary', 'Print or save as PDF');
    print.type = 'button';
    print.addEventListener('click', () => window.print());
    const copy = el('button', 'btn', 'Copy objectives');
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
    fbText.rows = 6;
    fallback.append(fbLabel, fbText);
    function showFallback() {
      fbText.value = plainText(a);
      fallback.hidden = false;
      fbText.focus();
      fbText.select();
    }
    copy.addEventListener('click', () => {
      if (!navigator.clipboard) return showFallback();
      navigator.clipboard.writeText(plainText(a)).then(() => { api.copied(copy); api.announce('Objectives copied.'); }, showFallback);
    });

    // The "I can" switch. Off by default. When it's on, the learner versions show on screen, in print and in Copy.
    const sw = el('div', 'ican-switch no-print');
    const swLabel = el('label');
    const swInput = el('input');
    swInput.type = 'checkbox';
    swInput.id = 'ican';
    swInput.checked = !!a.iCan;
    swLabel.htmlFor = 'ican';
    swLabel.append(swInput, el('span', null, 'Show “I can” versions'));
    const swHint = el('p', 'small field-hint', 'For a handout, or for people to check themselves.');
    swHint.id = 'ican-hint';
    swInput.setAttribute('aria-describedby', 'ican-hint');
    sw.append(swLabel, swHint);
    swInput.addEventListener('change', () => {
      a.iCan = swInput.checked;
      draw();
      api.announce(a.iCan ? '“I can” versions shown.' : '“I can” versions hidden.');
    });

    container.append(actions,
      el('p', 'small no-print', 'In the print window, choose “Save as PDF” to keep a digital copy, and turn off browser headers and footers for a cleaner page.'),
      fallback, sw);

    const holder = el('div');
    container.append(holder);

    function draw() {
      holder.replaceChildren();
      const today = new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
      const brief = el('article', 'brief');
      brief.setAttribute('aria-label', 'My learning objectives');
      const brand = el('div', 'brief-brand', 'Pivot Labs');
      brand.append(el('span', null, 'Navigating Everyday Leadership'));
      const top = el('div', 'brief-top');
      const titleWrap = el('div');
      titleWrap.append(el('p', 'eyebrow', 'Learning Objective Writer'), el('h3', 'brief-title', resultTitle(a)),
        el('p', 'brief-meta', (text(a.who) ? 'For ' + text(a.who) + '. ' : '') + 'Made ' + today + '.'));
      top.append(titleWrap);
      brief.append(brand, top);

      if (text(a.change) || needLine(a)) {
        const s = section('What this should change', 0, api, 'what this should change at work');
        const dl = el('dl');
        if (text(a.change)) dl.append(el('dt', null, 'At work, afterward'), el('dd', null, text(a.change)));
        if (needLine(a)) dl.append(el('dt', null, 'Keep in mind'), el('dd', null, needLine(a)));
        s.append(dl);
        brief.append(s);
      }

      const rows = keptRows(a);
      const obj = section(rows.length === 1 ? 'Objective' : 'Objectives', 1, api, 'your objectives', 'objectives');
      const ol = el('ol', 'objective-list');
      rows.forEach(r => {
        const li = el('li');
        li.append(el('p', 'objective-sentence', sentence(a, r)));
        if (a.iCan) {
          const p = el('p', 'objective-ican');
          p.append(el('strong', null, 'Learner version: '), document.createTextNode(iCan(r)));
          li.append(p);
        }
        const l = level(r.level);
        const check = el('p', 'objective-check');
        check.append(el('strong', null, 'How you’ll know: '), document.createTextNode(l.check));
        li.append(check);
        if (!text(r.well)) li.append(el('p', 'objective-tip', noWellTip));
        ol.append(li);
      });
      obj.append(ol);
      if (a.iCan) obj.append(el('p', 'objective-tip', 'Read each “I can” line aloud. Change any word that doesn’t fit when someone says it about themselves.'));
      if (allLow(a)) obj.append(el('p', 'objective-nudge', lowLine));
      brief.append(obj);

      const before = section('Before you use them', null, api, '', 'before-use');
      before.append(list(beforeYouUse));
      // Points to the next tool in the "Design learning that works" group. Screen only.
      const next = el('p', 'objective-next no-print');
      const link = el('a', null, 'Training Evaluation Planner');
      link.href = '../training-evaluation-planner/index.html';
      next.append(document.createTextNode('Next, plan how you’ll check them with the '), link, document.createTextNode('.'));
      before.append(next);
      brief.append(before);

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
      foot.append(el('p', null, 'No one way of writing objectives is proven best. Use these as a starting point, and adjust them as you plan.'));
      foot.append(el('p', null, 'Made with the Pivot Labs Learning Objective Writer tool · ' + today));
      end.append(foot);
      brief.append(end);
      holder.append(brief);
    }
    draw();
  }

  const steps = [
    {
      id: 'about',
      title: 'The training',
      heading: 'About the training',
      intro: 'First, a little about what you’re putting together.',
      fields: [
        { id: 'topic', type: 'text', optional: true, maxlength: 60, label: 'What’s it about?',
          hint: 'A few words is plenty, like “giving feedback.” It shows in your heading and printout.' },
        { id: 'who', type: 'text', optional: true, maxlength: 60, label: 'Who’s it for?',
          hint: 'For example, “new team leads” or “the whole team.” If you leave it blank, we’ll use “people.”' },
        { id: 'change', type: 'textarea', optional: true, maxlength: 300, label: 'What should be different at work afterward?',
          hint: 'One or two sentences. Your objectives should lead here.' },
        { id: 'need', type: 'choice', label: 'What’s behind the need for this?',
          hint: 'Whatever you pick, you can keep going.',
          options: needs.map(n => ({ value: n.value, label: n.label })),
          note: a => needLine(a) }
      ]
    },
    {
      id: 'write',
      title: 'Write them',
      heading: 'Write your objectives',
      intro: 'Write one to five. Most short sessions need one to three.',
      nextLabel: 'See my objectives',
      fields: [
        { id: 'objectives', type: 'custom', render: renderObjectives, validate: validateObjectives }
      ]
    }
  ];

  function initialAnswers() {
    return { topic: '', who: '', change: '', need: '', objectives: [blankRow(1)], nextRow: 2, iCan: false };
  }
  function normalized(a) {
    const copy = { ...a, nextRow: 0, iCan: false, objectives: keptRows(a).map(r => ({ ...r, id: 0 })) };
    return JSON.stringify(copy);
  }
  const blank = normalized(initialAnswers());
  const isDirty = a => normalized(a) !== blank;

  return { steps, initialAnswers, isDirty, renderResult, resultTitle: 'Your objectives', finishLabel: 'See my objectives',
    // Exposed for testing.
    levels, needs, needLine, sentence, iCan, preview, fuzzyWord, twoInOne, cleanWhat, allLow, plainText, keptRows };
})();
