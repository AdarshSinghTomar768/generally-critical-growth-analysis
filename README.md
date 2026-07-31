# Generally Critical – Growth & Activation Analysis

> A product analytics assignment focused on understanding user activation, identifying funnel drop-offs, designing an event tracking system, and implementing a simple analytics pipeline.

---

# Project Goal

The objective of this project is **not** to build the product.

The objective is to answer one business question:

> **Why do only 20% of users become activated?**

The company defines an **activated user** as someone who:

* Completes **two games**
* Signs up
* (The order does not matter.)

The challenge is to understand why the remaining 80% do not activate.

---

# My Approach

Instead of immediately writing code, I followed the same process that a Product Analyst or Growth Engineer would use in a real startup.

The project is divided into five stages.

```
Understand Product
        │
        ▼
Question the Metric
        │
        ▼
Understand User Journey
        │
        ▼
Design Event Tracking
        │
        ▼
Build Analytics
        │
        ▼
Recommend Improvement
```

Each stage builds on the previous one.

---

# Stage 1 — Understand the Product

Before making assumptions, I first played the product myself.

The goal was to experience it from the user's perspective and note:

* Was the landing page understandable?
* Was the game engaging?
* Was anything confusing?
* When was signup requested?
* Would I naturally return tomorrow?

These observations become hypotheses that can later be verified using data.

---

# Stage 2 — Question the Activation Metric

Current Definition

```
Activated User

=
Finished 2 Games

AND

Signed Up
```

Questions I want to investigate:

* Is playing two games enough to call someone activated?
* Should returning on a different day matter?
* Is signup the right success metric?
* Does this definition represent long-term engagement?

The purpose of this stage is not to disagree with the company, but to evaluate whether the chosen metric truly reflects user value.

---

# Stage 3 — Map the User Journey

Instead of looking only at the final activation number, I break the entire experience into smaller steps.

```
Visitor
   │
   ▼
Landing Page
   │
   ▼
Starts First Game
   │
   ▼
Completes First Game
   │
   ▼
Views Score
   │
   ▼
Signs Up
   │
   ▼
Returns
   │
   ▼
Completes Second Game
   │
   ▼
Activated
```

The objective is to identify where users abandon the product.

Example:

```
100 Visitors

↓

85 Start Game

↓

60 Finish Game

↓

35 Sign Up

↓

20 Return

↓

20 Activated
```

This immediately tells us which step deserves further investigation.

---

# Stage 4 — Form Hypotheses

Without access to production data, I make explicit hypotheses.

Example:

Hypothesis 1

> Users leave because they do not immediately understand the product.

Hypothesis 2

> Users complete one game but do not see enough value to create an account.

Hypothesis 3

> The requirement to return for another game creates the biggest drop-off.

Each hypothesis will later be tested using event data.

---

# Stage 5 — Design Events

To answer the previous questions, I need analytics events.

Rather than recording everything, I focus only on events that help answer the business question.

Example events:

* page_view
* game_started
* game_completed
* signup_completed

Each event contains useful metadata such as:

* user_id
* timestamp
* session_id
* game_number
* source
* device

These events should be sufficient to reconstruct the complete user journey.

---

# Stage 6 — Build Analytics

After designing the events, I generate a small sample dataset.

The analytics code computes:

* Total visitors
* Users starting Game 1
* Users completing Game 1
* Users signing up
* Users completing Game 2
* Activation rate
* Funnel conversion

The goal is to verify that the event design actually answers the business question.

---

# Stage 7 — Recommend One Change

Finally, I recommend a single product improvement.

Rather than proposing many ideas, I focus on one measurable experiment.

For each recommendation I define:

* The hypothesis
* Expected impact
* Success metric
* Failure condition

This mirrors how product teams run A/B tests in practice.

---

# Folder Structure

```
generally-critical-growth-analysis/

│
├── README.md
├── analysis.md
├── events.md
├── explanation.md
├── sample-data.json
├── index.js
├── server.js
│
├── src/
│   ├── funnel.js
│   ├── metrics.js
│   └── utils.js
│
├── public/
│   ├── index.html
│   ├── app.js
│   └── styles.css
│
├── scripts/
│   └── generate-sample-data.js
│
└── screenshots/
```

---

# Project Roadmap

```
Play Product
      │
      ▼
Observe Experience
      │
      ▼
Question Activation
      │
      ▼
Map User Journey
      │
      ▼
Identify Drop-offs
      │
      ▼
Design Events
      │
      ▼
Create Sample Data
      │
      ▼
Write Analytics Code
      │
      ▼
Calculate Funnel
      │
      ▼
Recommend Product Change
```

---

# Repository Progress Checklist

* [x] Play the product
* [x] Record observations
* [x] Evaluate activation definition
* [x] Map user journey
* [x] Identify likely drop-offs
* [x] Design event schema
* [x] Create fake event data
* [x] Implement analytics
* [x] Compute activation rate
* [x] Recommend one improvement

---

# Technologies

* JavaScript (Node.js)
* JSON
* Git & GitHub

No external analytics platform is required since all computations are performed on sample event data.

---

# How to Run

CLI report (no dependencies, no build step):

```
node index.js
```

Interactive dashboard (also zero dependencies — plain Node http server):

```
node server.js
# then open http://localhost:3000
```

The dashboard is an interactive single-page app: animated funnel chart with
hover tooltips, click a step to drill into who's in it and why users leave
there, a cohort breakdown of what each person did, and device/source filters
(click any segment to filter the whole dashboard).

The fake event data lives in `sample-data.json` and is generated by
`scripts/generate-sample-data.js` (re-run it with `node scripts/generate-sample-data.js`).
The analytics pipeline lives in `src/`, the CLI entry point is `index.js`, and
the dashboard lives in `public/` served by `server.js`.

The thinking behind the project is in `analysis.md`, and the event schema design is in `events.md`.

---

# Screenshots

The dashboard (top):

![Dashboard overview](screenshots/dashboard-overview.png)

Drilling into the largest drop-off — Completed Game 1 → Signed Up (29 users, 54.0% conversion):

![Dashboard drill-down](screenshots/dashboard-drilldown-signup.png)

---

# Expected Output

Running the project should produce output similar to:

```
Visitors                : 100

Started Game 1          : 82

Completed Game 1        : 63

Signed Up               : 34

Completed Game 2        : 20

Activation Rate         : 20%

Largest Drop-off        : Game 1 Completion → Signup
```

---

# Learning Outcomes

This is a **product and growth assignment, not a frontend build**. The code is
deliberately small — its only job is to test the thinking and turn raw tracking
data into an answer. What the project demonstrates:

* **Framing analysis around a business question** — "why do only 20% of users
  activate?" — instead of shipping dashboards for their own sake.
* **Questioning a metric before trusting it** — evaluating whether "two games +
  signup" actually captures user value, and what it hides.
* **Translating a metric into a user journey** — breaking activation into
  observable steps and locating exactly where users abandon the product.
* **Prioritising by impact** — attacking the single step that costs the most
  users (Game 1 completion → signup), not the step that is easiest to measure.
* **Designing data around a question** — only the events that earn their place,
  just enough to prove or kill a hypothesis.
* **Turning events into an answer** — a funnel, an activation rate, and a
  drop-off diagnosis computed from raw tracking data.
* **Making one falsifiable call** — a change with a hypothesis, an expected
  effect on the 20%, a success metric, and a clear way to know you were wrong.
* **Writing analytics code that runs** — the implementation exists to validate
  the analysis, and it runs with zero dependencies.
