const { usersWithEvent, distinctUsers } = require('./utils');

function visitors(events) {
  return usersWithEvent(events, 'page_view').length;
}

function startedGame(events, gameNumber) {
  return usersWithEvent(events, 'game_started', { game_number: gameNumber }).length;
}

function completedGame(events, gameNumber) {
  return usersWithEvent(events, 'game_completed', { game_number: gameNumber }).length;
}

function signedUp(events) {
  return usersWithEvent(events, 'signup_completed').length;
}

/**
 * An activated user finished at least two games AND signed up, in either order.
 */
function activatedUsers(events) {
  const finishedTwo = new Set();
  const perUser = new Map();

  for (const e of events) {
    if (e.event === 'game_completed') {
      perUser.set(e.user_id, (perUser.get(e.user_id) || 0) + 1);
    }
  }
  for (const [userId, count] of perUser) {
    if (count >= 2) finishedTwo.add(userId);
  }

  const signedUpUsers = new Set(
    events.filter((e) => e.event === 'signup_completed').map((e) => e.user_id)
  );

  return [...finishedTwo].filter((userId) => signedUpUsers.has(userId));
}

function activationRate(events) {
  const total = visitors(events);
  const activated = activatedUsers(events).length;
  return { activated, rate: total === 0 ? 0 : activated / total };
}

module.exports = { visitors, startedGame, completedGame, signedUp, activatedUsers, activationRate };
