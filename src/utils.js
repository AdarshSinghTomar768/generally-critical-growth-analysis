function readJson(filePath) {
  return require(filePath);
}

function uniq(values) {
  return [...new Set(values)];
}

function distinctUsers(events, predicate = () => true) {
  return uniq(events.filter(predicate).map((e) => e.user_id));
}

function usersWithEvent(events, eventName, extra = {}) {
  return distinctUsers(events, (e) => {
    if (e.event !== eventName) return false;
    return Object.entries(extra).every(([key, value]) => e[key] === value);
  });
}

function formatPct(part, whole) {
  if (whole === 0) return 'n/a';
  return `${((part / whole) * 100).toFixed(1)}%`;
}

module.exports = { readJson, uniq, distinctUsers, usersWithEvent, formatPct };
