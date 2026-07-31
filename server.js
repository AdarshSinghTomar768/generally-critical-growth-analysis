const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');
const { readJson } = require('./src/utils');
const metrics = require('./src/metrics');
const funnel = require('./src/funnel');

const PUBLIC_DIR = path.join(__dirname, 'public');
const events = readJson(path.join(__dirname, 'sample-data.json'));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

function filterEvents(query) {
  let ev = events;
  const device = query.get('device');
  const source = query.get('source');
  if (device) ev = ev.filter((e) => e.device === device);
  if (source) ev = ev.filter((e) => e.source === source);
  return ev;
}

const COHORT_ORDER = [
  'Activated',
  'Signed up, never returned',
  'Finished game 1, no signup',
  'Started game 1, never finished',
  'Landed, never started',
];

function journeyOf(userEvents) {
  const has = (name, n) => userEvents.some((e) => e.event === name && (n == null || e.game_number === n));
  const milestones = [];
  if (has('page_view')) milestones.push('landed');
  if (has('game_started', 1)) milestones.push('started_game_1');
  if (has('game_completed', 1)) milestones.push('completed_game_1');
  if (has('signup_completed')) milestones.push('signed_up');
  if (has('game_started', 2)) milestones.push('started_game_2');
  if (has('game_completed', 2)) milestones.push('completed_game_2');
  return milestones;
}

function cohortOf(milestones) {
  if (milestones.includes('completed_game_2') && milestones.includes('signed_up')) return 'Activated';
  if (milestones.includes('signed_up')) return 'Signed up, never returned';
  if (milestones.includes('completed_game_1')) return 'Finished game 1, no signup';
  if (milestones.includes('started_game_1')) return 'Started game 1, never finished';
  return 'Landed, never started';
}

function buildProfiles(ev) {
  const byUser = new Map();
  for (const e of ev) {
    if (!byUser.has(e.user_id)) byUser.set(e.user_id, []);
    byUser.get(e.user_id).push(e);
  }
  return [...byUser.values()].map((userEvents) => {
    const first = userEvents.slice().sort((a, b) => a.timestamp.localeCompare(b.timestamp))[0];
    const milestones = journeyOf(userEvents);
    return {
      id: first.user_id,
      device: first.device,
      source: first.source,
      milestones,
      cohort: cohortOf(milestones),
    };
  });
}

function summarize(profiles) {
  const cohorts = new Map();
  for (const p of profiles) {
    if (!cohorts.has(p.cohort)) cohorts.set(p.cohort, { name: p.cohort, count: 0 });
    cohorts.get(p.cohort).count += 1;
  }
  return COHORT_ORDER.filter((c) => cohorts.has(c)).map((c) => cohorts.get(c));
}

function segments(profiles) {
  const by = (key) => {
    const map = new Map();
    for (const p of profiles) {
      if (!map.has(p[key])) map.set(p[key], { value: p[key], users: 0, activated: 0 });
      const s = map.get(p[key]);
      s.users += 1;
      if (p.cohort === 'Activated') s.activated += 1;
    }
    return [...map.values()]
      .map((s) => ({ ...s, activationRate: s.users === 0 ? 0 : s.activated / s.users }))
      .sort((a, b) => b.users - a.users);
  };
  return { devices: by('device'), sources: by('source') };
}

function buildOverview(query) {
  const ev = filterEvents(query);
  const steps = funnel.buildFunnel(ev);
  const transitions = funnel.stepTransitions(steps);
  const largest = funnel.largestDropOff(steps);
  const { activated } = metrics.activationRate(ev);
  const total = steps[0].users;
  const profiles = buildProfiles(ev);
  return {
    steps,
    transitions,
    largestDropOff: { from: largest.from, to: largest.to, dropped: largest.dropped },
    activated,
    activationRate: total === 0 ? 0 : activated / total,
    profiles,
    cohorts: summarize(profiles),
    segments: segments(profiles),
  };
}

function sendJson(res, data) {
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data, null, 2));
}

function sendFile(res, filePath) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const pathname = url.pathname;

  if (pathname === '/api/overview') {
    sendJson(res, buildOverview(url.searchParams));
    return;
  }

  if (pathname === '/api/funnel') {
    const ev = filterEvents(url.searchParams);
    const steps = funnel.buildFunnel(ev);
    const { activated } = metrics.activationRate(ev);
    sendJson(res, {
      steps,
      transitions: funnel.stepTransitions(steps),
      largestDropOff: funnel.largestDropOff(steps),
      activated,
      activationRate: steps[0].users === 0 ? 0 : activated / steps[0].users,
    });
    return;
  }

  if (pathname === '/api/filters') {
    const devices = [...new Set(events.map((e) => e.device))].sort();
    const sources = [...new Set(events.map((e) => e.source))].sort();
    sendJson(res, { devices, sources });
    return;
  }

  const safePath = pathname === '/' ? '/index.html' : pathname;
  sendFile(res, path.join(PUBLIC_DIR, path.normalize(safePath).replace(/^([.]{2}[\\/])+/, '')));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Dashboard running at http://localhost:${PORT}`);
});
