'use strict';

// The guide recommends a next action. Placement never assigns or removes work.
function recommendTask(answers) {
  const {purpose, timing, owner} = answers;
  const clarifyTiming = 'Ask whoever requested it how late you can start, leaving time to get ready and for anything it depends on.';
  const discuss = (reason, action) => ({
    zone: 'delegate',
    title: 'Discuss before deciding',
    reason,
    action
  });
  const ownWork = reason => ({
    zone: timing === 'later' ? 'schedule' : 'do',
    reason,
    action: timing === 'later'
      ? 'Block time to start before the deadline, with room to get ready and to review.'
      : 'Choose your next action and protect time for it now.'
  });

  if (purpose === 'low') {
    return {
      zone: 'reconsider',
      reason: 'This doesn’t add much, and as far as you know it isn’t required. It may be worth cutting back, combining with something else, putting off, or stopping.',
      action: (timing === 'now' ? 'Check with whoever asked for it today. ' :
        timing === 'unsure' ? clarifyTiming + ' ' : '') +
        'Check what would happen if you changed the work. Agree on the change with anyone relying on it.'
    };
  }
  if (purpose === 'unsure') {
    return discuss('It isn’t clear why this is needed.',
      (timing === 'now' ? 'Ask today' : 'Ask') +
      ' what result is needed and what happens if it waits. Keep any promises already made while you find out.' +
      (timing === 'unsure' ? ' ' + clarifyTiming : ''));
  }
  if (owner === 'unsure') {
    return discuss('It isn’t clear who should own this. Even important or required work can be shared.',
      (timing === 'now' ? 'Settle who owns it today. ' : 'Settle who owns it. ') +
      'Agree on who will do the work and who will review it. Whoever has it now keeps it until you agree on a handoff.' +
      (timing === 'unsure' ? ' ' + clarifyTiming : ''));
  }
  if (owner === 'me') {
    if (timing === 'unsure') {
      return discuss('This needs you, but it isn’t clear how late you can start.',
        clarifyTiming + ' Keep it with you for now.');
    }
    const value = purpose === 'required' ? 'required or already promised' : 'tied to something that matters';
    return ownWork('This work is ' + value + ', and it needs your say, your know-how, or your judgment.');
  }

  const checks = {
    skills: 'the skills needed',
    capacity: 'their workload',
    handoff: 'time for the handoff',
    review: 'time for review',
    authority: 'whether you can hand it off'
  };
  const blocked = Object.keys(checks).filter(key => key !== 'authority' && answers[key] === 'no');
  const unconfirmed = Object.keys(checks).filter(key => answers[key] !== 'yes');
  const list = keys => new Intl.ListFormat('en', {type: 'conjunction'}).format(keys.map(key => checks[key]));
  if (blocked.length && timing !== 'unsure') {
    const result = ownWork('A handoff won’t work yet because of ' + list(blocked) + '. Keep it with you for now.');
    result.action += ' If you can’t finish it, agree on help, scope, or timing with whoever asked for it.';
    return result;
  }
  if (unconfirmed.length || timing === 'unsure') {
    const checkAction = unconfirmed.length ? 'First, check ' + list(unconfirmed) + '. ' : '';
    return discuss('This handoff could work. Check it with them first.',
      (timing === 'unsure' ? clarifyTiming + ' ' : timing === 'now' ? 'Have the conversation today. ' : '') +
      checkAction + 'Whoever has it now keeps it until you agree on a handoff.');
  }
  return {
    zone: 'delegate',
    title: 'Delegate all or part',
    reason: 'Someone has the skills and the room to take it on. There’s time to brief them, for them to finish, and for you to review it. You have the OK to hand it off.',
    action: (timing === 'now' ? 'Start the handoff today. ' : '') +
      'Agree on who owns it, what’s included, the due date, and when you’ll check in. Keep any decisions or reviews that need you.'
  };
}
