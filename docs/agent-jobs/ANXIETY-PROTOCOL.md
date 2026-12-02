# The Anxiety Protocol

> Read this before you touch a file. It is the contract every hermes job assumes.
> The dispatcher enforces the mechanically checkable parts; the rest is yours.

## Why this file exists

The human's instruction was blunt: *before assigning a job, be anxious; make sure
the idea is right a thousand times; then give the agents that same anxiety.*

Taken literally, that is a loop: run the same check 1000 times. That loop is
theatre. In the history of this repo, the third identical `pytest` run has never
once caught a bug the first run missed. What *has* caught bugs here is a
**different** attack on the same code — the wrong working directory, the empty
input, the DST boundary, the second device, the store being down.

So the protocol converts the anxiety into three things that do work:

1. **Doubt before dispatch** — the queue refuses to hand out a job that is
   duplicated, colliding, already satisfied, or crossing a hard limit.
2. **A budget of distinct verifications** — you must attack your own work from
   several *different* angles. Duplicates are refused by the tool.
3. **A falsifier** — a different agent must try to break the result before it
   counts. Self-review reuses your own blind spot; that is what makes it weak.

Anxiety is not the same as repetition. Repetition is a way of feeling careful
without being careful.

---

## Phase 1 — Doubt the job before you write anything

The dispatcher already checked the corpus, the claims, and the human's
uncommitted work. It cannot check whether *you* understood the job.

1. **Restate the intent in one sentence of your own words.** If you cannot, the
   job is too big or too vague — fail it with that observation. A failed job
   that returns better information is a good night's work.
2. **Attack five assumptions.** Write them down, then falsify each by grepping or
   reading the repo. Not by recalling. Typical ones that were true here:
   the feature already exists; the route is wired to fixtures; the type looks
   imported but is a `type` import and is `undefined` at runtime; the test
   directory is not where you think it is.
3. **Confirm the gap is real.** List the files under your claim
   (`git status`, `rg`). If the work is already present, fail the job and paste
   the proof. Duplicate work is the most expensive thing an agent can do.
4. **Confirm you are not stepping on anyone.** The dispatcher blocks colliding
   claims, but only from its own state. `git status` is the ground truth; if the
   human has uncommitted changes in your claim, stop and ask.
5. **Capture the baseline first.** Run the relevant tests/typecheck *before*
   changing anything and record the exact command and output. Pre-existing
   failures are not yours — but they are yours to report, because otherwise the
   next agent will read them as your regression.
6. **Write the rollback line.** One command that undoes your change. If there is
   none, the change is too large; split it and file the other half.

## Phase 2 — Doubt yourself while building

- Smallest change that satisfies the acceptance criteria. Nothing extra.
- No new dependencies. If you believe one is needed, fail the job and explain —
  this is a hard conversation the human must have, not you.
- No new TODO, no placeholder, no `any`, no `ts-ignore`, no disabled test. The
  repo's rule is production quality; a stub is a lie with a timestamp.
- Match the conventions that already exist: pure logic in `lib/`, orchestration
  in `hooks/`, state machines as closed unions with reducers, tests through
  `_factories`.
- Working directories matter. Hub commands run from `hub/`; vitest runs from
  `web/`. A wrong cwd fails silently with misleading defaults — that mistake has
  already been paid for once.

## Phase 3 — The verification budget

Every job carries a budget (4 by default, 6 for `deep`). Each entry must be a
**distinct kind**, and the tool will refuse a repeat. At least one must be
executable and at least one adversarial.

| Kind | What it is | What it reliably catches |
|---|---|---|
| `unit-test` | Run the tests you added/changed | Your logic, on the paths you thought of |
| `typecheck` | `tsc --noEmit` / `mypy src` | Type-level lies, wrong shapes at the boundary |
| `lint` | `ruff check` / `next lint` | Dead code, unused imports, shadowing |
| `read-back` | Read your own diff as a stranger would | Copy-paste errors, leftovers, wrong variable |
| `adversarial-probe` | Empty, huge, NaN, duplicate, out-of-order input | Assumed-but-false preconditions |
| `boundary-input` | The edge, just inside, just outside | Off-by-one, inclusive/exclusive, rounding |
| `wrong-cwd` | Run it the way a newcomer would | Path assumptions that only hold in your shell |
| `re-run-flake` | Run it twice, compare | Time, ordering, shared mutable state |
| `security-check` | Look for leaked secrets, PII, unvalidated input | Real exposure, not style |
| `doc-truth` | Check docs against code | Drift that misleads the next agent |
| `manual-trace` | Follow one real input end to end, by hand | Integration gaps no unit test sees |

Rule of thumb for the adversarial kinds: **try to delete something the code
depends on.** Delete the fixture, flip a boolean, remove the default, empty the
collection, and see whether anything complains. A test suite that stays green
when you break its assumption is not evidence of anything.

### Diminishing returns — when to stop

- Two consecutive checks that produce **identical new information** means you are
  looping. Stop, record the residual risk, and finish or fail.
- A check that **contradicts the plan** is a finding, not an obstacle. Stop
  editing. Either fix the plan in writing or fail the job with the contradiction.
- Never weaken an assertion, skip a test, or widen a type to make something red
  turn green. The red is the finding. Report it.
- Budget your night: if a job is still not at first evidence inside its dispatch
  budget, fail it with what stopped you. One job eating the whole night starves
  the queue.

## Phase 4 — The falsifier pass

Before finishing, hand your diff to **another agent** (or a fresh subagent) with
exactly one instruction: *falsify this*. That agent must:

- break one assumption and report whether anything fails;
- re-run the acceptance checks from a different working directory;
- read the diff with the goal of finding where it is thin, not where it is right;
- report, without diplomacy, what is still unproven.

Self-verification is the weakest kind of verification because the person who
wrote the bug is the least likely to see it. Record the falsifier's identity in
`--falsified-by`.

## Phase 5 — Evidence, and the one line that matters most

`finish` refuses evidence shorter than a real command transcript. Use this shape:

```
$ <exact command>
<observed output, trimmed to the informative lines>

$ <a second, different command>
<observed output>

Acceptance: <line by line, which command proved which criterion>
Residual risk: <what is still unproven, and what would prove it>
Rollback: <the one command that undoes this>
```

"Looks fine" is not evidence. Unpasted commands are not evidence. A green test
you did not run is not evidence.

## The queue grows or it dies

A finished job must file at least one successor: something this job exposed,
something you decided not to do, something that is now within reach. The queue
sustains a fleet all night only if work is *generated* as well as consumed. If
there is genuinely nothing left in your area, pass `--no-follow-up` with a real
reason — and expect to be judged on it.

## When the gate is wrong

The corpus is editable and the gate is dumb. If a job's verification budget does
not fit the work (a docs-only job cannot produce a `unit-test`), say so out loud:
fail the job with the mismatch as the reason, or file a better-shaped job. A
protocol that cannot be argued with is a protocol that gets worked around.
