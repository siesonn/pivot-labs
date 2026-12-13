'use strict';
/*
  "Let them try it": pick a session length and the five parts show their starting minutes.
  The minutes come from the Training Session Planner's own starting split (TrainingSessionPlanner.startingSplit
  in tools/training-session-planner/content.js), so the guide and the tool always match. Owner's call,
  December 13, 2026. Without scripts the page shows the one-hour times written in the HTML.
*/
(() => {
  // A top-level const in content.js, so it isn't on window.
  const planner = typeof TrainingSessionPlanner === 'undefined' ? null : TrainingSessionPlanner;
  const pick = document.querySelector('.length-pick');
  const list = document.getElementById('parts');
  if (!planner || !pick || !list) return;
  const names = { 30: '30-minute', 45: '45-minute', 60: 'one-hour', 90: '90-minute', 120: 'two-hour', 180: 'half-day', 360: 'full-day' };
  const keys = ['open', 'connect', 'show1', 'try1', 'use'];
  const bars = [...list.querySelectorAll('.bar')];
  const tags = [...list.querySelectorAll('.time')];
  const note = document.getElementById('length-note');
  const status = document.getElementById('length-status');
  const words = m => {
    if (m < 60) return 'About ' + m + ' minutes';
    const h = Math.floor(m / 60), rest = m % 60;
    return 'About ' + h + (h === 1 ? ' hour' : ' hours') + (rest ? ' ' + rest + ' minutes' : '');
  };
  function show(length, speak) {
    const a = { length: String(length), otherMinutes: '', objectives: [] };
    const times = planner.startingSplit(a);
    const most = Math.max(...keys.map(k => times[k]));
    keys.forEach((k, i) => {
      bars[i].style.width = Math.max(8, Math.round(times[k] / most * 100)) + '%';
      tags[i].textContent = words(times[k]);
    });
    const breaks = planner.breakCount(length);
    note.textContent = 'Times for a ' + names[length] + ' session.' +
      (breaks === 1 ? ' Plus a 10-minute break partway through.' : breaks ? ' Plus ' + breaks + ' breaks of 10 minutes, spread through the day.' : '');
    if (speak) status.textContent = 'Showing times for a ' + names[length] + ' session.';
  }
  pick.hidden = false;
  pick.addEventListener('change', e => { if (e.target.name === 'length') show(Number(e.target.value), true); });
  show(Number(pick.querySelector('input:checked').value), false);
})();
