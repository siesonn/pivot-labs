'use strict';

// Suggests a group for one person or group on one piece of work, based on the power and interest grid
// (usually credited to Aubrey L. Mendelow, 1981; developed by Colin Eden and Fran Ackermann, 1998).
// Influence and interest place the card. Where they stand only adds to the next step; it never moves the card.
// The suggestion is a starting point. The leader decides. An unsure answer never places a card.
function recommendPlacement(answers) {
  const {influence, interest, stance} = answers;
  const stanceSteps = {
    onboard: 'They’re on board. Ask if they’ll help bring others along.',
    undecided: 'They’re undecided. Ask what they’d need to see to feel good about it.',
    concerns: 'They have concerns. Ask about them early and listen before you answer. Concerns often point to real risks.',
    unknown: 'Ask where they stand before you assume.'
  };

  if (influence === 'unsure' || interest === 'unsure') {
    const steps = [];
    if (influence === 'unsure') steps.push('Ask someone who knows how decisions get made here who signs off on this kind of work.');
    if (interest === 'unsure') steps.push('Ask them how the work might affect them.');
    return {
      zone: 'inbox',
      title: 'Find out first',
      reason: 'You don’t have enough to go on yet.',
      action: steps.join(' ')
    };
  }

  const stanceStep = stanceSteps[stance] || stanceSteps.unknown;
  if (influence === 'high') {
    if (interest === 'high') {
      return {
        zone: 'closely',
        reason: 'They have real say over this work, and it matters to them.',
        action: 'Meet early, ask what a good result looks like to them, and agree on how often you’ll check in. ' + stanceStep
      };
    }
    return {
      zone: 'satisfied',
      reason: 'They have real say over this work, but it isn’t high on their list right now.',
      action: 'Keep updates short and focused on what they need to decide. Check with them before anything big changes. ' + stanceStep
    };
  }
  if (interest === 'high') {
    return {
      zone: 'informed',
      reason: 'The work matters to them, but the call isn’t theirs.',
      action: 'Share regular updates and give them an easy way to ask questions. People close to the work often spot problems early. ' + stanceStep
    };
  }
  return {
    zone: 'checkin',
    reason: 'They don’t have much say here, and it doesn’t affect them much right now.',
    action: 'Send a short note at key points. Look again if their role or interest changes. ' + stanceStep
  };
}
