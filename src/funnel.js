const metrics = require('./metrics');

/**
 * The funnel is the ordered set of steps we care about, expressed as
 * (label, count) pairs.
 */
function buildFunnel(events) {
  return [
    { step: 'Visitors', users: metrics.visitors(events) },
    { step: 'Started Game 1', users: metrics.startedGame(events, 1) },
    { step: 'Completed Game 1', users: metrics.completedGame(events, 1) },
    { step: 'Signed Up', users: metrics.signedUp(events) },
    { step: 'Completed Game 2', users: metrics.completedGame(events, 2) },
  ];
}

/**
 * For each pair of consecutive steps, compute how many users fell out and the
 * conversion from the earlier step to the later one.
 */
function stepTransitions(funnel) {
  return funnel.slice(0, -1).map((from, i) => {
    const to = funnel[i + 1];
    return {
      from: from.step,
      to: to.step,
      entered: from.users,
      dropped: from.users - to.users,
      converted: to.users,
      conversion: from.users === 0 ? 0 : to.users / from.users,
    };
  });
}

/**
 * The single step that costs the most users in absolute terms.
 */
function largestDropOff(funnel) {
  const transitions = stepTransitions(funnel);
  return transitions.reduce((worst, t) => (t.dropped > worst.dropped ? t : worst), transitions[0]);
}

module.exports = { buildFunnel, stepTransitions, largestDropOff };
