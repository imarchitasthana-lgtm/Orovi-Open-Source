#!/usr/bin/env python3
"""hermes_queue — the night-shift job dispatcher for Orovi.

The pool of background agents ("hermes agents") pulls work from one corpus
(`hub/scripts/hermes_jobs.json`) through this CLI. It exists so that a fleet of
agents can work all night without stepping on each other or on the human's
uncommitted work.

The doctrine, in four sentences
-------------------------------
1. The queue doubts a job *before* handing it out: valid corpus, real gap,
   no collision with an in-flight claim, no overlap with uncommitted work,
   no hard-limit crossing. That doubt is cheap; a duplicate night of work is not.
2. The worker must doubt it *while* doing it: a fixed budget of **distinct**
   verifications, at least one executable and one adversarial. Repetition is
   not verification — the same check run twice has never caught what the first
   run missed, and this tool refuses duplicate kinds for that reason.
3. A *different* agent must try to falsify the result before it counts as done.
4. Every finished job files at least one successor, so the queue grows instead
   of draining. That is what keeps a fleet fed until morning.

Hard limits (from docs/agent-ops.md) are embedded in every brief this tool
prints. Jobs marked `requires_human` are never dispatched automatically.

Usage
-----
    python3 hub/scripts/hermes_queue.py plan
    python3 hub/scripts/hermes_queue.py doctor
    python3 hub/scripts/hermes_queue.py next --count 5 --format md
    python3 hub/scripts/hermes_queue.py next --pillar tasks --dry-run
    python3 hub/scripts/hermes_queue.py verify <job-id> --kind unit-test --note "..."
    python3 hub/scripts/hermes_queue.py finish <job-id> --evidence "..." \\
        --file-title "..." --file-owns "web/lib/tasks/foo.ts" \\
        --file-intent "..." --file-acceptance "..."
    python3 hub/scripts/hermes_queue.py fail <job-id> --reason "..."
    python3 hub/scripts/hermes_queue.py release --stale
    python3 hub/scripts/hermes_queue.py status
    python3 hub/scripts/hermes_queue.py file --title ... --owns ... --intent ... --acceptance ...

Exit codes: 0 ok · 2 nothing dispatchable · 3 anxiety gate unmet ·
4 duplicate verification kind · 5 no successor filed · 6 blocked
(human/WIP/collision) · 7 bad usage or invalid corpus.
"""

from __future__ import annotations

import argparse
import contextlib
import fnmatch
import json
import os
import re
import socket
import subprocess
import sys
import time
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

REPO_ROOT = Path(__file__).resolve().parents[2]
CORPUS_PATH = Path(__file__).resolve().parent / "hermes_jobs.json"
STATE_DIR = REPO_ROOT / ".freebuff" / "agent-jobs"
STATE_PATH = STATE_DIR / "state.json"
FILED_PATH = STATE_DIR / "filed.json"
LOCK_PATH = STATE_DIR / "lock"

TOKEN_RE = re.compile(r"\{([a-z_]+)\}")

EXECUTABLE_KINDS = {"unit-test", "typecheck", "lint", "re-run-flake", "wrong-cwd"}
ADVERSARIAL_KINDS = {
    "adversarial-probe",
    "boundary-input",
    "security-check",
    "manual-trace",
    "read-back",
    "doc-truth",
}

DEFAULT_STALE_MINUTES = 90
MIN_FOLLOW_UP_REASON = 15

# The anxiety tax: a job is not finished when the code is written, it is finished
# when it has survived the verification budget and a falsifier pass. The scheduler
# charges that time to every job, because pretending it is free is how a night of
# "done" turns into a morning of regressions.
VERIFY_MINUTES_PER_KIND = 6
FALSIFY_PASS_MINUTES = 8


# --------------------------------------------------------------------------
# small utilities
# --------------------------------------------------------------------------


def now_iso() -> str:
    return datetime.now(UTC).replace(microsecond=0).isoformat()


def agent_id(explicit: str | None) -> str:
    if explicit:
        return explicit
    env = os.environ.get("HERMES_AGENT")
    if env:
        return env
    try:
        return f"{socket.gethostname()}-{os.getpid()}"
    except OSError:  # pragma: no cover - hostname can fail in odd sandboxes
        return f"agent-{os.getpid()}"


def norm_pattern(pattern: str) -> str:
    """Normalise an ownership pattern to a comparable path prefix."""
    out = pattern.strip().lstrip("./")
    for suffix in ("/**", "/*", "/"):
        if out.endswith(suffix):
            out = out[: -len(suffix)]
    return out.rstrip("/")


def has_glob(pattern: str) -> bool:
    return any(ch in pattern for ch in "*?[")


def touches(own: str, path: str) -> bool:
    """True when an ownership pattern covers a concrete repo path."""
    path = path.strip().lstrip("./")
    if has_glob(own):
        return fnmatch.fnmatch(path, own) or fnmatch.fnmatch(path + "/", own)
    base = norm_pattern(own)
    return path == base or path.startswith(base + "/")


def owns_overlap(a: str, b: str) -> bool:
    """True when two ownership patterns can touch the same file."""
    if has_glob(a) or has_glob(b):
        probe = norm_pattern(b)
        if has_glob(a):
            return fnmatch.fnmatch(probe, norm_pattern(a)) or touches(a, probe)
        return touches(b, norm_pattern(a))
    na, nb = norm_pattern(a), norm_pattern(b)
    return na == nb or na.startswith(nb + "/") or nb.startswith(na + "/")


def jobs_collide(job_a: dict[str, Any], job_b: dict[str, Any]) -> bool:
    return any(owns_overlap(x, y) for x in job_a.get("owns", []) for y in job_b.get("owns", []))


def job_cost(job: dict[str, Any]) -> float:
    """Wall-clock minutes a job really costs, including its verification tax."""
    budget = job.get("anxiety", {}).get("budget", 4)
    return job["estimate_minutes"] + budget * VERIFY_MINUTES_PER_KIND + FALSIFY_PASS_MINUTES


def simulate_makespan(
    jobs: list[dict[str, Any]],
    agents: int,
) -> tuple[float, int, list[str]]:
    """Greedy discrete-event schedule: returns (makespan minutes, jobs placed, stuck).

    A job can only run when nothing it collides with is running, its dependencies
    have finished, and an agent slot is free. This is why 1000 subagents do not
    mean 1000x throughput: ownership is the real limit.
    """
    pending = sorted(jobs, key=lambda j: (j["priority"], j["estimate_minutes"], j["id"]))
    running: list[tuple[float, dict[str, Any]]] = []
    finished: set[str] = set()
    clock = 0.0
    placed = 0
    stuck: list[str] = []

    while pending or running:
        progress = True
        while progress and pending and len(running) < agents:
            progress = False
            for idx, job in enumerate(pending):
                if not all(dep in finished for dep in job.get("depends_on", [])):
                    continue
                if any(jobs_collide(job, other) for _, other in running):
                    continue
                pending.pop(idx)
                running.append((clock + job_cost(job), job))
                placed += 1
                progress = True
                break
        if not running:
            stuck = [job["id"] for job in pending]
            break
        clock, done = min(running, key=lambda pair: pair[0])[0], None
        still: list[tuple[float, dict[str, Any]]] = []
        for finish_at, job in running:
            if finish_at <= clock + 1e-9:
                finished.add(job["id"])
                done = job
            else:
                still.append((finish_at, job))
        running = still
        if done is None:  # pragma: no cover - guarded by the min() above
            break
    return clock, placed, stuck


# --------------------------------------------------------------------------
# corpus loading and expansion
# --------------------------------------------------------------------------


class CorpusError(RuntimeError):
    """Raised when the corpus cannot be trusted."""


def _sub(template: str, ctx: dict[str, str], label: str) -> str:
    missing = sorted(set(TOKEN_RE.findall(template)) - set(ctx))
    if missing:
        raise CorpusError(f"{label}: unknown token(s) {missing} in {template!r}")
    return TOKEN_RE.sub(lambda m: ctx[m.group(1)], template)


def _tokens_used(obj: Any) -> set[str]:
    found: set[str] = set()
    if isinstance(obj, str):
        found |= set(TOKEN_RE.findall(obj))
    elif isinstance(obj, list):
        for item in obj:
            found |= _tokens_used(item)
    elif isinstance(obj, dict):
        for item in obj.values():
            found |= _tokens_used(item)
    return found


def _anxiety(corpus: dict[str, Any], rigor: str, override: dict[str, Any] | None) -> dict[str, Any]:
    proto = corpus.get("protocol", {})
    base = proto.get("deep_budget", 6) if rigor == "deep" else proto.get("default_budget", 4)
    out = {"budget": base, "must_include": []}
    out.update(override or {})
    return out


def _finish(job: dict[str, Any], corpus: dict[str, Any]) -> dict[str, Any]:
    job.setdefault("depends_on", [])
    job.setdefault("priority", 2)
    job.setdefault("rigor", "normal")
    job.setdefault("estimate_minutes", 30)
    job.setdefault("requires_human", False)
    job["anxiety"] = _anxiety(corpus, job["rigor"], job.get("anxiety"))
    job.setdefault("origin", "seed")
    return job


def expand(corpus: dict[str, Any]) -> list[dict[str, Any]]:
    """Expand families across surfaces and merge delight + curated seeds."""
    jobs: list[dict[str, Any]] = []
    seen: set[str] = set()

    def add(job: dict[str, Any]) -> None:
        if job["id"] in seen:
            raise CorpusError(f"duplicate job id: {job['id']}")
        seen.add(job["id"])
        jobs.append(job)

    for family in corpus.get("families", []):
        needed = set(family.get("needs", []))
        for surface in corpus.get("surfaces", []):
            ctx = {
                "surface": surface["name"],
                "name": surface["name"],
                "dir": surface.get("dir", ""),
                "alt": surface.get("alt", ""),
                "lib": surface.get("lib", ""),
            }
            if surface.get("lib"):
                ctx["libdir"] = f"web/lib/{surface['lib']}"
            templates_tokens = _tokens_used(
                {k: v for k, v in family.items() if k in {"title", "intent", "owns", "acceptance"}}
            )
            if not templates_tokens <= set(ctx):
                # family does not apply to this surface (e.g. needs a lib dir)
                continue
            if needed and not needed <= {k for k, v in ctx.items() if v}:
                continue
            job = {
                "id": f"f-{family['id']}-{surface['name']}",
                "title": _sub(family["title"], ctx, family["id"]),
                "pillar": _sub(family.get("pillar", "general"), ctx, family["id"]),
                "priority": family.get("priority", 2),
                "rigor": family.get("rigor", "normal"),
                "estimate_minutes": family.get("estimate_minutes", 30),
                "owns": [_sub(o, ctx, family["id"]) for o in family.get("owns", [])],
                "intent": _sub(family["intent"], ctx, family["id"]),
                "acceptance": [_sub(a, ctx, family["id"]) for a in family.get("acceptance", [])],
                "depends_on": list(family.get("depends_on", [])),
                "requires_human": bool(family.get("requires_human", False)),
                "origin": "family",
            }
            if "anxiety" in family:
                job["anxiety"] = family["anxiety"]
            if "probe" in family:
                job["probe"] = family["probe"]
            add(_finish(job, corpus))

    for name in ("hub_surfaces",):
        for surface in corpus.get(name, []):
            for family in corpus.get("families", []):
                if "{router}" not in json.dumps(family):
                    continue
                ctx = {
                    "name": surface["name"],
                    "surface": surface["name"],
                    "router": surface["router"],
                }
                tokens = _tokens_used(
                    {
                        k: v
                        for k, v in family.items()
                        if k in {"title", "intent", "owns", "acceptance"}
                    }
                )
                if not tokens <= set(ctx):
                    continue
                job = {
                    "id": f"f-{family['id']}-{surface['name']}",
                    "title": _sub(family["title"], ctx, family["id"]),
                    "pillar": _sub(family.get("pillar", "hub"), ctx, family["id"]),
                    "priority": family.get("priority", 2),
                    "rigor": family.get("rigor", "normal"),
                    "estimate_minutes": family.get("estimate_minutes", 30),
                    "owns": [_sub(o, ctx, family["id"]) for o in family.get("owns", [])],
                    "intent": _sub(family["intent"], ctx, family["id"]),
                    "acceptance": [
                        _sub(a, ctx, family["id"]) for a in family.get("acceptance", [])
                    ],
                    "depends_on": list(family.get("depends_on", [])),
                    "requires_human": bool(family.get("requires_human", False)),
                    "origin": "family",
                }
                if "anxiety" in family:
                    job["anxiety"] = family["anxiety"]
                add(_finish(job, corpus))

    for entry in corpus.get("delight", []):
        ctx = {"surface": entry.get("surface", "general"), "name": entry.get("surface", "general")}
        surface = next(
            (s for s in corpus.get("surfaces", []) if s["name"] == entry.get("surface")), {}
        )
        ctx.update(
            {
                "dir": surface.get("dir", ""),
                "alt": surface.get("alt", ""),
                "lib": surface.get("lib", ""),
            }
        )
        job = {
            "id": f"d-{entry['id']}",
            "title": _sub(entry["title"], ctx, entry["id"]),
            "pillar": entry.get("surface", "general"),
            "priority": entry.get("priority", 1),
            "rigor": entry.get("rigor", "normal"),
            "estimate_minutes": entry.get("estimate_minutes", 45),
            "owns": [_sub(o, ctx, entry["id"]) for o in entry.get("owns", [])],
            "intent": _sub(entry["intent"], ctx, entry["id"]),
            "acceptance": [_sub(a, ctx, entry["id"]) for a in entry.get("acceptance", [])],
            "depends_on": list(entry.get("depends_on", [])),
            "requires_human": bool(entry.get("requires_human", False)),
            "origin": "delight",
        }
        if "anxiety" in entry:
            job["anxiety"] = entry["anxiety"]
        if "probe" in entry:
            job["probe"] = entry["probe"]
        add(_finish(job, corpus))

    for entry in corpus.get("seeds", []):
        ctx = {"surface": entry.get("pillar", "general"), "name": entry.get("pillar", "general")}
        surface = next(
            (s for s in corpus.get("surfaces", []) if s["name"] == entry.get("pillar")), {}
        )
        ctx.update(
            {
                "dir": surface.get("dir", ""),
                "alt": surface.get("alt", ""),
                "lib": surface.get("lib", ""),
            }
        )
        job = {
            "id": f"s-{entry['id']}",
            "title": _sub(entry["title"], ctx, entry["id"]),
            "pillar": entry.get("pillar", "general"),
            "priority": entry.get("priority", 1),
            "rigor": entry.get("rigor", "normal"),
            "estimate_minutes": entry.get("estimate_minutes", 45),
            "owns": [_sub(o, ctx, entry["id"]) for o in entry.get("owns", [])],
            "intent": _sub(entry["intent"], ctx, entry["id"]),
            "acceptance": [_sub(a, ctx, entry["id"]) for a in entry.get("acceptance", [])],
            "depends_on": list(entry.get("depends_on", [])),
            "requires_human": bool(entry.get("requires_human", False)),
            "origin": "seed",
        }
        if "anxiety" in entry:
            job["anxiety"] = entry["anxiety"]
        if "probe" in entry:
            job["probe"] = entry["probe"]
        add(_finish(job, corpus))

    for job in load_filed_jobs():
        if job["id"] not in seen:
            seen.add(job["id"])
            jobs.append(_finish(job, corpus))

    return jobs


def load_corpus(path: Path | None = None) -> dict[str, Any]:
    target = path or CORPUS_PATH
    try:
        with target.open("r", encoding="utf-8") as fh:
            return json.load(fh)
    except FileNotFoundError as exc:
        raise CorpusError(f"corpus not found: {target}") from exc
    except json.JSONDecodeError as exc:
        raise CorpusError(f"corpus is not valid JSON ({target}): {exc}") from exc


def load_filed_jobs() -> list[dict[str, Any]]:
    if not FILED_PATH.exists():
        return []
    try:
        with FILED_PATH.open("r", encoding="utf-8") as fh:
            data = json.load(fh)
    except (json.JSONDecodeError, OSError):
        return []
    return data if isinstance(data, list) else []


def save_filed_job(job: dict[str, Any]) -> None:
    with lock():
        jobs = load_filed_jobs()
        jobs = [j for j in jobs if j.get("id") != job["id"]]
        jobs.append(job)
        _write_json(FILED_PATH, jobs)


# --------------------------------------------------------------------------
# state (claim/verify/done) with a portable lock
# --------------------------------------------------------------------------


class lock:  # noqa: N801 - context-manager helper
    """Tiny portable lockfile; steals locks older than 30s."""

    def __init__(self, timeout: float = 20.0) -> None:
        self.timeout = timeout
        self.fd: int | None = None

    def __enter__(self) -> lock:
        STATE_DIR.mkdir(parents=True, exist_ok=True)
        deadline = time.time() + self.timeout
        while True:
            try:
                self.fd = os.open(str(LOCK_PATH), os.O_CREAT | os.O_EXCL | os.O_WRONLY)
                os.write(self.fd, f"{os.getpid()}".encode())
                return self
            except FileExistsError:
                try:
                    age = time.time() - LOCK_PATH.stat().st_mtime
                    if age > 30:
                        LOCK_PATH.unlink()
                        continue
                except OSError:
                    pass
                if time.time() > deadline:
                    raise SystemExit(
                        "hermes_queue: state lock is stuck; remove .freebuff/agent-jobs/lock"
                    ) from None
                time.sleep(0.05)

    def __exit__(self, *exc: object) -> None:
        if self.fd is not None:
            os.close(self.fd)
        with contextlib.suppress(OSError):
            LOCK_PATH.unlink()


def _write_json(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    with tmp.open("w", encoding="utf-8") as fh:
        json.dump(payload, fh, indent=2, sort_keys=True)
        fh.write("\n")
    os.replace(tmp, path)


def load_state() -> dict[str, Any]:
    if not STATE_PATH.exists():
        return {"jobs": {}, "lessons": []}
    try:
        with STATE_PATH.open("r", encoding="utf-8") as fh:
            state = json.load(fh)
    except (json.JSONDecodeError, OSError):
        return {"jobs": {}, "lessons": []}
    state.setdefault("jobs", {})
    state.setdefault("lessons", [])
    return state


def save_state(state: dict[str, Any]) -> None:
    _write_json(STATE_PATH, state)


def entry_for(state: dict[str, Any], job_id: str) -> dict[str, Any]:
    return state["jobs"].setdefault(job_id, {"status": "open", "attempts": 0, "verifications": []})


# --------------------------------------------------------------------------
# repo facts: uncommitted work
# --------------------------------------------------------------------------


def dirty_paths(repo: Path | None = None) -> list[str]:
    """Paths with uncommitted changes, so agents never stomp the human's WIP."""
    repo = repo or REPO_ROOT
    try:
        out = subprocess.run(
            ["git", "status", "--porcelain", "-z"],
            cwd=repo,
            capture_output=True,
            check=False,
            text=True,
        )
    except (OSError, subprocess.SubprocessError):  # pragma: no cover
        return []
    if out.returncode != 0:
        return []
    paths: list[str] = []
    fields = [f for f in out.stdout.split("\0") if f]
    i = 0
    while i < len(fields):
        entry = fields[i]
        status, _, path = entry[:2], entry[2:3], entry[3:]
        paths.append(path)
        if status.startswith("R") or status.startswith("C"):
            i += 1  # the original path follows in the next field
        i += 1
    return paths


def wip_blockers(job: dict[str, Any], dirty: list[str]) -> list[str]:
    hits: list[str] = []
    for own in job.get("owns", []):
        for path in dirty:
            if touches(own, path):
                hits.append(f"{own} overlaps uncommitted {path}")
    return hits


# --------------------------------------------------------------------------
# the pre-flight: doubt the job before handing it out
# --------------------------------------------------------------------------


def preflight(
    job: dict[str, Any],
    *,
    index: dict[str, dict[str, Any]],
    state: dict[str, Any],
    in_flight: list[dict[str, Any]],
    dirty: list[str],
    allow_wip: bool = False,
) -> tuple[list[str], list[str]]:
    """Return (blockers, warnings). A job with blockers is never dispatched."""
    blockers: list[str] = []
    warnings: list[str] = []

    if not job.get("intent") or not job.get("acceptance"):
        blockers.append("corpus: job has no intent or no acceptance criteria")
    if not job.get("owns"):
        blockers.append("corpus: job claims no files")
    for dep in job.get("depends_on", []):
        if dep not in index:
            blockers.append(f"corpus: unknown dependency {dep}")
            continue
        dep_entry = state["jobs"].get(dep, {})
        if dep_entry.get("status") != "done":
            blockers.append(f"depends on {dep} ({dep_entry.get('status', 'open')})")

    if job.get("requires_human"):
        blockers.append("requires explicit human approval before any work (see docs/agent-ops.md)")

    blockers.extend(probe_blockers(job))

    if not allow_wip:
        blockers.extend(f"WIP: {hit}" for hit in wip_blockers(job, dirty))

    collisions = [other["id"] for other in in_flight if jobs_collide(job, other)]
    if collisions:
        blockers.append(f"collision: in flight with {', '.join(sorted(collisions)[:4])}")

    same_claims = [
        other["id"]
        for other in index.values()
        if other["id"] != job["id"]
        and other.get("owns")
        and all(any(owns_overlap(x, y) for y in other["owns"]) for x in job["owns"])
        and state["jobs"].get(other["id"], {}).get("status") != "done"
    ]
    if same_claims:
        warnings.append(
            "shares its whole claim with open job(s) "
            f"{', '.join(sorted(same_claims)[:4])} — read them first; if this is the same work, "
            "fail one of the two instead of doing it twice"
        )

    existing = existing_files(job)
    if existing:
        warnings.append(
            f"{len(existing)} file(s) already exist under the claim "
            f"(e.g. {', '.join(existing[:3])}) — confirm the gap is real before writing"
        )
    return blockers, warnings


SKIP_DIRS = {
    ".git",
    ".venv",
    "node_modules",
    ".next",
    "__pycache__",
    ".ruff_cache",
    ".pytest_cache",
    ".mypy_cache",
    "dist",
    "build",
    "target",
    ".freebuff",
}
# Probes look at implementation, not prose: a symbol named only in a markdown
# file or in the job corpus itself is not evidence that the code exists.
TEXT_SUFFIXES = {
    ".py",
    ".ts",
    ".tsx",
    ".js",
    ".jsx",
    ".json",
    ".css",
    ".sql",
    ".yml",
    ".yaml",
    ".toml",
    ".rs",
    ".html",
    ".sh",
}
PROBE_SKIP_PATHS = (
    "hub/scripts/hermes_jobs.json",
    "hub/scripts/hermes_queue.py",
    "hub/tests/unit/test_hermes_queue.py",
    "docs/agent-jobs",
)


def probe_find(needle: str, limit: int = 4) -> list[str]:
    """Files containing a literal needle. Used to check the gap still exists."""
    hits: list[str] = []
    for path in REPO_ROOT.rglob("*"):
        if len(hits) >= limit:
            break
        if not path.is_file() or path.suffix not in TEXT_SUFFIXES:
            continue
        relative = str(path.relative_to(REPO_ROOT))
        if SKIP_DIRS & set(path.relative_to(REPO_ROOT).parts):
            continue
        if any(relative.startswith(skip) for skip in PROBE_SKIP_PATHS):
            continue
        try:
            if path.stat().st_size > 400_000:
                continue
            if needle in path.read_text(encoding="utf-8", errors="ignore"):
                hits.append(relative)
        except OSError:  # pragma: no cover - unreadable files are not our problem
            continue
    return hits


def probe_blockers(job: dict[str, Any]) -> list[str]:
    """A job may declare a probe: proof that the gap it targets still exists.

    This is the cheapest possible doubt: a rename job whose symbol is gone, or a
    "build this" job whose file is already there, is a whole night of work spent
    twice. The probe turns that doubt into a blocker instead of a warning.
    """
    probe = job.get("probe")
    if not probe:
        return []
    needle = probe.get("symbol") or probe.get("text")
    if not needle:
        return ["corpus: probe has neither symbol nor text"]
    expect = probe.get("expect", "present")
    hits = probe_find(needle)
    if expect == "present" and not hits:
        return [
            f"probe: no file contains {needle!r} — this gap looks already closed; "
            "verify against the repo (and fix the corpus) before working on it"
        ]
    if expect == "absent" and hits:
        return [
            f"probe: {needle!r} already exists in {', '.join(hits[:3])} — this may already be done"
        ]
    return []


def existing_files(job: dict[str, Any], limit: int = 400) -> list[str]:
    found: list[str] = []
    for own in job.get("owns", []):
        base = norm_pattern(own)
        target = REPO_ROOT / base
        if has_glob(own):
            pattern = own if own.startswith("web/") or own.startswith("hub/") else base
            found.extend(str(p.relative_to(REPO_ROOT)) for p in REPO_ROOT.glob(pattern))
        elif target.is_dir():
            for path in sorted(target.rglob("*")):
                if path.is_file() and "__pycache__" not in path.parts:
                    found.append(str(path.relative_to(REPO_ROOT)))
                    if len(found) >= limit:
                        return found
        elif target.is_file():
            found.append(base)
    return found


# --------------------------------------------------------------------------
# dispatch
# --------------------------------------------------------------------------


def in_flight_jobs(
    jobs: list[dict[str, Any]], state: dict[str, Any], stale_minutes: int
) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    for job in jobs:
        entry = state["jobs"].get(job["id"], {})
        if entry.get("status") != "claimed":
            continue
        age = age_minutes(entry.get("claimed_at"))
        if age is not None and age > stale_minutes:
            continue  # treated as abandoned; `release --stale` records it
        out.append(job)
    return out


def age_minutes(stamp: str | None) -> float | None:
    if not stamp:
        return None
    try:
        when = datetime.fromisoformat(stamp)
    except ValueError:
        return None
    if when.tzinfo is None:
        when = when.replace(tzinfo=UTC)
    return (datetime.now(UTC) - when).total_seconds() / 60.0


def select(
    jobs: list[dict[str, Any]],
    state: dict[str, Any],
    *,
    dirty: list[str],
    pillar: str | None = None,
    origin: str | None = None,
    max_priority: int | None = None,
    allow_wip: bool = False,
    allow_human: bool = False,
    stale_minutes: int = DEFAULT_STALE_MINUTES,
    with_reasons: bool = False,
) -> tuple[list[dict[str, Any]], dict[str, list[tuple[str, str]]]]:
    """Return (ordered dispatchable jobs, blockers keyed by job id)."""
    index = {job["id"]: job for job in jobs}
    in_flight = in_flight_jobs(jobs, state, stale_minutes)
    blocked: dict[str, list[tuple[str, str]]] = {}
    ready: list[dict[str, Any]] = []

    for job in sorted(jobs, key=lambda j: (j["priority"], j["rigor"] != "deep", j["id"])):
        entry = state["jobs"].get(job["id"], {})
        if entry.get("status") in {"done", "failed", "abandoned", "quarantined"}:
            continue
        if entry.get("status") == "claimed":
            continue
        if pillar and job["pillar"] != pillar:
            continue
        if origin and job["origin"] != origin:
            continue
        if max_priority is not None and job["priority"] > max_priority:
            continue
        blockers, _ = preflight(
            job,
            index=index,
            state=state,
            in_flight=in_flight,
            dirty=dirty,
            allow_wip=allow_wip,
        )
        if job.get("requires_human") and allow_human:
            blockers = [b for b in blockers if not b.startswith("requires explicit human")]
        if blockers:
            if with_reasons:
                blocked[job["id"]] = [(job["title"], b) for b in blockers]
            continue
        ready.append(job)
        in_flight.append(job)  # reserve so the next ready job cannot collide with it
    return ready, blocked


PREFLIGHT_BLOCK = (
    "## PRE-FLIGHT — doubt the job first (do not skip, do not shorten)",
    "",
    "1. **Restate the intent in one sentence of your own words.** If you cannot, fail the job.",
    "2. **Attack five assumptions.** Write them down, then falsify each by grepping or",
    "reading the repo — not by recalling. The job may already be done, differently, or wrong.",
    "3. **Check the claim.** List the files under your ownership and confirm the gap is",
    "real (`git status`, `rg`). If the work is already present, fail the job with the proof.",
    "4. **Confirm you are not stepping on anyone.** The dispatcher blocked collisions, but",
    "confirm with `git status` before you edit.",
    "5. **Capture the baseline first**: run the relevant tests and record the exact command",
    "and output. Pre-existing failures are not yours — but they are yours to report.",
    "6. **Write the rollback line**: one command that undoes your change. If there is none,",
    "the change is too big — split it.",
)

VERIFY_TAIL = (
    "At least one executable kind and one adversarial kind are mandatory: a test you wrote",
    "passing is not adversarial, and a careful re-read is not executable.",
    "Duplicate kinds are refused. Repetition is not verification — the third identical run",
    "has never caught what the first missed. Make each check a *different* attack:",
    "- `adversarial-probe`: feed empty, huge, NaN, duplicated, and out-of-order inputs.",
    "- `boundary-input`: the exact edge, the value just inside and just outside it.",
    "- `wrong-cwd`: run the tool the way a newcomer would, from the wrong directory.",
    "- `re-run-flake`: run twice; identical results or you have a bug you have not found yet.",
)

FALSIFY_BLOCK = (
    "",
    "## FALSIFY — a different agent must try to break this",
    "Before you finish, hand the diff to another agent (or a fresh subagent) whose only",
    "instruction is to falsify it: delete a fixture, flip a boolean, break an assumption, and",
    "report where the work is thin. Self-review reuses your own blind spot.",
)

FINISH_TAIL = (
    "```",
    'State residual uncertainty explicitly. "Looks fine" is not evidence; unpasted commands',
    "are not evidence.",
    "**The queue grows or it dies**: a finished job must file at least one successor. If there",
    f'is genuinely nothing left, pass `--no-follow-up "<{MIN_FOLLOW_UP_REASON}+ chars>"`.',
    "",
    "## Hard limits (from docs/agent-ops.md) — asking is always cheaper than crossing",
)


def render_brief(
    job: dict[str, Any],
    *,
    corpus: dict[str, Any],
    warnings: list[str],
    agent: str,
    dispatch_seconds: int,
    format: str,
) -> str:
    if format == "json":
        return json.dumps(
            {
                "job": job,
                "warnings": warnings,
                "guardrails": corpus.get("guardrails", []),
                "verify_kinds": corpus.get("protocol", {}).get("verify_kinds", []),
                "claimed_by": agent,
                "claimed_at": now_iso(),
                "dispatch_seconds": dispatch_seconds,
            },
            indent=2,
            sort_keys=True,
        )

    kinds = corpus.get("protocol", {}).get("verify_kinds", [])
    lines = [
        f"# HERMES JOB {job['id']}  ·  claimed by {agent}",
        "",
        f"**{job['title']}**",
        "",
        f"- pillar: `{job['pillar']}` · priority P{job['priority']} · rigor {job['rigor']} · "
        f"~{job['estimate_minutes']} min · origin {job['origin']}",
        f"- you own (and only touch): {', '.join(f'`{o}`' for o in job['owns'])}",
    ]
    if dispatch_seconds > 0:
        lines.append(
            f"- dispatch budget: {dispatch_seconds}s. If you cannot reach first evidence in "
            "that time, fail the job with what stopped you instead of starting blind."
        )
    lines += [
        "",
        "## Intent",
        job["intent"],
        "",
        "## Acceptance — every line must be shown, not asserted",
    ]
    lines += [f"- [ ] {a}" for a in job["acceptance"]]
    if job.get("depends_on"):
        lines += ["", f"Depends on (must already be done): {', '.join(job['depends_on'])}"]

    lines += ["", *PREFLIGHT_BLOCK]
    if warnings:
        lines += ["", "**Dispatcher warnings — resolve these before writing code:**"]
        lines += [f"- {w}" for w in warnings]

    budget = job["anxiety"]["budget"]
    must = job["anxiety"].get("must_include") or []
    lines += [
        "",
        f"## VERIFY — {budget} *distinct* kinds, no repeats",
        f"Allowed kinds: {', '.join(kinds)}.",
        *VERIFY_TAIL,
        f"Record each one as it happens: `python3 hub/scripts/hermes_queue.py verify "
        f'{job["id"]} --kind <kind> --note "<command + result>"`',
    ]
    if must:
        lines.append(f"This job additionally requires: {', '.join(must)}.")
    lines += [
        *FALSIFY_BLOCK,
        "",
        "## Evidence and finish",
        "```bash",
        f"python3 hub/scripts/hermes_queue.py finish {job['id']} \\",
        '  --evidence "commands run + observed output + residual uncertainty" \\',
        '  --file-title "the next job this one exposed" \\',
        '  --file-owns "<path you now own>" --file-intent "<why>" --file-acceptance "<check>"',
        *FINISH_TAIL,
    ]
    lines += [f"- {g}" for g in corpus.get("guardrails", [])]
    return "\n".join(lines)


# --------------------------------------------------------------------------
# commands
# --------------------------------------------------------------------------


def cmd_plan(args: argparse.Namespace) -> int:
    corpus = load_corpus()
    jobs = expand(corpus)
    state = load_state()
    dirty = dirty_paths()
    ready, _blocked = select(jobs, state, dirty=dirty, with_reasons=False)

    counts: dict[str, int] = {}
    for job in jobs:
        status = state["jobs"].get(job["id"], {}).get("status", "open")
        counts[status] = counts.get(status, 0) + 1

    open_jobs = [j for j in jobs if state["jobs"].get(j["id"], {}).get("status", "open") == "open"]
    max_parallel = len(ready)

    by_pillar: dict[str, int] = {}
    for job in open_jobs:
        by_pillar[job["pillar"]] = by_pillar.get(job["pillar"], 0) + 1

    blocked_reasons: dict[str, int] = {}
    probe_blocked: list[str] = []
    for job in open_jobs:
        blockers, _ = preflight(
            job,
            index={j["id"]: j for j in jobs},
            state=state,
            in_flight=[],
            dirty=dirty,
        )
        for b in blockers:
            key = b.split(":")[0].split(" ")[0]
            blocked_reasons[key] = blocked_reasons.get(key, 0) + 1
            if key == "probe":
                probe_blocked.append(job["id"])

    raw_minutes = sum(j["estimate_minutes"] for j in open_jobs)
    taxed_minutes = sum(job_cost(j) for j in open_jobs)
    small, _small_placed, _ = simulate_makespan(open_jobs, max(max_parallel, 1))
    fleet, fleet_placed, fleet_stuck = simulate_makespan(open_jobs, args.agents)
    naive_1000 = (taxed_minutes / max(args.agents, 1)) / 60.0

    print(
        f"corpus      {len(jobs)} jobs  ({counts.get('open', 0)} open, "
        f"{counts.get('claimed', 0)} claimed, {counts.get('done', 0)} done, "
        f"{counts.get('failed', 0)} failed)"
    )
    print(f"filed       {len(load_filed_jobs())} successor jobs filed by workers")
    print(f"dispatchable now  {max_parallel}  (effective parallelism ceiling from file ownership)")
    print(
        f"blocked     {sum(blocked_reasons.values())} reason-instances: "
        + (
            ", ".join(f"{k}={v}" for k, v in sorted(blocked_reasons.items(), key=lambda kv: -kv[1]))
            or "none"
        )
    )
    if probe_blocked:
        print(
            f"probe-blocked  {', '.join(sorted(probe_blocked))} — the dispatcher could not find"
            " the code these jobs target, so it is refusing to spend an agent on them"
        )
    print(f"uncommitted paths the dispatcher is routing around: {len(dirty)}")
    print(
        f"work left   {raw_minutes} min of edits "
        f"({raw_minutes / 60:.1f} h) · {taxed_minutes:.0f} min with the verification tax "
        f"({taxed_minutes / 60:.1f} h)"
    )
    print(
        f"wall clock  {small / 60:.1f} h with {max_parallel} non-conflicting workers · "
        f"{fleet / 60:.1f} h with {args.agents} agents (ownership caps real parallelism)"
    )
    if fleet_stuck:
        stuck_ids = ", ".join(fleet_stuck[:5])
        print(f"            {len(fleet_stuck)} unreachable in simulation: {stuck_ids}")
    print(
        f"            {fleet_placed} of {len(open_jobs)} open jobs placed · "
        f"{naive_1000:.1f} h if verification were free and conflicts did not exist, which they do"
    )
    print()
    print("top pillars:")
    for pillar, count in sorted(by_pillar.items(), key=lambda kv: -kv[1])[:12]:
        print(f"  {pillar:<14} {count}")
    print()
    print(
        "The queue only lasts the night if finished jobs file successors. "
        "`plan` after a few hours should show `filed` growing, not just `done`."
    )
    return 0


def cmd_doctor(args: argparse.Namespace) -> int:
    problems: list[str] = []
    try:
        corpus = load_corpus()
        jobs = expand(corpus)
    except CorpusError as exc:
        print(f"FAIL: {exc}")
        return 7

    proto = corpus.get("protocol", {})
    kinds = set(proto.get("verify_kinds", []))
    index = {job["id"]: job for job in jobs}

    for job in jobs:
        if not job["owns"]:
            problems.append(f"{job['id']}: claims no files (cannot be scheduled safely)")
        if not job.get("intent"):
            problems.append(f"{job['id']}: no intent")
        if not job.get("acceptance"):
            problems.append(f"{job['id']}: no acceptance criteria")
        if job["priority"] not in (0, 1, 2, 3):
            problems.append(f"{job['id']}: priority {job['priority']} outside 0..3")
        if job["rigor"] not in {"light", "normal", "deep"}:
            problems.append(f"{job['id']}: rigor {job['rigor']} unknown")
        if job["anxiety"]["budget"] < 2:
            problems.append(f"{job['id']}: anxiety budget below 2 — verification would be theatre")
        unknown = set(job["anxiety"].get("must_include") or []) - kinds
        if unknown:
            problems.append(f"{job['id']}: must_include has unknown kinds {sorted(unknown)}")
        for dep in job["depends_on"]:
            if dep not in index:
                problems.append(f"{job['id']}: dependency {dep} does not exist")
        for own in job["owns"]:
            if own.endswith("/") or ".." in own:
                problems.append(f"{job['id']}: suspicious ownership pattern {own!r}")
        probe = job.get("probe")
        if probe is not None:
            if not (probe.get("symbol") or probe.get("text")):
                problems.append(f"{job['id']}: probe has neither symbol nor text")
            if probe.get("expect", "present") not in {"present", "absent"}:
                problems.append(f"{job['id']}: probe expect must be present or absent")

    # dependency cycles
    def visit(node: str, path: list[str], seen: set[str]) -> None:
        if node in path:
            problems.append(f"dependency cycle: {' -> '.join(path + [node])}")
            return
        if node in seen or node not in index:
            return
        seen.add(node)
        for dep in index[node]["depends_on"]:
            visit(dep, path + [node], seen)

    for job_id in index:
        visit(job_id, [], set())

    # simultaneous-claim collisions: every job must be dispatchable eventually
    from collections import defaultdict

    claim_groups: dict[str, list[str]] = defaultdict(list)
    for job in jobs:
        for own in job["owns"]:
            claim_groups[norm_pattern(own)].append(job["id"])
    overlaps: list[tuple[str, str]] = []
    keys = sorted(claim_groups)
    for i, a in enumerate(keys):
        for b in keys[i + 1 :]:
            if owns_overlap(a, b):
                overlaps.append((a, b))
    serialized = sum(len(claim_groups[a]) * len(claim_groups[b]) for a, b in overlaps)

    print(f"corpus: {len(jobs)} jobs, {len(claim_groups)} distinct claim roots")
    print(
        f"ownership overlaps that force serialisation: {len(overlaps)} pairs "
        f"({serialized} job-pair orderings)"
    )
    for a, b in overlaps[:10]:
        print(f"  {a}  <->  {b}  ({len(claim_groups[a])} × {len(claim_groups[b])} jobs)")
    human = [j["id"] for j in jobs if j["requires_human"]]
    print(f"requires_human (never auto-dispatched): {len(human)}")
    for job_id in human[:8]:
        print(f"  {job_id}")

    if problems:
        print(f"\n{len(problems)} PROBLEM(S):")
        for problem in problems[:40]:
            print(f"  - {problem}")
        return 7
    print(
        "\nOK: corpus is internally consistent. The doubt is now the dispatcher's job, not yours."
    )
    return 0


def cmd_next(args: argparse.Namespace) -> int:
    corpus = load_corpus()
    jobs = expand(corpus)
    state = load_state()
    dirty = dirty_paths()
    index = {job["id"]: job for job in jobs}
    agent = agent_id(args.agent)

    ready, blocked = select(
        jobs,
        state,
        dirty=dirty,
        pillar=args.pillar,
        origin=args.origin,
        max_priority=args.max_priority,
        allow_wip=args.allow_wip,
        allow_human=args.allow_human,
        stale_minutes=args.stale_minutes,
        with_reasons=args.explain,
    )
    if not ready:
        print("nothing dispatchable. Reasons:", file=sys.stderr)
        if blocked:
            for job_id, reasons in list(blocked.items())[:12]:
                print(f"  {job_id}: {reasons[0][1]}", file=sys.stderr)
        else:
            print(
                "  the queue is drained or fully claimed — file successors, or widen filters",
                file=sys.stderr,
            )
        return 2

    batch = ready[: args.count]
    for position, job in enumerate(batch):
        blockers, warnings = preflight(
            job,
            index=index,
            state=state,
            in_flight=in_flight_jobs(jobs, state, args.stale_minutes),
            dirty=dirty,
            allow_wip=args.allow_wip,
        )
        blockers = [
            b for b in blockers if not (args.allow_human and b.startswith("requires explicit"))
        ]
        if blockers:
            print(
                f"skipping {job['id']} (blocked between select and dispatch): {blockers}",
                file=sys.stderr,
            )
            continue
        if not args.dry_run:
            with lock():
                fresh = load_state()
                entry = entry_for(fresh, job["id"])
                entry.update(
                    {
                        "status": "claimed",
                        "agent": agent,
                        "claimed_at": now_iso(),
                        "attempts": entry.get("attempts", 0) + 1,
                        "intent": job["intent"][:200],
                    }
                )
                save_state(fresh)
        print(
            render_brief(
                job,
                corpus=corpus,
                warnings=warnings,
                agent=agent,
                dispatch_seconds=args.dispatch_seconds,
                format=args.format,
            )
        )
        if args.format != "json" and position != len(batch) - 1:
            print("\n" + "=" * 78 + "\n")
    return 0


def cmd_verify(args: argparse.Namespace) -> int:
    corpus = load_corpus()
    jobs = {job["id"]: job for job in expand(corpus)}
    kinds = set(corpus.get("protocol", {}).get("verify_kinds", []))
    agent = agent_id(args.agent)

    if args.job_id not in jobs:
        print(f"unknown job id: {args.job_id}", file=sys.stderr)
        return 7
    if args.kind not in kinds:
        print(
            f"unknown verify kind {args.kind!r}; allowed: {', '.join(sorted(kinds))}",
            file=sys.stderr,
        )
        return 7
    if len(args.note or "") < 8:
        print("a verification needs a note with the command and what it showed", file=sys.stderr)
        return 7

    job = jobs[args.job_id]
    with lock():
        state = load_state()
        entry = entry_for(state, args.job_id)
        used = {v["kind"] for v in entry.get("verifications", [])}
        if args.kind in used:
            print(
                f"REFUSED: {args.kind} already recorded for {args.job_id}.\n"
                "Repetition is not verification. Attack the work a different way "
                f"(unused kinds: {', '.join(sorted(kinds - used))}).",
                file=sys.stderr,
            )
            return 4
        entry.setdefault("verifications", []).append(
            {"kind": args.kind, "note": args.note, "at": now_iso(), "agent": agent}
        )
        entry["status"] = entry.get("status", "open")
        save_state(state)
        used = {v["kind"] for v in entry["verifications"]}

    budget = job["anxiety"]["budget"]
    remaining = sorted(kinds - used)
    print(f"{args.job_id}: {len(used)}/{budget} distinct kinds — [{', '.join(sorted(used))}]")
    if len(used) < budget:
        print(f"still owed {budget - len(used)}; unused options: {', '.join(remaining[:6])}")
    if not used & EXECUTABLE_KINDS:
        print("WARNING: no executable check yet — a careful read is not a test")
    if not used & ADVERSARIAL_KINDS:
        print("WARNING: no adversarial check yet — nothing has tried to break this")
    return 0


def cmd_finish(args: argparse.Namespace) -> int:
    corpus = load_corpus()
    jobs = {job["id"]: job for job in expand(corpus)}
    agent = agent_id(args.agent)
    if args.job_id not in jobs:
        print(f"unknown job id: {args.job_id}", file=sys.stderr)
        return 7
    job = jobs[args.job_id]

    min_chars = corpus.get("protocol", {}).get("min_evidence_chars", 20)
    if len(args.evidence or "") < min_chars:
        print(
            f"REFUSED: evidence must be at least {min_chars} characters of real command output "
            "and residual uncertainty (docs/agent-jobs/ANXIETY-PROTOCOL.md).",
            file=sys.stderr,
        )
        return 3

    with lock():
        state = load_state()
        entry = entry_for(state, args.job_id)
        used = {v["kind"] for v in entry.get("verifications", [])}
        budget = job["anxiety"]["budget"]
        must = set(job["anxiety"].get("must_include") or [])

        missing: list[str] = []
        if len(used) < budget:
            missing.append(f"{budget - len(used)} more distinct verification kind(s)")
        if not used & EXECUTABLE_KINDS:
            missing.append(
                "at least one executable kind (unit-test/typecheck/lint/wrong-cwd/re-run-flake)"
            )
        if not used & ADVERSARIAL_KINDS:
            missing.append(
                "at least one adversarial kind (adversarial-probe/boundary-input/"
                "security-check/manual-trace/read-back)"
            )
        if must - used:
            missing.append(f"required kinds {sorted(must - used)}")

        if missing:
            print("REFUSED — the anxiety gate is not satisfied:", file=sys.stderr)
            for item in missing:
                print(f"  - {item}", file=sys.stderr)
            print(
                f"\nRecord them with: python3 hub/scripts/hermes_queue.py verify {args.job_id} "
                '--kind <kind> --note "<command + result>"',
                file=sys.stderr,
            )
            return 3

        unknown = [sid for sid in (args.filed_job or []) if sid not in jobs]
        if unknown:
            print(f"REFUSED: --filed-job refers to unknown job id(s) {unknown}", file=sys.stderr)
            return 5
        successors = list(args.filed_job or [])
        if args.file_title:
            successors.append(args.file_title)
        if not successors and not args.no_follow_up:
            print(
                "REFUSED: a finished job must file at least one successor so the queue keeps "
                "feeding the fleet (--file-title/--file-owns/--file-intent/--file-acceptance), or "
                f'pass --no-follow-up "<{MIN_FOLLOW_UP_REASON}+ chars>" saying why there is '
                "genuinely nothing left here.",
                file=sys.stderr,
            )
            return 5
        if args.no_follow_up and len(args.no_follow_up) < MIN_FOLLOW_UP_REASON:
            print(
                f"REFUSED: --no-follow-up needs {MIN_FOLLOW_UP_REASON}+ characters of reason.",
                file=sys.stderr,
            )
            return 5

        entry.update(
            {
                "status": "done",
                "agent": agent,
                "finished_at": now_iso(),
                "evidence": args.evidence,
                "residual_risk": args.residual_risk,
                "falsified_by": args.falsified_by,
            }
        )
        if args.no_follow_up:
            entry["no_follow_up_reason"] = args.no_follow_up
        state["jobs"][args.job_id] = entry
        save_state(state)

    if args.file_title:
        seed_id = (
            args.filed_id or re.sub(r"[^a-z0-9]+", "-", args.file_title.lower()).strip("-")[:48]
        )
        filed = {
            "id": f"x-{seed_id}",
            "title": args.file_title,
            "pillar": args.file_pillar or job["pillar"],
            "priority": args.file_priority
            if args.file_priority is not None
            else min(job["priority"] + 1, 3),
            "rigor": args.file_rigor or "normal",
            "estimate_minutes": args.file_minutes or 45,
            "owns": args.file_owns or [],
            "intent": args.file_intent or args.file_title,
            "acceptance": args.file_acceptance or ["The change has a test or an executable check."],
            "depends_on": [],
            "requires_human": bool(args.file_requires_human),
            "origin": "filed",
        }
        if not filed["owns"]:
            print(
                "WARNING: successor filed without --file-owns; it cannot be scheduled "
                "until it claims files.",
                file=sys.stderr,
            )
        save_filed_job(filed)
        print(f"filed successor {filed['id']}: {filed['title']}")

    print(
        f"{args.job_id} done. {len(used)} distinct verifications, evidence recorded. "
        "Add one line to docs/agent-ops.md if you paid for a lesson tonight."
    )
    if not args.falsified_by:
        print("NOTE: no --falsified-by agent recorded. Unfalsified work is unfinished work.")
    return 0


def cmd_fail(args: argparse.Namespace) -> int:
    agent = agent_id(args.agent)
    corpus = load_corpus()
    jobs = {job["id"]: job for job in expand(corpus)}
    if args.job_id not in jobs:
        print(f"unknown job id: {args.job_id}", file=sys.stderr)
        return 7
    if len(args.reason or "") < 8:
        print("a failure needs a reason that the next agent can act on", file=sys.stderr)
        return 7
    max_attempts = corpus.get("protocol", {}).get("max_attempts", 3)
    with lock():
        state = load_state()
        entry = entry_for(state, args.job_id)
        attempts = entry.get("attempts", 0)
        if attempts >= max_attempts:
            entry["status"] = "quarantined"
        elif args.abandon:
            entry["status"] = "abandoned"
        else:
            entry["status"] = "open"
        entry.update(
            {
                "agent": agent,
                "failed_at": now_iso(),
                "failure_reason": args.reason,
                "verifications": entry.get("verifications", []),
            }
        )
        state["jobs"][args.job_id] = entry
        state["lessons"].append(
            {"at": now_iso(), "job": args.job_id, "agent": agent, "lesson": args.reason}
        )
        save_state(state)
    print(
        f"{args.job_id} -> {entry['status']} after {attempts} attempt(s) "
        f"(quarantine threshold {max_attempts})."
    )
    print("Lesson recorded. A lesson not written into docs/agent-ops.md gets paid for twice.")
    return 0


def cmd_release(args: argparse.Namespace) -> int:
    with lock():
        state = load_state()
        released: list[str] = []
        for job_id, entry in state["jobs"].items():
            if entry.get("status") != "claimed":
                continue
            age = age_minutes(entry.get("claimed_at"))
            if args.stale and (age is None or age > args.stale_minutes):
                entry["status"] = "open"
                entry["released_at"] = now_iso()
                released.append(
                    f"{job_id} (held {age:.0f}m by {entry.get('agent')})" if age else job_id
                )
            elif args.job_id and job_id == args.job_id:
                entry["status"] = "open"
                entry["released_at"] = now_iso()
                released.append(job_id)
        save_state(state)
    print(
        f"released {len(released)} claim(s)" + (": " + ", ".join(released[:10]) if released else "")
    )
    return 0


def cmd_status(args: argparse.Namespace) -> int:
    jobs = expand(load_corpus())
    state = load_state()
    now = datetime.now(UTC)
    rows = []
    for job in jobs:
        entry = state["jobs"].get(job["id"])
        if not entry:
            continue
        rows.append(
            (
                job["id"],
                entry.get("status", "open"),
                entry.get("agent", "-"),
                entry.get("claimed_at") or entry.get("finished_at") or "-",
                len(entry.get("verifications", [])),
                job["anxiety"]["budget"],
                job["estimate_minutes"],
            )
        )
    rows.sort(key=lambda r: (r[1] != "claimed", r[3]))
    print(f"{'job':<34} {'status':<12} {'agent':<18} {'verifs':>6} {'budget':>6} stamp")
    for job_id, status, agent, stamp, verifs, budget, _estimate in rows[:60]:
        print(f"{job_id:<34} {status:<12} {agent:<18} {verifs:>6} {budget:>6} {stamp}")
    stale = [r for r in rows if r[1] == "claimed" and (age_minutes(r[3]) or 0) > args.stale_minutes]
    print(
        f"\n{len(rows)} tracked jobs · {len(stale)} stale claims "
        f"(release with `release --stale`) · now {now.isoformat()}"
    )
    return 0


def cmd_file(args: argparse.Namespace) -> int:
    if not args.title or not args.owns or not args.intent or not args.acceptance:
        print(
            "file requires --title, --owns, --intent and at least one --acceptance", file=sys.stderr
        )
        return 7
    seed_id = args.id or re.sub(r"[^a-z0-9]+", "-", args.title.lower()).strip("-")[:48]
    job = {
        "id": f"x-{seed_id}",
        "title": args.title,
        "pillar": args.pillar or "general",
        "priority": args.priority if args.priority is not None else 2,
        "rigor": args.rigor,
        "estimate_minutes": args.minutes,
        "owns": args.owns,
        "intent": args.intent,
        "acceptance": args.acceptance,
        "depends_on": args.depends_on or [],
        "requires_human": bool(args.requires_human),
        "origin": "filed",
    }
    existing = {j["id"] for j in load_filed_jobs()}
    if job["id"] in existing:
        print(f"{job['id']} already filed", file=sys.stderr)
        return 7
    save_filed_job(job)
    print(f"filed {job['id']}: {job['title']}")
    return 0


def cmd_show(args: argparse.Namespace) -> int:
    corpus = load_corpus()
    jobs = {job["id"]: job for job in expand(corpus)}
    job = jobs.get(args.job_id)
    if not job:
        print(f"unknown job id: {args.job_id}", file=sys.stderr)
        return 7
    print(
        render_brief(
            job, corpus=corpus, warnings=[], agent="(none)", dispatch_seconds=0, format=args.format
        )
    )
    return 0


# --------------------------------------------------------------------------
# CLI
# --------------------------------------------------------------------------


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="hermes_queue",
        description="Night-shift job dispatcher for the hermes agent fleet.",
    )
    sub = parser.add_subparsers(dest="command", required=True)

    def add_common(p: argparse.ArgumentParser) -> None:
        p.add_argument(
            "--agent", default=None, help="agent identity (defaults to $HERMES_AGENT or host-pid)"
        )
        p.add_argument("--format", choices=("md", "json"), default="md")

    p_plan = sub.add_parser("plan", help="queue depth, blockers, and honest wall-clock math")
    add_common(p_plan)
    p_plan.add_argument(
        "--agents", type=int, default=1000, help="fleet size to simulate (default 1000)"
    )
    p_plan.set_defaults(func=cmd_plan)

    p_doc = sub.add_parser("doctor", help="validate the corpus before trusting it")
    p_doc.set_defaults(func=cmd_doctor)

    p_next = sub.add_parser("next", help="claim and print the next dispatchable job(s)")
    add_common(p_next)
    p_next.add_argument("--count", type=int, default=1)
    p_next.add_argument("--pillar", default=None)
    p_next.add_argument("--origin", choices=("family", "delight", "seed", "filed"), default=None)
    p_next.add_argument("--max-priority", type=int, default=None)
    p_next.add_argument("--dry-run", action="store_true", help="print without claiming")
    p_next.add_argument(
        "--allow-wip", action="store_true", help="allow editing files with uncommitted changes"
    )
    p_next.add_argument(
        "--allow-human",
        action="store_true",
        help="allow requires_human jobs (you still own the decision)",
    )
    p_next.add_argument("--stale-minutes", type=int, default=DEFAULT_STALE_MINUTES)
    p_next.add_argument(
        "--dispatch-seconds", type=int, default=180, help="time budget stated in the brief"
    )
    p_next.add_argument("--explain", action="store_true", help="print why blocked jobs are blocked")
    p_next.set_defaults(func=cmd_next)

    p_verify = sub.add_parser("verify", help="record a distinct verification (duplicates refused)")
    p_verify.add_argument("job_id")
    p_verify.add_argument("--kind", required=True)
    p_verify.add_argument("--note", required=True)
    add_common(p_verify)
    p_verify.set_defaults(func=cmd_verify)

    p_finish = sub.add_parser(
        "finish", help="close a job through the anxiety gate and file a successor"
    )
    p_finish.add_argument("job_id")
    add_common(p_finish)
    p_finish.add_argument("--evidence", required=True)
    p_finish.add_argument("--residual-risk", default=None)
    p_finish.add_argument("--falsified-by", default=None)
    p_finish.add_argument("--filed-job", action="append", default=[])
    p_finish.add_argument("--no-follow-up", default=None)
    p_finish.add_argument("--file-title", default=None)
    p_finish.add_argument("--file-owns", action="append", default=[])
    p_finish.add_argument("--file-intent", default=None)
    p_finish.add_argument("--file-acceptance", action="append", default=[])
    p_finish.add_argument("--file-pillar", default=None)
    p_finish.add_argument("--file-priority", type=int, default=None)
    p_finish.add_argument("--file-rigor", choices=("light", "normal", "deep"), default=None)
    p_finish.add_argument("--file-minutes", type=int, default=None)
    p_finish.add_argument("--file-requires-human", action="store_true")
    p_finish.add_argument("--filed-id", default=None)
    p_finish.set_defaults(func=cmd_finish)

    p_fail = sub.add_parser("fail", help="release a job back to the queue with a lesson")
    p_fail.add_argument("job_id")
    p_fail.add_argument("--reason", required=True)
    p_fail.add_argument(
        "--abandon", action="store_true", help="do not requeue; the job is not worth doing"
    )
    add_common(p_fail)
    p_fail.set_defaults(func=cmd_fail)

    p_release = sub.add_parser("release", help="drop a claim (yours or a stale one)")
    p_release.add_argument("job_id", nargs="?")
    p_release.add_argument("--stale", action="store_true")
    p_release.add_argument("--stale-minutes", type=int, default=DEFAULT_STALE_MINUTES)
    p_release.set_defaults(func=cmd_release)

    p_status = sub.add_parser("status", help="what is claimed, verified, and stale")
    p_status.add_argument("--stale-minutes", type=int, default=DEFAULT_STALE_MINUTES)
    p_status.set_defaults(func=cmd_status)

    p_file = sub.add_parser("file", help="file a new job discovered while working")
    p_file.add_argument("--title", required=True)
    p_file.add_argument("--owns", action="append", default=[])
    p_file.add_argument("--intent", required=True)
    p_file.add_argument("--acceptance", action="append", default=[])
    p_file.add_argument("--pillar", default=None)
    p_file.add_argument("--priority", type=int, default=None)
    p_file.add_argument("--rigor", choices=("light", "normal", "deep"), default="normal")
    p_file.add_argument("--minutes", type=int, default=45)
    p_file.add_argument("--depends-on", action="append", default=[])
    p_file.add_argument("--requires-human", action="store_true")
    p_file.add_argument("--id", default=None)
    p_file.set_defaults(func=cmd_file)

    p_show = sub.add_parser("show", help="print a job brief without claiming it")
    p_show.add_argument("job_id")
    add_common(p_show)
    p_show.set_defaults(func=cmd_show)

    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    try:
        return int(args.func(args))
    except CorpusError as exc:
        print(f"corpus error: {exc}", file=sys.stderr)
        return 7


if __name__ == "__main__":
    raise SystemExit(main())
