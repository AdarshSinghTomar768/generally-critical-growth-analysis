const SVG_W = 680;
const STEP_H = 34;
const GAP = 30;
const BAR_MAX = 440;

const STEPS = [
  { label: 'Visitors', milestone: 'landed' },
  { label: 'Started Game 1', milestone: 'started_game_1' },
  { label: 'Completed Game 1', milestone: 'completed_game_1' },
  { label: 'Signed Up', milestone: 'signed_up' },
  { label: 'Completed Game 2', milestone: 'completed_game_2' },
];

const STORIES = [
  {
    from: 'Visitors', to: 'Started Game 1',
    why: 'Everyone who landed. 18 of 100 never started the game — either the value prop didn\u2019t land (\u201ca judgment game\u201d is abstract) or they were never a fit and bounced on arrival.',
  },
  {
    from: 'Started Game 1', to: 'Completed Game 1',
    why: '19 starters walked away mid-game. The pitch says five minutes; if the scenario runs longer or the later calls get harder, users stall and abandon rather than fail in public — and there\u2019s no intermediate feedback to pull them through.',
  },
  {
    from: 'Completed Game 1', to: 'Signed Up',
    why: 'The biggest loss: 29 of 63 finishers never sign up. The landing page sells \u201ca rating that follows you\u201d and the score reveal is the moment that pays off — but creating an account is a separate, frictional step after that moment has passed.',
  },
  {
    from: 'Signed Up', to: 'Completed Game 2',
    why: '14 signups never returned for a second game. The daily cadence means a full day of silence before the next chance to engage; without a streak, a rating-at-risk or a notification, the rating exists but nothing pulls them back.',
  },
];

const COHORT_COLORS = {
  'Activated': 'var(--green)',
  'Signed up, never returned': '#fbbf24',
  'Finished game 1, no signup': 'var(--pink)',
  'Started game 1, never finished': '#60a5fa',
  'Landed, never started': '#6b7280',
};

let report = null;
let selected = null;

const tipEl = document.getElementById('tip');

function ease(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function tweenTo(from, to, dur, set) {
  set(to);
  if (from === to) return;
  const t0 = performance.now();
  const frame = (now) => {
    const p = Math.min(1, (now - t0) / dur);
    set(from + (to - from) * ease(p));
    if (p < 1) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

function animateNumber(el, to, dur = 600, suffix = '') {
  const from = parseFloat(el.textContent) || 0;
  const digits = suffix ? 1 : 0;
  tweenTo(from, to, dur, (v) => {
    el.textContent = v.toFixed(digits) + suffix;
  });
}

function animateBarWidth(el, to, dur = 600) {
  tweenTo(0, to, dur, (v) => el.setAttribute('width', v));
}

function animateDivWidth(el, to, dur = 600) {
  tweenTo(0, to, dur, (v) => {
    el.style.width = v + '%';
  });
}

function pct(part, whole) {
  if (whole === 0) return 'n/a';
  return ((part / whole) * 100).toFixed(1) + '%';
}

async function loadJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load ${url}`);
  return res.json();
}

function showTip(html, e) {
  tipEl.innerHTML = html;
  tipEl.classList.remove('hidden');
  const wrap = document.getElementById('funnel-wrap');
  const rect = wrap.getBoundingClientRect();
  let x = e.clientX - rect.left + 14;
  let y = e.clientY - rect.top - 12;
  x = Math.min(x, rect.width - tipEl.offsetWidth - 8);
  y = Math.max(4, y);
  tipEl.style.left = x + 'px';
  tipEl.style.top = y + 'px';
}

function hideTip() {
  tipEl.classList.add('hidden');
}

function ns(name) {
  return document.createElementNS('http://www.w3.org/2000/svg', name);
}

async function initFilters() {
  const { devices, sources } = await loadJson('/api/filters');
  const dev = document.getElementById('device-filter');
  const src = document.getElementById('source-filter');
  for (const d of devices) {
    const opt = document.createElement('option');
    opt.value = d;
    opt.textContent = d;
    dev.appendChild(opt);
  }
  for (const s of sources) {
    const opt = document.createElement('option');
    opt.value = s;
    opt.textContent = s;
    src.appendChild(opt);
  }
  dev.addEventListener('change', refresh);
  src.addEventListener('change', refresh);
}

function renderStats() {
  animateNumber(document.getElementById('stat-visitors'), report.steps[0].users);
  animateNumber(document.getElementById('stat-finished'), report.steps[2].users);
  animateNumber(document.getElementById('stat-activated'), report.activated);
  animateNumber(document.getElementById('stat-rate'), report.activationRate * 100, 700, '%');
}

function renderFunnel() {
  const svg = document.getElementById('funnel');
  const steps = report.steps;
  const max = steps[0].users;
  const worst = report.largestDropOff;
  const height = 10 + steps.length * (STEP_H + GAP) + 10;
  svg.setAttribute('viewBox', `0 0 ${SVG_W} ${height}`);
  svg.replaceChildren();

  const barEls = [];
  const worstFromIndex = steps.findIndex((s) => s.label === worst.from);

  steps.forEach((s, i) => {
    const y = 10 + i * (STEP_H + GAP);
    const w = max === 0 ? 0 : (s.users / max) * BAR_MAX;
    const x = (SVG_W - w) / 2;
    const cy = y + STEP_H / 2;

    const bar = ns('rect');
    bar.setAttribute('class', 'step-bar' + (i === worstFromIndex ? ' worst' : '') + (selected === i ? ' active' : ''));
    bar.setAttribute('x', x);
    bar.setAttribute('y', y);
    bar.setAttribute('width', 0);
    bar.setAttribute('height', STEP_H);
    bar.setAttribute('rx', 7);
    svg.appendChild(bar);
    animateBarWidth(bar, w, 600);

    const label = ns('text');
    label.setAttribute('class', 'step-label');
    label.setAttribute('x', 6);
    label.setAttribute('y', cy + 4);
    label.textContent = s.label;
    svg.appendChild(label);

    const count = ns('text');
    count.setAttribute('class', 'step-count');
    count.setAttribute('x', SVG_W - 6);
    count.setAttribute('y', cy + 4);
    count.setAttribute('text-anchor', 'end');
    count.textContent = s.users;
    svg.appendChild(count);

    bar.addEventListener('mousemove', (e) => {
      showTip(
        `<b>${s.label}</b><br>` +
        `<span class="num">${s.users}</span> users &middot; ${pct(s.users, max)} of visitors` +
        (i > 0 ? `<br>${steps[i - 1].users - s.users} dropped off here (${pct(s.users, steps[i - 1].users)} moved on)` : ''),
        e
      );
    });
    bar.addEventListener('mouseleave', hideTip);
    bar.addEventListener('click', () => selectStep(i));
    barEls.push({ bar, i, x, y, w });

    if (i > 0) {
      const prev = steps[i - 1];
      const prevW = (prev.users / max) * BAR_MAX;
      const prevX = (SVG_W - prevW) / 2;
      const topY = y - GAP;
      const isWorst = prev.label === worst.from && s.label === worst.to;
      const drop = prev.users - s.users;
      const conv = pct(s.users, prev.users);

      const connector = ns('polygon');
      connector.setAttribute('class', 'conn');
      connector.setAttribute('fill', isWorst ? 'rgba(245,75,126,0.12)' : '#232329');
      connector.setAttribute('stroke', isWorst ? 'var(--pink)' : '#33333c');
      connector.setAttribute('stroke-width', isWorst ? 2.5 : 1.5);
      connector.setAttribute('points', `${prevX},${topY + STEP_H} ${x},${y} ${x + w},${y} ${prevX + prevW},${topY + STEP_H}`);
      svg.appendChild(connector);

      const connText = ns('text');
      connText.setAttribute('class', 'conn-text' + (isWorst ? ' loss' : s.users >= prev.users * 0.6 ? ' win' : ''));
      connText.setAttribute('x', SVG_W / 2);
      connText.setAttribute('y', y - GAP / 2 + 4);
      connText.setAttribute('text-anchor', 'middle');
      connText.textContent = `\u2212${drop} \u00b7 ${conv} converted`;
      svg.appendChild(connText);

      connector.addEventListener('mousemove', (e) => {
        showTip(
          `<b>${prev.label} \u2192 ${s.label}</b><br>` +
          `<span class="num">${drop}</span> dropped here &middot; ${conv} converted`,
          e
        );
      });
      connector.addEventListener('mouseleave', hideTip);
      connector.addEventListener('click', () => selectStep(i));
    }
  });

  if (selected != null) {
    const i = Math.min(selected, steps.length - 1);
    barEls[i].bar.setAttribute('class', 'step-bar' + (i === worstFromIndex ? ' worst' : '') + ' active');
  }
}

function selectStep(i) {
  selected = i;
  renderFunnel();
  renderDetail();
}

function renderDetail() {
  const title = document.getElementById('detail-title');
  const why = document.getElementById('detail-why');
  const entered = document.getElementById('detail-entered');
  const dropped = document.getElementById('detail-dropped');
  const conv = document.getElementById('detail-conv');
  const usersEl = document.getElementById('detail-users');

  if (selected == null) {
    title.textContent = 'Click a step to investigate';
    why.textContent = 'The funnel shows the five steps on the way to activation. Click any bar to see what happens at that step, how many users leave there, and why.';
    entered.textContent = '–';
    dropped.textContent = '–';
    conv.textContent = '–';
    usersEl.replaceChildren();
    const li = document.createElement('li');
    li.textContent = 'Click a bar above.';
    li.className = 'empty';
    usersEl.appendChild(li);
    return;
  }

  const s = report.steps[selected];
  const milestone = STEPS[selected].milestone;
  const prev = selected > 0 ? report.steps[selected - 1].users : report.steps[0].users;
  const drop = selected > 0 ? prev - s.users : prev - report.steps[1].users;

  title.textContent = selected === 0 ? `${s.label} — the top of the funnel` : s.label;
  why.textContent =
    selected === 0
      ? 'Every journey starts here. Everyone in the funnel came through this step — it is the denominator every other number is measured against.'
      : STORIES[selected - 1].why;

  animateNumber(entered, s.users, 500);
  animateNumber(dropped, selected === 0 ? report.steps[0].users - report.steps[1].users : drop, 500);
  conv.textContent = selected === 0 ? pct(report.steps[1].users, s.users) : pct(s.users, prev);

  const members = report.profiles.filter((p) => p.milestones.includes(milestone));
  usersEl.replaceChildren();
  for (const p of members.slice(0, 8)) {
    const li = document.createElement('li');
    const uid = document.createElement('span');
    uid.className = 'uid';
    uid.textContent = p.id;
    const meta = document.createElement('span');
    meta.className = 'meta';
    meta.textContent = `${p.device} \u00b7 ${p.source} \u00b7 `;
    const cohort = document.createElement('span');
    cohort.className = 'cohort';
    cohort.textContent = p.cohort;
    meta.appendChild(cohort);
    li.appendChild(uid);
    li.appendChild(meta);
    usersEl.appendChild(li);
  }
  if (members.length > 8) {
    const li = document.createElement('li');
    li.textContent = `\u2026 and ${members.length - 8} more`;
    li.className = 'empty';
    usersEl.appendChild(li);
  }
}

function renderCohorts() {
  const wrap = document.getElementById('cohorts');
  wrap.replaceChildren();
  const total = report.steps[0].users;
  const maxCount = Math.max(...report.cohorts.map((c) => c.count), 1);

  for (const c of report.cohorts) {
    const row = document.createElement('div');
    row.className = 'cohort';

    const label = document.createElement('span');
    label.className = 'cohort-label';
    label.textContent = c.name;

    const bar = document.createElement('div');
    bar.className = 'cohort-bar';
    const fill = document.createElement('div');
    fill.className = 'cohort-fill';
    fill.style.background = COHORT_COLORS[c.name] || 'var(--pink)';
    bar.appendChild(fill);

    const count = document.createElement('span');
    count.className = 'cohort-count';
    count.textContent = '0';

    const pctEl = document.createElement('span');
    pctEl.className = 'cohort-pct';
    pctEl.textContent = pct(c.count, total);

    row.append(label, bar, count, pctEl);
    wrap.appendChild(row);

    animateDivWidth(fill, (c.count / maxCount) * 100, 600);
    animateNumber(count, c.count, 600);
  }
}

function renderSegments() {
  renderSeg('device-segs', report.segments.devices, 'device');
  renderSeg('source-segs', report.segments.sources, 'source');
}

function renderSeg(containerId, segs, filterKey) {
  const wrap = document.getElementById(containerId);
  wrap.replaceChildren();
  const h = document.createElement('h3');
  h.textContent = filterKey === 'device' ? 'Device' : 'Source';
  wrap.appendChild(h);
  const select = document.getElementById(filterKey + '-filter');

  for (const seg of segs) {
    const row = document.createElement('div');
    row.className = 'seg';

    const name = document.createElement('span');
    name.className = 'seg-name';
    name.textContent = seg.value;

    const bar = document.createElement('div');
    bar.className = 'seg-bar';
    const fill = document.createElement('div');
    fill.className = 'seg-fill';
    fill.style.width = '0';
    bar.appendChild(fill);

    const info = document.createElement('span');
    info.className = 'seg-info';
    info.innerHTML = `<b>${seg.users}</b> users \u00b7 ${pct(seg.activated, seg.users)}`;

    row.append(name, bar, info);
    wrap.appendChild(row);

    animateDivWidth(fill, seg.activationRate * 100, 600);

    bar.title = `${seg.value}: ${seg.users} users, ${pct(seg.activated, seg.users)} activated`;
    bar.addEventListener('click', () => {
      select.value = select.value === seg.value ? '' : seg.value;
      refresh();
    });
  }
}

async function refresh() {
  const params = new URLSearchParams();
  const device = document.getElementById('device-filter').value;
  const source = document.getElementById('source-filter').value;
  if (device) params.set('device', device);
  if (source) params.set('source', source);
  report = await loadJson('/api/overview?' + params.toString());
  renderStats();
  renderFunnel();
  renderDetail();
  renderCohorts();
  renderSegments();
}

const queryStep = parseInt(new URLSearchParams(location.search).get('step'), 10);

initFilters()
  .then(refresh)
  .then(() => {
    if (!Number.isNaN(queryStep) && queryStep >= 0 && queryStep < STEPS.length) {
      selectStep(queryStep);
    }
  });
