"""Unit tests for ``scripts/hermes_queue.py``.

The dispatcher's whole job is to doubt work before it is assigned and to refuse
unverified work at the end. These tests pin the doubts: collision blocking, WIP
blocking, the dependency gate, the duplicate-verification refusal, the evidence
and successor requirements, and the scheduling math that tells the truth about
how many agents actually help.

Every test runs against a small fixture corpus in ``tmp_path`` so the real
corpus can be edited without breaking the suite.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import pytest

from scripts import hermes_queue as hq

REAL_CORPUS = hq.CORPUS_PATH


def fixture_corpus() -> dict[str, Any]:
    return {
        "version": 1,
        "protocol": {
            "verify_kinds": [
                "read-back",
                "unit-test",
                "typecheck",
                "adversarial-probe",
                "boundary-input",
            ],
            "default_budget": 3,
            "deep_budget": 4,
            "min_evidence_chars": 20,
        },
        "guardrails": ["no global installs", "no git push"],
        "surfaces": [
            {"name": "tasks", "dir": "web/components/task", "alt": "web/lib/tasks", "lib": "tasks"},
            {"name": "habits", "dir": "web/app/(app)/habits"},
        ],
        "hub_surfaces": [],
        "families": [
            {
                "id": "empty-states",
                "title": "{surface}: states",
                "pillar": "{surface}",
                "priority": 2,
                "rigor": "normal",
                "estimate_minutes": 20,
                "owns": ["{dir}/**"],
                "intent": "states for {surface}",
                "acceptance": ["all three states render"],
            },
            {
                "id": "deriver-edges",
                "title": "{surface}: edges",
                "pillar": "{surface}",
                "priority": 1,
                "rigor": "deep",
                "needs": ["alt"],
                "estimate_minutes": 30,
                "owns": ["{alt}/**"],
                "intent": "boundaries for {surface}",
                "acceptance": ["nan does not throw"],
            },
        ],
        "delight": [
            {
                "id": "one-thing",
                "title": "One-thing mode",
                "surface": "tasks",
                "priority": 1,
                "rigor": "normal",
                "estimate_minutes": 40,
                "owns": ["web/components/task/one-thing/**"],
                "intent": "single task view",
                "acceptance": ["exit restores state"],
            },
            {
                "id": "share-link",
                "title": "Share link",
                "surface": "tasks",
                "priority": 2,
                "rigor": "deep",
                "estimate_minutes": 50,
                "requires_human": True,
                "owns": ["web/components/task/share/**"],
                "intent": "read-only link",
                "acceptance": ["no write path"],
            },
        ],
        "seeds": [
            {
                "id": "seed-a",
                "title": "Seed A",
                "pillar": "tasks",
                "priority": 0,
                "rigor": "deep",
                "estimate_minutes": 60,
                "owns": ["web/lib/tasks/derive-focus.ts"],
                "intent": "focus derivation",
                "acceptance": ["deterministic"],
            },
            {
                "id": "seed-b",
                "title": "Seed B",
                "pillar": "tasks",
                "priority": 0,
                "rigor": "normal",
                "estimate_minutes": 45,
                "depends_on": ["s-seed-a"],
                "owns": ["web/lib/tasks/derive-priority.ts"],
                "intent": "priority derivation",
                "acceptance": ["deterministic"],
            },
        ],
    }


@pytest.fixture()
def isolated(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> dict[str, Any]:
    """Point every path at tmp_path and install the fixture corpus."""
    corpus_path = tmp_path / "corpus.json"
    corpus = fixture_corpus()
    corpus_path.write_text(json.dumps(corpus), encoding="utf-8")

    state_dir = tmp_path / ".freebuff" / "agent-jobs"
    monkeypatch.setattr(hq, "REPO_ROOT", tmp_path)
    monkeypatch.setattr(hq, "CORPUS_PATH", corpus_path)
    monkeypatch.setattr(hq, "STATE_DIR", state_dir)
    monkeypatch.setattr(hq, "STATE_PATH", state_dir / "state.json")
    monkeypatch.setattr(hq, "FILED_PATH", state_dir / "filed.json")
    monkeypatch.setattr(hq, "LOCK_PATH", state_dir / "lock")
    return {"corpus": corpus, "root": tmp_path}


# --------------------------------------------------------------------------
# expansion
# --------------------------------------------------------------------------


def test_expand_is_deterministic_and_ids_are_unique(isolated: dict[str, Any]) -> None:
    first = hq.expand(hq.load_corpus())
    second = hq.expand(hq.load_corpus())

    assert [j["id"] for j in first] == [j["id"] for j in second]
    assert len({j["id"] for j in first}) == len(first)


def test_expand_substitutes_tokens_and_skips_families_that_do_not_fit(
    isolated: dict[str, Any],
) -> None:
    jobs = {j["id"]: j for j in hq.expand(hq.load_corpus())}

    assert "f-empty-states-tasks" in jobs
    assert "f-empty-states-habits" in jobs
    # `deriver-edges` needs a lib directory; habits has none, so it is skipped.
    assert "f-deriver-edges-tasks" in jobs
    assert "f-deriver-edges-habits" not in jobs

    tasks_states = jobs["f-empty-states-tasks"]
    assert tasks_states["owns"] == ["web/components/task/**"]
    assert "{surface}" not in tasks_states["title"]
    assert {j["origin"] for j in jobs.values()} == {"family", "delight", "seed"}


def test_every_expanded_job_declares_intent_acceptance_and_claims(
    isolated: dict[str, Any],
) -> None:
    for job in hq.expand(hq.load_corpus()):
        assert job["intent"], job["id"]
        assert job["acceptance"], job["id"]
        assert job["owns"], job["id"]
        assert job["anxiety"]["budget"] >= 2, job["id"]


def test_deep_rigor_gets_the_larger_verification_budget(isolated: dict[str, Any]) -> None:
    jobs = {j["id"]: j for j in hq.expand(hq.load_corpus())}

    assert jobs["f-deriver-edges-tasks"]["anxiety"]["budget"] == 4
    assert jobs["f-empty-states-tasks"]["anxiety"]["budget"] == 3


# --------------------------------------------------------------------------
# ownership
# --------------------------------------------------------------------------


def test_touches_and_overlap_respect_directory_boundaries() -> None:
    assert hq.touches("web/lib/tasks/**", "web/lib/tasks/derive-focus.ts")
    assert hq.touches("web/lib/tasks", "web/lib/tasks/deep/thing.ts")
    assert not hq.touches("web/lib/tasks", "web/lib/tasks-extra/thing.ts")

    assert hq.owns_overlap("web/components/task/**", "web/components/task/one-thing/**")
    assert hq.owns_overlap("web/lib/tasks/**", "web/lib/tasks")
    assert not hq.owns_overlap("web/components/task/**", "web/components/goal/**")


# --------------------------------------------------------------------------
# pre-flight gates
# --------------------------------------------------------------------------


def _job(corpus: dict[str, Any], job_id: str) -> dict[str, Any]:
    return {j["id"]: j for j in hq.expand(corpus)}[job_id]


def test_preflight_blocks_a_job_that_overlaps_uncommitted_work(isolated: dict[str, Any]) -> None:
    job = _job(isolated["corpus"], "f-empty-states-tasks")
    state = hq.load_state()

    blockers, _ = hq.preflight(
        job,
        index={job["id"]: job},
        state=state,
        in_flight=[],
        dirty=["web/components/task/task-card.tsx"],
    )

    assert any(b.startswith("WIP:") for b in blockers)


def test_preflight_allows_wip_overlap_only_when_forced(isolated: dict[str, Any]) -> None:
    job = _job(isolated["corpus"], "f-empty-states-tasks")

    blockers, _ = hq.preflight(
        job,
        index={job["id"]: job},
        state=hq.load_state(),
        in_flight=[],
        dirty=["web/components/task/task-card.tsx"],
        allow_wip=True,
    )

    assert not blockers


def test_preflight_blocks_collisions_and_requires_human_and_dependencies(
    isolated: dict[str, Any],
) -> None:
    corpus = isolated["corpus"]
    jobs = {j["id"]: j for j in hq.expand(corpus)}
    empty_states = jobs["f-empty-states-tasks"]
    one_thing = jobs["d-one-thing"]
    share_link = jobs["d-share-link"]
    seed_b = jobs["s-seed-b"]

    blockers, _ = hq.preflight(
        empty_states,
        index=jobs,
        state=hq.load_state(),
        in_flight=[one_thing],
        dirty=[],
    )
    assert any(b.startswith("collision:") for b in blockers)

    human_blockers, _ = hq.preflight(
        share_link,
        index=jobs,
        state=hq.load_state(),
        in_flight=[],
        dirty=[],
    )
    assert any("human" in b for b in human_blockers)

    dep_blockers, _ = hq.preflight(
        seed_b,
        index=jobs,
        state=hq.load_state(),
        in_flight=[],
        dirty=[],
    )
    assert any(b.startswith("depends on s-seed-a") for b in dep_blockers)


def test_preflight_warns_when_a_job_shares_its_whole_claim(isolated: dict[str, Any]) -> None:
    corpus = isolated["corpus"]
    jobs = {j["id"]: j for j in hq.expand(corpus)}
    original = jobs["f-empty-states-tasks"]
    twin = {**original, "id": "twin", "title": "same claim, different agent"}

    _, warnings = hq.preflight(
        original,
        index={**jobs, "twin": twin},
        state=hq.load_state(),
        in_flight=[],
        dirty=[],
    )

    assert any("shares its whole claim" in w for w in warnings)


def test_probe_blocks_a_job_whose_target_symbol_is_gone(isolated: dict[str, Any]) -> None:
    (isolated["root"] / "web" / "lib" / "projects").mkdir(parents=True, exist_ok=True)
    job = {
        "id": "s-rename",
        "owns": ["web/lib/projects/**"],
        "probe": {"symbol": "PROJECTS_VELOCITY_ANCHOR", "expect": "present"},
    }

    blockers = hq.probe_blockers(job)

    assert len(blockers) == 1
    assert "already closed" in blockers[0]


def test_probe_passes_when_the_symbol_is_really_there(isolated: dict[str, Any]) -> None:
    target = isolated["root"] / "web" / "lib" / "projects"
    target.mkdir(parents=True, exist_ok=True)
    (target / "derive-project-health.ts").write_text(
        "export const PROJECTS_VELOCITY_ANCHOR = 3;\n", encoding="utf-8"
    )
    job = {
        "id": "s-rename",
        "owns": ["web/lib/projects/**"],
        "probe": {"symbol": "PROJECTS_VELOCITY_ANCHOR", "expect": "present"},
    }

    assert hq.probe_blockers(job) == []


def test_probe_ignores_the_job_corpus_and_prose(isolated: dict[str, Any]) -> None:
    # The corpus names every symbol it probes for, and the phase handbook describes
    # work that may be long gone. Neither is evidence that the code exists, so a
    # needle found only there must still count as missing.
    root = isolated["root"]
    for relative in ("hub/scripts/hermes_jobs.json", "docs/PHASE-HANDBOOK.md"):
        target = root / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text("PROJECTS_VELOCITY_ANCHOR\n", encoding="utf-8")

    assert hq.probe_find("PROJECTS_VELOCITY_ANCHOR") == []


def test_probe_absent_expectation_blocks_when_the_work_exists(isolated: dict[str, Any]) -> None:
    target = isolated["root"] / "web" / "app" / "(app)" / "analytics"
    target.mkdir(parents=True, exist_ok=True)
    (target / "page.tsx").write_text("export default function Page() {}\n", encoding="utf-8")
    job = {
        "id": "s-build",
        "owns": ["web/app/(app)/analytics/**"],
        "probe": {"expect": "absent", "text": "Page"},
    }

    blockers = hq.probe_blockers(job)

    assert blockers and "already be done" in blockers[0]
    # Preflight surfaces it as a blocker too, so the job is never dispatched.
    checked, _ = hq.preflight(
        {**job, "intent": "i", "acceptance": ["a"], "anxiety": {"budget": 2}},  # type: ignore[arg-type]
        index={job["id"]: job},  # type: ignore[dict-item]
        state=hq.load_state(),
        in_flight=[],
        dirty=[],
    )
    assert any("probe:" in b for b in checked)


def test_select_never_returns_two_jobs_that_collide(isolated: dict[str, Any]) -> None:
    jobs = hq.expand(hq.load_corpus())
    ready, _ = hq.select(jobs, hq.load_state(), dirty=[])

    for index, job in enumerate(ready):
        for other in ready[index + 1 :]:
            assert not hq.jobs_collide(job, other), (job["id"], other["id"])


def test_select_skips_jobs_blocked_by_wip_and_orders_by_priority(
    isolated: dict[str, Any],
) -> None:
    jobs = hq.expand(hq.load_corpus())
    ready, _ = hq.select(jobs, hq.load_state(), dirty=["web/components/task/task-card.tsx"])

    assert "f-empty-states-tasks" not in {j["id"] for j in ready}
    priorities = [j["priority"] for j in ready]
    assert priorities == sorted(priorities)


# --------------------------------------------------------------------------
# the anxiety gate
# --------------------------------------------------------------------------


def test_verify_refuses_a_repeated_kind(
    isolated: dict[str, Any], capsys: pytest.CaptureFixture[str]
) -> None:
    job_id = "s-seed-a"
    assert (
        hq.main(["verify", job_id, "--kind", "unit-test", "--note", "cd hub && pytest -q -> ok"])
        == 0
    )
    capsys.readouterr()

    assert (
        hq.main(["verify", job_id, "--kind", "unit-test", "--note", "ran it again, still ok"]) == 4
    )
    assert "Repetition is not verification" in capsys.readouterr().err


def test_verify_rejects_unknown_kinds_and_thin_notes(
    isolated: dict[str, Any], capsys: pytest.CaptureFixture[str]
) -> None:
    assert hq.main(["verify", "s-seed-a", "--kind", "vibes", "--note", "felt good"]) == 7
    assert hq.main(["verify", "s-seed-a", "--kind", "unit-test", "--note", "x"]) == 7
    assert hq.main(["verify", "nope", "--kind", "unit-test", "--note", "valid note here"]) == 7
    capsys.readouterr()


def test_finish_refuses_until_the_budget_is_met(
    isolated: dict[str, Any], capsys: pytest.CaptureFixture[str]
) -> None:
    evidence = "cd hub && pytest -q -> 12 passed; residual: no coverage for the empty branch"
    code = hq.main(["finish", "f-empty-states-tasks", "--evidence", evidence])

    assert code == 3
    assert "anxiety gate" in capsys.readouterr().err


def test_finish_refuses_a_successorless_finish(
    isolated: dict[str, Any], capsys: pytest.CaptureFixture[str]
) -> None:
    job_id = "f-empty-states-tasks"
    hq.main(["verify", job_id, "--kind", "unit-test", "--note", "cd web && npx vitest run -> pass"])
    hq.main(["verify", job_id, "--kind", "read-back", "--note", "read the diff as a stranger"])
    hq.main(
        [
            "verify",
            job_id,
            "--kind",
            "adversarial-probe",
            "--note",
            "deleted the fixture, test failed correctly",
        ]
    )
    capsys.readouterr()

    code = hq.main(
        ["finish", job_id, "--evidence", "all three angles recorded; residual: none known"]
    )

    assert code == 5
    assert "successor" in capsys.readouterr().err


def test_finish_records_evidence_and_files_a_successor(
    isolated: dict[str, Any], capsys: pytest.CaptureFixture[str]
) -> None:
    job_id = "f-empty-states-tasks"
    hq.main(["verify", job_id, "--kind", "unit-test", "--note", "cd web && npx vitest run -> pass"])
    hq.main(
        ["verify", job_id, "--kind", "typecheck", "--note", "cd web && npx tsc --noEmit -> clean"]
    )
    hq.main(
        [
            "verify",
            job_id,
            "--kind",
            "adversarial-probe",
            "--note",
            "removed the retry, test went red",
        ]
    )
    capsys.readouterr()

    code = hq.main(
        [
            "finish",
            job_id,
            "--evidence",
            "cd web && npx vitest run -> 9 passed; residual: error copy untested in a browser",
            "--falsified-by",
            "hermes-2",
            "--file-title",
            "Task card: error copy needs a real browser check",
            "--file-owns",
            "web/components/task/error-copy/**",
            "--file-intent",
            "the error copy is only asserted in jsdom",
            "--file-acceptance",
            "a browser run shows the same copy",
        ]
    )
    out = capsys.readouterr().out

    assert code == 0
    assert "filed successor x-task-card-error-copy-needs-a-real-browser-check" in out
    state = hq.load_state()
    assert state["jobs"][job_id]["status"] == "done"
    assert state["jobs"][job_id]["falsified_by"] == "hermes-2"
    filed = hq.load_filed_jobs()
    assert filed and filed[0]["id"].startswith("x-")


def test_finished_dependents_become_dispatchable(isolated: dict[str, Any]) -> None:
    jobs = hq.expand(hq.load_corpus())
    state = hq.load_state()
    state["jobs"]["s-seed-a"] = {"status": "done", "attempts": 1, "verifications": []}

    ready, _ = hq.select(jobs, state, dirty=[])

    assert "s-seed-b" in {j["id"] for j in ready}


def test_fail_requeues_until_the_attempt_budget_is_spent(
    isolated: dict[str, Any], capsys: pytest.CaptureFixture[str]
) -> None:
    job_id = "s-seed-a"

    assert hq.main(["fail", job_id, "--reason", "store unavailable, cannot reproduce"]) == 0
    assert hq.load_state()["jobs"][job_id]["status"] == "open"

    # Third claim that ends in failure: quarantine instead of looping forever.
    state = hq.load_state()
    state["jobs"][job_id] = {"status": "claimed", "attempts": 3, "verifications": []}
    hq.save_state(state)
    assert hq.main(["fail", job_id, "--reason", "same missing endpoint, third time"]) == 0

    state = hq.load_state()
    assert state["jobs"][job_id]["status"] == "quarantined"
    assert state["lessons"][-1]["job"] == job_id
    capsys.readouterr()


# --------------------------------------------------------------------------
# scheduling honesty
# --------------------------------------------------------------------------


def test_job_cost_includes_the_verification_tax(isolated: dict[str, Any]) -> None:
    job = _job(isolated["corpus"], "f-empty-states-tasks")

    assert hq.job_cost(job) == (
        job["estimate_minutes"]
        + job["anxiety"]["budget"] * hq.VERIFY_MINUTES_PER_KIND
        + hq.FALSIFY_PASS_MINUTES
    )


def test_makespan_serialises_conflicting_jobs(isolated: dict[str, Any]) -> None:
    corpus = isolated["corpus"]
    jobs = [j for j in hq.expand(corpus) if j["id"] in {"f-empty-states-tasks", "d-one-thing"}]

    makespan, placed, stuck = hq.simulate_makespan(jobs, agents=1000)

    assert placed == 2
    assert not stuck
    # Both live inside web/components/task, so 1000 agents cannot run them at once.
    assert makespan == pytest.approx(sum(hq.job_cost(j) for j in jobs))


def test_makespan_parallelises_disjoint_claims(isolated: dict[str, Any]) -> None:
    jobs = [
        j
        for j in hq.expand(hq.load_corpus())
        if j["id"] in {"f-empty-states-tasks", "f-empty-states-habits"}
    ]

    makespan, _, _ = hq.simulate_makespan(jobs, agents=2)

    assert makespan == pytest.approx(max(hq.job_cost(j) for j in jobs))


def test_makespan_explains_when_an_extra_agent_buys_nothing(isolated: dict[str, Any]) -> None:
    jobs = [j for j in hq.expand(hq.load_corpus()) if j["id"] == "f-empty-states-tasks"]

    one, _, _ = hq.simulate_makespan(jobs, agents=1)
    many, _, _ = hq.simulate_makespan(jobs, agents=1000)

    assert one == pytest.approx(many)


def test_doctor_reports_a_corpus_problem(
    isolated: dict[str, Any], capsys: pytest.CaptureFixture[str]
) -> None:
    broken = fixture_corpus()
    broken["seeds"][0]["acceptance"] = []
    broken["seeds"][0]["depends_on"] = ["does-not-exist"]
    hq.CORPUS_PATH.write_text(json.dumps(broken), encoding="utf-8")

    assert hq.main(["doctor"]) == 7
    err = capsys.readouterr().out
    assert "no acceptance" in err
    assert "does not exist" in err


def test_doctor_rejects_a_malformed_probe(
    isolated: dict[str, Any], capsys: pytest.CaptureFixture[str]
) -> None:
    broken = fixture_corpus()
    broken["seeds"][0]["probe"] = {"expect": "maybe"}
    hq.CORPUS_PATH.write_text(json.dumps(broken), encoding="utf-8")

    assert hq.main(["doctor"]) == 7
    out = capsys.readouterr().out
    assert "neither symbol nor text" in out
    assert "present or absent" in out


def test_next_reports_nothing_dispatchable_rather_than_lying(
    isolated: dict[str, Any], capsys: pytest.CaptureFixture[str]
) -> None:
    assert hq.main(["next", "--pillar", "nothing-here"]) == 2
    assert "nothing dispatchable" in capsys.readouterr().err


def test_next_claims_the_job_and_prints_the_brief(
    isolated: dict[str, Any], capsys: pytest.CaptureFixture[str]
) -> None:
    assert hq.main(["next", "--agent", "hermes-1", "--pillar", "habits"]) == 0
    out = capsys.readouterr().out

    assert "PRE-FLIGHT" in out
    assert "VERIFY" in out
    assert "no global installs" in out  # guardrails travel with the job
    state = hq.load_state()
    claimed = [e for e in state["jobs"].values() if e.get("status") == "claimed"]
    assert claimed and claimed[0]["agent"] == "hermes-1"


def test_status_and_release_round_trip(
    isolated: dict[str, Any], capsys: pytest.CaptureFixture[str]
) -> None:
    hq.main(["next", "--agent", "hermes-1", "--pillar", "habits"])
    capsys.readouterr()

    assert hq.main(["status"]) == 0
    assert "claimed" in capsys.readouterr().out

    assert hq.main(["release", "--stale", "--stale-minutes=-1"]) == 0
    state = hq.load_state()
    assert not [e for e in state["jobs"].values() if e.get("status") == "claimed"]


# --------------------------------------------------------------------------
# the real corpus itself
# --------------------------------------------------------------------------


def test_real_corpus_passes_doctor(
    capsys: pytest.CaptureFixture[str], monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(hq, "CORPUS_PATH", REAL_CORPUS)
    monkeypatch.setattr(hq, "FILED_PATH", Path("/nonexistent/filed.json"))

    assert hq.main(["doctor"]) == 0
    out = capsys.readouterr().out
    assert "OK: corpus is internally consistent" in out


def test_real_corpus_covers_every_documented_surface(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(hq, "FILED_PATH", Path("/nonexistent/filed.json"))
    corpus = json.loads(REAL_CORPUS.read_text(encoding="utf-8"))
    jobs = hq.expand(corpus)

    assert len(jobs) > 400, "the night shift needs depth to stay fed"
    pillars = {j["pillar"] for j in jobs}
    for surface in corpus["surfaces"]:
        assert surface["name"] in pillars, surface["name"]
