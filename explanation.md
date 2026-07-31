# Generally Critical — Growth & Activation: Explanation Document

**Question:** Why do only 20% of the people who land on the game become activated?
This document answers the five questions from the brief. The working code and
dataset are in the repo: `https://github.com/AdarshSinghTomar768/generally-critical-growth-analysis`

## What I did first

I played the product. The key observations that shaped everything after:

- It is a **daily** game — one scenario, three calls, ~10 minutes. "Two games"
  therefore means two days, so activation is really a proxy for *came back*.
- The **score is the product**. A rating that follows you day to day, with a
  public ladder ("The best is at 3,662", "942 operators on the ladder").
- The landing page sells the identity ("a rating that follows you"), not the
  scenario. Signup is never asked for up front.

These become hypotheses that the data is designed to test.

## 1. Question the definition

Current: **finished two games AND signed up, in either order.**

I agree with the instinct — "one game = curious, two = came back" is the right
bar for a daily habit product. But I would push on two points:

1. **It is a count, not a diagnosis.** It can't tell you whether the two games
   happened on consecutive days or three weeks apart, and those are different
   products. The real signal — "came back" — is best measured as **completed
   games on two distinct days**.
2. **Signup is the wrong gate.** A user who returns for five games but never
   signs up is invisible; a user who signs up and never returns is a candidate.
   Signup matters because it enables the rating identity that drives retention,
   but it should be a secondary goal, not a co-condition.

**What I would measure instead:** a primary "returned user" metric (≥2 distinct
days played) and a secondary "activated user" metric (returned **and** signed
up). This keeps signup valuable while letting you diagnose the funnel above the
signup line — the exact thing the current boolean hides.

## 2. Where people are dropping off

I broke the journey into five measurable steps and built the funnel:

| Step | Users | Drop from previous |
| ---- | ----: | -----------------: |
| Visitors | 100 | — |
| Started Game 1 | 82 | 18 |
| Completed Game 1 | 63 | 19 |
| Signed Up | 34 | **29** |
| Completed Game 2 | 20 | 14 |

**Activation rate: 20%.**

What I believe is happening at each step:

- **Visitor → Started:** value prop doesn't land ("a judgment game" is abstract),
  or the visitor was never a fit (paid/social clicks that bounce).
- **Started → Completed:** longer than promised; the 2nd/3rd call is harder and
  users bail rather than fail publicly; no intermediate feedback exists.
- **Completed → Signed Up:** the score reveal is where the "rating that follows
  you" promise pays off, but account creation is a separate, frictional step
  after that moment. **This is the biggest loss.**
- **Signed Up → Game 2:** a full day of silence before the next chance to
  engage; nothing (streak, rating-at-risk, notification) pulls them back.

**The single step costing the most is Completed Game 1 → Signed Up** — 29 of 63
finishers. These numbers are assumptions (the brief deliberately gave us none);
the design makes them provable with real data by dropping it into the same
pipeline.

## 3. Design the data

Four events, each mapping to a step where a user stays or leaves:

| Event | Fires when | Key fields |
| ---- | ---------- | ---------- |
| `page_view` | Visitor lands | `page`, plus common fields |
| `game_started` | Opens a scenario | `game_number` (Nth game) |
| `game_completed` | Submits final call, sees score | `game_number`, `score` |
| `signup_completed` | Creates an account | `method` |

Common to all: `user_id`, `session_id`, `timestamp`, `source`, `device`.

**The one non-obvious design decision:** `user_id` is a *persistent anonymous id*
(cookie/device), not an account id. If tracking started at signup, the 80% who
never sign up would be invisible — precisely the people this question is about.
On signup the anonymous id is merged with the account id.

## 4. Build it

Repo layout:

```
index.js          CLI report: node index.js
server.js         Dashboard:  node server.js  → http://localhost:3000
src/              analytics pipeline (funnel, metrics, utils)
scripts/          generates the fake dataset
sample-data.json  319 fake events, 100 users, 5 behaviour cohorts
analysis.md       full thinking; events.md  event schema
screenshots/      dashboard captures
```

The pipeline turns events into the funnel, the activation rate, and the largest
drop-off. The dashboard is interactive (drill into a step, filter by device/
source) but the numbers always come from the same `src/` code as the CLI.

**What I changed while building (and why):** my first draft fired `game_started`
every time a scenario opened, including reopening the same day's. Writing the
code against it revealed this would overcount starts. I added `game_number` as
an explicit field and deduplicate on it — the exact "events sound useful until
you build against them" failure the brief warned about.

Output (matches the repo):

```
Visitors : 100 · Started Game 1 : 82 · Completed Game 1 : 63
Signed Up : 34 · Completed Game 2 : 20
Activation Rate : 20%   Largest Drop-off : Completed Game 1 → Signed Up
```

## 5. Make one call

**Show the rating delta immediately after the first game and make signup a
single tap in the score-reveal screen.**

- **Why:** it attacks the largest loss (29/63) at the exact moment the product's
  own promise ("a rating that follows you") pays off.
- **Expected impact:** signup per game-1 finisher is 54%. If frictionless signup
  lifts it to ~70% and return rates hold, activation rises from 20% toward ~28%.
- **Success metric:** `signup_completed` per game-1 completer, and Completed
  Game 2 seven days after launch, split by cohort.
- **How I'd know I'm wrong:** if signups go up but Completed Game 2 does not,
  signup was never the binding constraint — the real problem is day-2 pull, and
  the experiment tells us that for free.

---

## AI usage

I used an AI coding assistant to scaffold the project, generate the sample data,
and draft this analysis. After the draft I changed it myself: added `game_number`
to the schema after the build exposed the reopen bug; scoped the recommendation
to a single falsifiable experiment; and reframed activation to keep "return" as
the primary signal. Everything here I can defend on a call.
