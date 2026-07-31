# Event Schema Design

The goal of the tracking is to answer one question: **where do the 80% drop off?**
Everything is constrained by that. Four events, no more — each one marks a point
in the journey where a user either stays or leaves.

## Events

| Event              | Fires when                                                        |
| ------------------ | ----------------------------------------------------------------- |
| `page_view`        | A visitor lands on the page.                                      |
| `game_started`     | A user opens today's scenario and begins making their calls.      |
| `game_completed`   | A user submits their final call and sees their score.             |
| `signup_completed` | A user creates an account (or the account is created for them).   |

## Common fields (carried by every event)

| Field        | Type   | Notes                                                                  |
| ------------ | ------ | ---------------------------------------------------------------------- |
| `user_id`    | string | A persistent anonymous id (cookie/device id), **not** the account id.  |
| `session_id` | string | One id per visit. A second visit = a second session.                   |
| `timestamp`  | ISO    | When the event fired, server time.                                     |
| `source`     | string | `direct` / `organic` / `social` / `paid` / `referral`.                 |
| `device`     | string | `mobile` / `desktop`.                                                  |

### Why `user_id` is an anonymous id, not an account id

A user who drops off at "visitor → started game" never signs up, so if we only
started tracking at signup we would have no way to count them at all. The id is
assigned on first page load and kept in a cookie. On signup the anonymous id is
merged with the account id and kept going forward, so a single user can be
followed across the whole journey — including the ones who never sign up.

## Event-specific fields

### `page_view`

| Field  | Type   | Notes                                              |
| ------ | ------ | -------------------------------------------------- |
| `page` | string | `landing`, `onboarding`, `game`, `score` …         |

Fires once on load of the landing page. Also fires on navigation between pages
inside the app; for this analysis only the first `page_view` per user matters.

### `game_started`

| Field         | Type   | Notes                                             |
| ------------- | ------ | ------------------------------------------------- |
| `game_number` | int    | The user's Nth game (1, 2, 3 …). One per day.     |

Fires the moment the scenario is shown and the user starts making calls. If a
user reopens a half-finished scenario from the same day, we do **not** re-fire —
`game_number` tracks distinct games, not sessions.

### `game_completed`

| Field         | Type   | Notes                                          |
| ------------- | ------ | ---------------------------------------------- |
| `game_number` | int    | The user's Nth game.                           |
| `score`       | int    | Rating gained/lost on this game.               |
| `calls_made`  | int    | How many of the three calls the user made.     |

Fires when the user submits their final call and the score is revealed.

### `signup_completed`

| Field         | Type   | Notes                                        |
| ------------- | ------ | -------------------------------------------- |
| `method`      | string | `email` / `google` / `apple`.                |
| `game_number` | int    | The game just played (1 = after first game). |

Fires when account creation succeeds. Timestamp relative to the game events
tells us whether the user signed up before or after finishing a game — needed
because activation is defined as "two games **and** signup, in either order".

## What these events let us compute

- **Visitors** — distinct `user_id` with a `page_view`.
- **Started / completed Game N** — distinct `user_id` with a game event at `game_number = N`.
- **Signed up** — distinct `user_id` with a `signup_completed`.
- **Activated** — distinct `user_id` with ≥ 2 `game_completed` **and** a `signup_completed`.
- **Return** — a user with events in more than one `session_id` on different days.

## Why these four and not more

The two numbers in the activation definition (two games, one signup) map
directly onto `game_started`, `game_completed`, `signup_completed`. `page_view`
earns its place because the **biggest possible loss is between landing and
starting the game**, and without it every drop-off rate is relative to the wrong
denominator. Anything else — button clicks, onboarding step views, ratings
history — is diagnostic detail we can add later, but it does not earn its place
for this specific question.
