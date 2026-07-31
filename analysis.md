# Analysis — Why do only 20% of users activate?

This document walks through the thinking behind the code. It follows the same
order a growth analyst would work in: play the product, question the metric,
map the journey, design the data, build it, then make one call.

---

## 1. Understanding the product

I played the game before writing anything. What the product is:

- A **daily** scenario. Every day there is one startup situation, you read it,
  make three calls, and get a score. One scenario per day, so "two games" means
  two days.
- The **score is the product**. Your rating carries over day to day and there is
  a public ladder ("The best is at 3,662", "942 operators on the ladder").
  This is competitive + identity-driven retention, closer to chess or Wordle
  than to a one-session utility.
- The landing page sells the score, not the scenario: *"Every startup has a
  problem. Today, it's yours."* / *"Five minutes. One decision. Then a rating
  that follows you."* The hook is that a rating now exists and will be
  different tomorrow.

Observations that become hypotheses:

- The game is **anonymous until you decide to care**. Nothing on the landing
  page asks for an account; the rating that follows you is dangling a promise
  of a persistent identity. Good, but it means signup is a *second* ask after
  "play this game".
- The loop is slow: **five minutes, once a day**. There is no in-session reason
  to play twice in a row (there is only one scenario per day). So "return"
  requires the game to be memorable enough to pull someone back 24 hours later.
  That is a very high bar.
- "Three calls" is the whole game. There is room to fail *inside* the game —
  start, stall on call two, leave — which is a drop-off that no daily-count
  metric will ever surface.

## 2. Questioning the activation definition

Current definition: **finished two games AND signed up, in either order.**

What the definition gets right: "one game = curious, two = came back" is the
right instinct. For a daily product the thing you actually care about is the
habit, and two games across two days is the cheapest honest proxy for it.

Where I would push back:

1. **It measures behaviour, not a moment.** "Two games + signup" is a raw
   count, which is fine for a north-star number but useless for diagnosis. The
   real question is *when* each of those two games happened. A user who plays
   on day 1 and day 2 and signs up on day 2 is a different user from one who
   plays on day 1, returns on day 8 after three push notifications, and signs
   up on day 9. Both are "activated". The second one is the outcome of a
   completely different funnel.
2. **"Signed up" is a proxy, and the proxy can lie.** A user who signs up but
   never returns is counted as a candidate; a user who plays five times and
   never signs up is invisible. I would rather know the **number of distinct
   days played** and whether the user has an **active identity** — but I would
   not build on that until I had seen the signup↔return correlation.
3. **The strongest signal is not in the definition.** "Came back" is the thing
   they care about, and the cleanest measure of that is: *returned to a second
   day.* Signup is only valuable because (a) it is a hard commitment signal and
   (b) it enables the rating identity that presumably drives retention. If I
   had to pick one number to optimise, it would be **two distinct days played**
   — with signup as a secondary, correlated goal, not a co-condition.

**What I would actually measure instead:** a two-tier system.

- **Primary: returned user** — completed games on ≥ 2 distinct days.
- **Secondary: activated user** — returned user who also signs up.

This keeps "came back" as the core, downgrades signup from a gate to a bonus,
and — critically — lets you diagnose the funnel *above* the signup line without
silently losing everyone who returns without signing up.

I am not saying the current definition is wrong. I am saying it conflates two
behaviours (returning, and committing) into one boolean, which hides the very
question this assignment is asking: *which step loses the 80%?*

## 3. Mapping the journey

The product funnel, step by step:

```
Visitor
  │
  ▼
Landed on page (page_view)
  │
  ▼
Started game (game_started)
  │
  ▼
Completed game (game_completed)
  │
  ▼
Signed up (signup_completed)
  │
  ▼
Came back on another day
  │
  ▼
Completed second game (game_completed, game_number = 2)
  │
  ▼
ACTIVATED
```

### Per-step hypotheses about why people leave

**Landed → Started game**
- The value prop didn't land ("a judgment game" is abstract — what does winning
  even feel like?).
- Friction: sign-in / onboarding prompt before they've seen the fun.
- They were never a fit — hit the page from paid/social, clicked, bounced.

**Started → Completed game**
- The scenario is longer than promised (the pitch says five minutes).
- The second or third call is much harder than the first; users start, stall,
  and abandon rather than fail publicly.
- No intermediate feedback: nothing says "you're doing fine" until the end, so
  there is no reason to push through.

**Completed game → Signed up**
- The score is shown, and the *identity promise* ("a rating that follows you")
  is what the landing page sold. If the score reveal lands, signup should be a
  no-brainer. If signup is still the biggest drop, either the score reveal is
  not rewarding enough, or signup asks too much (account friction).
- This is the step my sample data says costs the most — see below.

**Signed up → Returned for game 2**
- The rating exists but there is no pull to come back: no "your rating is at
  risk" moment, no streak, no competitive frame yet. The daily cadence means a
  full day of silence before the next chance to engage.
- No notification/email hookup, or the user didn't give permission.

### Where the biggest loss is

From the sample data (and matching the company's own framing of "the other 80%"):

```
Visitors             : 100
Started Game 1       :  82   (82%)
Completed Game 1     :  63   (76.8% of starters)
Signed Up            :  34   (54.0% of finishers)
Completed Game 2     :  20   (58.8% of signups)
Activation Rate      :  20%
```

Step-by-step absolute drop-offs:

| Transition                          | Dropped |
| ----------------------------------- | ------- |
| Visitors → Started Game 1           | 18      |
| Started Game 1 → Completed Game 1   | 19      |
| **Completed Game 1 → Signed Up**    | **29**  |
| Signed Up → Completed Game 2        | 14      |

**The single step costing the most is Completed Game 1 → Signed Up.** 29 of 63
people who finish a game never sign up. That is the step to attack first, and
the step where the "rating" promise is most testable.

Two important caveats on assumption-making:

1. These are *my* assumed numbers (the brief says you don't have theirs and that
   is deliberate). The event design in `events.md` and the code in `src/` are
   built so that the company's real data can be dropped in and these same
   numbers computed. Proving me right or wrong is a data change, not a code
   change.
2. The funnel hides cohort effects. "20 activated" could be 20 who played
   day-1-and-day-2, or 20 who drifted back over three weeks. A real answer
   would cohort by first-activity date and by days-between-games.

## 4. Designing the data

Full schema in [`events.md`](./events.md). The short version — four events:

- `page_view` — visitor lands
- `game_started` — opens a scenario (`game_number`)
- `game_completed` — submits final call (`game_number`, `score`)
- `signup_completed` — creates an account (`method`)

All carry `user_id` (a **persistent anonymous id**, see events.md for why),
`session_id`, `timestamp`, `source`, `device`.

**What I changed while building, and why:** my first draft had `game_started`
firing *every* time a user opened a scenario, including reopening the same
day's scenario. Writing the code against that revealed a bug: someone who
starts day-2's scenario twice would count two "games started" but only one game
completed — silently inflating the start count. So `game_number` became an
explicit field on game events (the user's Nth distinct game), and reopening is
deduplicated by it. That is the "events sound useful until you build against
them" failure mode the brief warned about.

## 5. Building it

- `scripts/generate-sample-data.js` — generates 100 users across five behaviour
  cohorts and writes `sample-data.json`.
- `sample-data.json` — 319 fake events.
- `src/utils.js` — shared helpers (distinct user counts, formatting).
- `src/metrics.js` — visitors, games started/completed, signups, activated.
- `src/funnel.js` — funnel steps, per-step transitions, largest drop-off.
- `index.js` — the entry point that turns events into the report.

Run it:

```bash
npm install   # nothing is required; there are no dependencies
node index.js
```

Everything is plain Node (v22) with zero dependencies — no analytics platform,
no SDK, because the point is that the events themselves carry the answer.

## 6. Making one call

**The one change: show the rating delta immediately after the first game, and
make signup a single tap in the score-reveal screen.**

Rationale: signup is the biggest loss (29/63 finishers). The landing page
already sells the identity promise — "a rating that follows you" — and the score
reveal is the one moment the user has just earned that identity. Right now that
moment exists and the friction sits between it and the account.

- **Hypothesis:** most of the 29 lost finishers feel the score is worth keeping
  but won't go through a separate sign-in flow. Removing the step converts a
  meaningful share of them.
- **Expected impact on the 20%:** signup conversion among game-1 finishers is
  54%. If a friction-free signup lifts that to ~70%, and the return rate stays
  the same, activated users rise from 20 to ~28 (roughly 28% activation).
- **Success metric:** signup_completed per game-1 completer, and `Completed
  Game 2` 7 days after the change, by cohort.
- **How I would know I'm wrong:** if signup per completer goes up but Completed
  Game 2 does not — i.e. the new signups never return — then signup was never
  the binding constraint and the real problem is day-2 pull. The measurement is
  the same funnel above, split by before/after and by device.

**Why only this one:** it targets the largest absolute drop-off, it is the
cheapest thing to ship (a UI change on an existing screen), and it is directly
falsifiable with the events we already designed. It also has a clean failure
signal, which most "growth ideas" do not.

---

## AI usage

I used an AI coding assistant to scaffold the project structure, generate the
sample-data script, and write the first drafts of the analysis docs. After the
draft, I re-read the problem statement and made the following changes myself:

- Refined the event schema — explicitly added `game_number` to both game events
  and made the "reopen ≠ new game" rule a first-class part of the schema.
- Changed the funnel so `page_view` counts only the landing page, otherwise
  "Visitors" and "Started Game 1" drift apart incorrectly.
- Rewrote the recommendation to be a single, falsifiable experiment rather than
  the grab-bag of ideas the first draft had.
