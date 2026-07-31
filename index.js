const path = require('path');
const { readJson, formatPct } = require('./src/utils');
const metrics = require('./src/metrics');
const funnel = require('./src/funnel');

const events = readJson(path.join(__dirname, 'sample-data.json'));

const funnelSteps = funnel.buildFunnel(events);
const transitions = funnel.stepTransitions(funnelSteps);
const largest = funnel.largestDropOff(funnelSteps);
const { activated } = metrics.activationRate(events);

const line = (label, value) => console.log(`\n${String(label).padEnd(24)} : ${value}`);
const arrow = '\u2192';

line('Visitors', funnelSteps[0].users);
line('Started Game 1', funnelSteps[1].users);
line('Completed Game 1', funnelSteps[2].users);
line('Signed Up', funnelSteps[3].users);
line('Completed Game 2', funnelSteps[4].users);
line('Activated Users', activated);
line('Activation Rate', formatPct(activated, funnelSteps[0].users));
line('Largest Drop-off', `${largest.from} ${arrow} ${largest.to}`);

console.log('\n\n--- Funnel ---');
for (const s of funnelSteps) {
  console.log(`${String(s.step).padEnd(24)} : ${String(s.users).padStart(5)}`);
}

console.log('\n--- Drop-off by step ---');
for (const t of transitions) {
  console.log(
    `${String(`${t.from} ${arrow} ${t.to}`).padEnd(40)}` +
      `dropped ${String(t.dropped).padStart(3)}` +
      `  converted ${String(t.converted).padStart(3)} (${formatPct(t.converted, t.entered)})`
  );
}
console.log('');
