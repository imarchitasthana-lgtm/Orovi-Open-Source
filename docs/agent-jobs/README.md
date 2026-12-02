# Hermes night shift — the job queue for the agent fleet

This directory documents the dispatcher that keeps a fleet of background agents
("hermes agents") fed with small, verifiable, non-colliding jobs.

- **Dispatcher:** `hub/scripts/hermes_queue.py`
- **Job corpus:** `hub/scripts/hermes_jobs.json`
- **Worker contract:** [ANXIETY-PROTOCOL.md](ANXIETY-PROTOCOL.md) — read it before
  doing any job
- **Runtime state:** `.freebuff/agent-jobs/` (gitignored: `state.json`, `filed.json`, `lock`)

Everything here pairs with [../agent-ops.md](../agent-ops.md), which holds the
hard limits. The limits are embedded verbatim in every brief this tool prints.

## The five things that make it work

1. **One corpus, many surfaces.** Jobs are declared as *families* (`{surface}`
   hardening) plus curated *seeds* (repo-grounded, highest leverage) plus
   *delight* features, and expanded deterministically into ~540 concrete jobs.
2. **File ownership, not good intentions.** Every job declares the paths it
   owns. The dispatcher will not hand out a job whose claim collides with
   anything in flight. That is what stops two agents from editing the same file
   and calling it parallel work.
3. **It routes around the human's uncommitted work.** Any job whose claim
   overlaps `git status` output is blocked until the tree is clean (or
   `--allow-wip` is passed deliberately). Nobody wakes up to a merge conflict.
4. **The anxiety gates are mechanical.** A job cannot be finished without a
   budget of *distinct* verifications (≥1 executable, ≥1 adversarial), real
   evidence, and a successor job filed. Duplicate verification kinds are
   refused: repetition is not verification.
5. **The queue grows.** Every finished job files at least one successor, so a
   fleet that keeps working keeps having work.

## Running it

```bash
# where are we? queue depth, blockers, honest wall-clock math
python3 hub/scripts/hermes_queue.py plan

# is the corpus trustworthy before the fleet trusts it?
python3 hub/scripts/hermes_queue.py doctor

# hand one job to one agent (claims it in state, prints the full brief)
python3 hub/scripts/hermes_queue.py next --agent hermes-7

# stock a fleet: 64 agents, 8 jobs each, machine-readable
for i in $(seq 1 64); do
  python3 hub/scripts/hermes_queue.py next \
    --agent "hermes-$i" --count 8 --format json > "jobs-$i.json"
done

# what is in flight, and which claims have gone stale?
python3 hub/scripts/hermes_queue.py status
python3 hub/scripts/hermes_queue.py release --stale
```

A single agent's loop:

```bash
ID=$(python3 hub/scripts/hermes_queue.py next --format json | python3 -c 'import json,sys;print(json.load(sys.stdin)["job"]["id"])')
# ... do the work, verify it from several different angles ...
python3 hub/scripts/hermes_queue.py verify "$ID" --kind unit-test --note "cd hub && pytest -q -> 128 passed"
python3 hub/scripts/hermes_queue.py verify "$ID" --kind adversarial-probe --note "deleted the fixture: test fails as expected"
python3 hub/scripts/hermes_queue.py finish "$ID" --evidence "..." \
  --file-title "..." --file-owns "web/lib/tasks" --file-intent "..." --file-acceptance "..."
```

## Honest wall-clock math

`plan` does not flatter the fleet. On the seed corpus it prints something like:

```
dispatchable now  172  (effective parallelism ceiling from file ownership)
work left   20190 min of edits (336.5 h) · 38506 min with the verification tax (641.8 h)
wall clock  18.9 h with 172 non-conflicting workers · 18.9 h with 1000 agents
```

Read that carefully, because it answers the question the fleet-size fantasy gets
wrong: **1000 subagents do not buy 1000× throughput.** Two jobs in the same
directory cannot run at once, and 172 of the 539 jobs are claimable without
conflict. The wall clock is set by the longest chain of conflicting jobs and by
the verification tax (`VERIFY_MINUTES_PER_KIND` + `FALSIFY_PASS_MINUTES` in the
dispatcher), not by how many agents you can start.

That is why the queue lasts the night: the work is small, the verification is
real, the conflicts are enforced, and every finished job files a successor.

## Job format

A job that the dispatcher will trust has:

| Field | Meaning |
|---|---|
| `id` | stable (`f-<family>-<surface>`, `d-<feature>`, `s-<seed>`, `x-<filed>`) |
| `title`, `intent` | what and why, in one paragraph each |
| `acceptance` | the checks that prove it, each one showable |
| `owns` | the paths the job may touch — the collision boundary |
| `priority` | 0 highest leverage, 3 polish |
| `rigor` | `light` / `normal` / `deep` → sets the verification budget |
| `estimate_minutes` | edits only; the verification tax is added on top |
| `depends_on` | job ids that must be `done` first |
| `requires_human` | never auto-dispatched (hard-limit territory) |

Add work by editing `hermes_jobs.json` (families, delight, seeds) or by filing
at runtime with `hermes_queue.py file …`. Always run `doctor` after editing: it
checks for duplicate ids, missing acceptance criteria, unknown tokens,
dependency cycles, and ownership overlap.

## The probe: proof the gap is real

A job may declare a probe — a symbol or string it expects to find in the code:

```json
"probe": { "symbol": "PROJECTS_VELOCITY_ANCHOR", "expect": "present" }
```

`expect: present` means *this job only makes sense if the symbol still exists*;
if the dispatcher cannot find it, the job is blocked instead of handed out.
`expect: absent` is the inverse — "build this" jobs whose target already exists.
Probes read implementation files only. A symbol named solely in a markdown doc
or in this corpus is not evidence that the code exists.

This was not theoretical: the corpus shipped a rename job for a symbol whose
whereabouts had to be checked twice, because a plain text search of the repo
first reported it missing. The probe found it in `web/lib/projects/` and the job
kept its place. The same mechanism caught two bad needles of its own — a
filename used as a symbol, and a case-sensitive near-miss — which is why
`plan` names the probe-blocked jobs explicitly rather than silently shrinking
the queue.

## Design decisions worth knowing

- **State lives in `.freebuff/`, not in git.** Claims are per-machine runtime
  data; committing them would make every clone disagree.
- **No daemon.** The CLI is the queue. A fleet polls it; a crash of the
  dispatcher costs nothing because the state file is the truth.
- **Locks are honest, not clever.** A portable lockfile with a 30-second steal;
  a stale claim older than `--stale-minutes` is treated as abandoned.
- **Blocked is reported, never hidden.** `next --explain` names the reason for
  each blocked job, so a fleet that runs dry is diagnosable instead of mysterious.
