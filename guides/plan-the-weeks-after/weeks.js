'use strict';
/*
  "Plan the weeks after": pick how long you'll follow through (30, 60 or 90 days) and the timeline and the
  four stops redraw. The days come from the Training Follow-Through Planner's own schedule
  (TrainingFollowThroughPlanner.schedule in tools/training-follow-through-planner/content.js), so the guide
  and the tool always match. Without scripts the page shows the 90-day version written in the HTML.
*/
(() => {
  // A top-level const in content.js, so it isn't on window.
  const planner = typeof TrainingFollowThroughPlanner === 'undefined' ? null : TrainingFollowThroughPlanner;
  const pick = document.querySelector('.length-pick');
  const track = document.getElementById('track');
  const stops = document.getElementById('stops');
  if (!planner || !pick || !track || !stops) return;
  const note = document.getElementById('length-note');
  const status = document.getElementById('length-status');
  const items = [...stops.children];
  const when = days => days.length === 1
    ? (days[0] < 0 ? 'About a week before' : 'Day ' + days[0])
    : 'Day ' + days[0] + ' and day ' + days[1];

  function show(length, speak) {
    const plan = planner.schedule(length);
    const days = plan.flatMap(s => s.days);
    const span = length + 7;
    const at = day => ((day + 7) / span * 100).toFixed(2) + '%';
    const place = (node, day) => { node.style.left = at(day); };
    // Dots: one per day the plan uses. A dot for a day this length drops is hidden.
    track.querySelectorAll('.dot').forEach(dot => {
      const day = Number(dot.dataset.day);
      dot.hidden = !days.includes(day);
      if (dot.hidden) return;
      place(dot, day);
      // Color by the stop the day falls in: day 30 ends a 30-day plan, so it takes the last stop's color.
      const owner = plan.find(s => s.days.includes(day));
      dot.className = 'dot s-' + owner.key;
    });
    track.querySelectorAll('.session, .lab[data-day="0"]').forEach(n => place(n, 0));
    track.querySelectorAll('.lab').forEach(lab => {
      const day = Number(lab.dataset.day);
      if (day === 0) return;
      if (day === 7) { lab.style.left = at(4.5); return; }
      const last = days.at(-1);
      lab.hidden = !days.includes(day);
      lab.classList.toggle('end', day === last);
      if (!lab.hidden) place(lab, day);
    });
    plan.forEach((s, i) => {
      items[i].querySelector('.name').textContent = s.name;
      items[i].querySelector('.when').textContent = when(s.days);
    });
    note.textContent = 'Days for a ' + length + '-day follow-through, counted from the session.';
    if (speak) status.textContent = 'Showing a ' + length + '-day follow-through.';
  }
  pick.hidden = false;
  pick.addEventListener('change', e => { if (e.target.name === 'length') show(Number(e.target.value), true); });
  show(Number(pick.querySelector('input:checked').value), false);
})();
