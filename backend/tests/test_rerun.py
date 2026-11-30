"""The rerun of 30 Nov 2026 (the user: "make it available for pro users daily one rerun"; they chose one a day of up to 10
questions): who may start one, once a Tashkent day, and that it is counted on its questions' own pages alone. Nobody is
asked: the rerun replays the latest check's answers, and every row it adds is taken out at the end."""

from __future__ import annotations

import dataclasses
from typing import Any, Callable, List

import pytest
from sqlalchemy import delete, select

from app import cache, projects, rerun
from app.config import settings
from app.db import Answer, Citation, Mention, Project, Run, Slot, User


class _Later:
    """In the place of `threading.Thread`: the work waits until the test runs it, after the request's commit."""

    waiting: List[Callable[[], None]] = []

    def __init__(self, target: Callable[..., None], args: Any = (), daemon: bool = True) -> None:
        self.work = lambda: target(*args)

    def start(self) -> None:
        _Later.waiting.append(self.work)


def _drop(db: Any, project_id: str) -> None:
    runs = list(db.scalars(select(Run.id).where(Run.project_id == project_id, Run.kind == rerun.KIND)))
    answers = list(db.scalars(select(Answer.id).where(Answer.run_id.in_(runs)))) if runs else []
    if answers:
        db.execute(delete(Mention).where(Mention.answer_id.in_(answers)))
        db.execute(delete(Citation).where(Citation.answer_id.in_(answers)))
        db.execute(delete(Answer).where(Answer.id.in_(answers)))
    if runs:
        db.execute(delete(Slot).where(Slot.run_id.in_(runs)))
        db.execute(delete(Run).where(Run.id.in_(runs)))
    db.commit()
    cache.touch(project_id)


def test_a_rerun_once_a_day_on_its_questions_alone(db: Any, monkeypatch: pytest.MonkeyPatch) -> None:
    project = db.scalars(select(Project)).first()
    owner = db.get(User, project.user_id)
    tracked = [prompt.id for prompt in projects.prompts_of(db, project.id) if prompt.archived_at is None]
    full_history = len(projects.report(db, project)["history"])

    # A trial project isn't allowed one
    monkeypatch.setattr(rerun, "settings", dataclasses.replace(settings, team_emails=[]))
    assert rerun.allowed(project, owner) == "plan"
    with pytest.raises(projects.ProjectError) as refused:
        rerun.start(db, project, owner, tracked[:3])
    assert refused.value.status == 403

    # The team's account is, and a replay asks nobody
    monkeypatch.setattr(rerun, "settings", dataclasses.replace(settings, team_emails=[(owner.email or "").lower()], first_run_replay=True))
    monkeypatch.setattr(rerun.threading, "Thread", _Later)
    try:
        with pytest.raises(projects.ProjectError) as too_many:
            rerun.start(db, project, owner, tracked + ["not-a-question"])
        assert too_many.value.status == 422

        before = rerun.latest(db, project, owner)
        assert before["canStart"] and before["rerun"] is None and before["max"] == rerun.RERUN_MAX

        chosen = tracked[:3]
        rerun.start(db, project, owner, chosen)
        db.commit()
        while _Later.waiting:
            _Later.waiting.pop()()
        db.expire_all()

        after = rerun.latest(db, project, owner)
        assert after["rerun"]["status"] == "done" and not after["canStart"] and after["reason"] == "used_today"
        assert [question["promptId"] for question in after["rerun"]["questions"]] == chosen
        # A replay gives each question what the last check gave it: the same counts on both sides
        for question in after["rerun"]["questions"]:
            assert question["now"] == question["before"]

        # Once a day
        with pytest.raises(projects.ProjectError) as again:
            rerun.start(db, project, owner, chosen[:1])
        assert again.value.status == 409

        # The project's report still stands on its full checks; the question's own page counts the rerun
        assert len(projects.report(db, project)["history"]) == full_history
        question = projects.report(db, project, prompt_id=chosen[0])
        assert len(question["history"]) == len(projects.report(db, project, prompt_id=tracked[-1])["history"]) + 1
    finally:
        db.rollback()
        _drop(db, project.id)
