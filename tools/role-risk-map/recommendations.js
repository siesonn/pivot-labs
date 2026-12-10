'use strict';

// Suggests a group for one role, based on two common succession planning questions:
// how much an empty seat would hurt, and how hard the work would be to cover (common practice; no single creator).
// It rates the role, never the person in it. "What's already in place" only shapes the next step; it never moves the card.
// The suggestion is a starting point. The leader decides. An unsure answer never places a card.
function recommendPlacement(answers) {
  const {impact, cover, inplace} = answers;
  const inPlaceSteps = {
    stepin: 'Someone could step in now. Give them a chance to practice, for example by covering during a planned vacation.',
    growing: 'Someone is growing into it. Agree on one next step that builds their experience.',
    notes: 'Notes or how-to guides exist. Check they’re current and that someone else could follow them.',
    none: 'Nothing is in place yet, so start small.'
  };

  if (impact === 'unsure' || cover === 'unsure') {
    const steps = [];
    if (impact === 'unsure') steps.push('Ask the people who rely on this role what would stop if it sat empty for a month.');
    if (cover === 'unsure') steps.push('List what this role does that no one else does, and check what’s written down.');
    return {
      zone: 'inbox',
      title: 'Find out first',
      reason: 'You don’t have enough to go on yet.',
      action: steps.join(' ')
    };
  }

  const inPlaceStep = inPlaceSteps[inplace] || inPlaceSteps.none;
  if (impact === 'high') {
    if (cover === 'hard') {
      return {
        zone: 'cover',
        reason: 'The work would suffer if this role sat empty, and it would be hard to cover.',
        action: 'Pick one person to start learning the key steps, and write down what only this role knows. ' + inPlaceStep
      };
    }
    return {
      zone: 'share',
      reason: 'The work would suffer if this role sat empty, but others could cover it with some help.',
      action: 'Make sure what this role knows is written down and shared. Try shadowing or a short handover so someone else has done it once. ' + inPlaceStep
    };
  }
  if (cover === 'hard') {
    return {
      zone: 'plan',
      reason: 'An empty seat wouldn’t hurt much right away, but this role would be hard to cover.',
      action: 'Name the skills it takes, and give someone a chance to start building them over time. ' + inPlaceStep
    };
  }
  return {
    zone: 'current',
    reason: 'An empty seat wouldn’t hurt much, and others could cover it.',
    action: 'Keep notes and training up to date, and look again if the role changes. ' + inPlaceStep
  };
}
