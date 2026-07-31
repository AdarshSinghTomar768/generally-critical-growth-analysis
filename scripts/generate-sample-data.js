/**
 * Generates the fake event dataset in sample-data.json.
 *
 * The data models 100 users grouped into 5 behaviour cohorts so that the
 * funnel reproduces the numbers in the README:
 *
 *   Visitors             : 100
 *   Started Game 1       :  82
 *   Completed Game 1     :  63
 *   Signed Up            :  34
 *   Completed Game 2     :  20
 *   Activation Rate      :  20%
 *   Largest Drop-off     :  Game 1 Completion -> Signup
 *
 * Activation requires TWO games AND a signup in EITHER order, so the cohort
 * named "activated (signup after game 2)" signs up only after finishing game 2.
 *
 * Run with: node scripts/generate-sample-data.js
 */

const fs = require('fs');
const path = require('path');

const OUTPUT = path.join(__dirname, '..', 'sample-data.json');

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20260731);

function pick(list) {
  return list[Math.floor(rand() * list.length)];
}

function makeTime(base, dayOffset, minutes) {
  const d = new Date(base);
  d.setUTCDate(d.getUTCDate() + dayOffset);
  d.setUTCMinutes(minutes);
  return d.toISOString();
}

/**
 * Behaviour cohorts. `steps` is the ordered list of journey steps a user
 * completes (in the real product order), where a step maps to the events
 * that fire for it.
 *
 *   step            events fired
 *   ----            ------------
 *   'land'          page_view
 *   'game1_start'   game_started (game_number = 1)
 *   'game1_done'    game_completed (game_number = 1)
 *   'signup'        signup_completed
 *   'game2_start'   game_started (game_number = 2)
 *   'game2_done'    game_completed (game_number = 2)
 */
const cohorts = [
  { name: 'landed, never started',            count: 18, steps: ['land'] },
  { name: 'started game 1, never finished',   count: 19, steps: ['land', 'game1_start'] },
  { name: 'finished game 1, never signed up', count: 29, steps: ['land', 'game1_start', 'game1_done'] },
  { name: 'signed up, never returned',        count: 14, steps: ['land', 'game1_start', 'game1_done', 'signup'] },
  { name: 'activated (signup after game 1)',  count: 12, steps: ['land', 'game1_start', 'game1_done', 'signup', 'game2_start', 'game2_done'] },
  { name: 'activated (signup after game 2)',  count: 8,  steps: ['land', 'game1_start', 'game1_done', 'game2_start', 'game2_done', 'signup'] },
];

const DEVICES = ['mobile', 'mobile', 'mobile', 'desktop', 'desktop'];
const SOURCES = ['organic', 'organic', 'direct', 'social', 'paid', 'referral'];
const METHODS = ['email', 'google', 'apple'];

const BASE = Date.UTC(2026, 6, 15, 17, 0, 0); // 2026-07-15, games run 17:00–22:00 UTC
const MINUTES = [17 * 60, 18 * 60, 19 * 60, 20 * 60, 21 * 60, 22 * 60];

function eventsForStep(step, user, day, minutes, sessionId) {
  switch (step) {
    case 'land':
      return [{
        event: 'page_view',
        user_id: user.id,
        session_id: sessionId,
        timestamp: makeTime(BASE, day, minutes),
        page: 'landing',
        source: user.source,
        device: user.device,
      }];
    case 'game1_start':
    case 'game2_start': {
      const gameNumber = step === 'game2_start' ? 2 : 1;
      return [{
        event: 'game_started',
        user_id: user.id,
        session_id: sessionId,
        timestamp: makeTime(BASE, day, minutes + 1),
        game_number: gameNumber,
        source: user.source,
        device: user.device,
      }];
    }
    case 'game1_done':
    case 'game2_done': {
      const gameNumber = step === 'game2_done' ? 2 : 1;
      return [{
        event: 'game_completed',
        user_id: user.id,
        session_id: sessionId,
        timestamp: makeTime(BASE, day, minutes + 6),
        game_number: gameNumber,
        score: Math.round(850 + rand() * 400),
        source: user.source,
        device: user.device,
      }];
    }
    case 'signup':
      return [{
        event: 'signup_completed',
        user_id: user.id,
        session_id: sessionId,
        timestamp: makeTime(BASE, day, minutes + 8),
        method: pick(METHODS),
        source: user.source,
        device: user.device,
      }];
    default:
      return [];
  }
}

function generate() {
  const events = [];
  let id = 1;

  for (const cohort of cohorts) {
    for (let i = 0; i < cohort.count; i += 1) {
      const user = {
        id: `u${String(id++).padStart(3, '0')}`,
        device: pick(DEVICES),
        source: pick(SOURCES),
      };

      let day = Math.floor(rand() * 11); // first visit somewhere in the window
      let sessionNum = 1;

      for (const step of cohort.steps) {
        const minutes = pick(MINUTES);
        const sessionId = `${user.id}_s${sessionNum}`;
        events.push(...eventsForStep(step, user, day, minutes, sessionId));

        // A second game is a different scenario, so it happens on a later
        // day and a new session — i.e. the user came back.
        if (step === 'game1_done') {
          day += 1 + Math.floor(rand() * 5);
          sessionNum += 1;
        }
      }
    }
  }

  events.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  return events;
}

const data = generate();
fs.writeFileSync(OUTPUT, `${JSON.stringify(data, null, 2)}\n`);
console.log(`Wrote ${data.length} events to ${OUTPUT}`);
