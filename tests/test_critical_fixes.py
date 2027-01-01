"""Regression tests for critical control-plane, auth, judge, and rating fixes."""

from __future__ import annotations

import json
import zipfile
from datetime import UTC, datetime, timedelta
from io import BytesIO

import jwt
import pytest
from django.conf import settings
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import Client, RequestFactory, override_settings
from django.utils import timezone

from apps.accounts.services.auth_service import AuthService
from apps.accounts.services.profile_service import ProfileService
from apps.contests.constants import ContestVisibility, ParticipationStatus
from apps.contests.models import ContestParticipation
from apps.judge.models import JudgeJob, JudgeJobStatus
from apps.judge.services.judge_maintenance_service import JudgeMaintenanceService
from apps.judge.services.judge_result_service import JudgeResultService
from apps.problems.constants import ProblemVisibility
from apps.problems.services.package_service import PackageImportService
from apps.problems.services.problem_service import ProblemService
from apps.ratings.models import Rating
from apps.submissions.constants import SubmissionResult, SubmissionStatus
from apps.submissions.models import SubmissionTestCase
from core.exceptions import JudgeJobConflictError, ValidationError
from core.middleware import RateLimitMiddleware
from tests.factories import (
    ContestFactory,
    JudgeFactory,
    LanguageFactory,
    ProblemFactory,
    SubmissionFactory,
    UserFactory,
)


def _jwt_client(user) -> Client:
    client = Client()
    token = AuthService.generate_jwt_token(user)
    client.defaults["HTTP_AUTHORIZATION"] = f"Bearer {token}"
    return client


def _make_package_zip(case_input: str = "1 2\n", case_answer: str = "3\n") -> SimpleUploadedFile:
    buf = BytesIO()
    with zipfile.ZipFile(buf, "w") as zf:
        zf.writestr("01.in", case_input)
        zf.writestr("01.ans", case_answer)
    buf.seek(0)
    return SimpleUploadedFile("pkg.zip", buf.read(), content_type="application/zip")


@pytest.mark.django_db
def test_list_contests_returns_visible_contests():
    contest = ContestFactory(key="visible-contest-1", visibility=ContestVisibility.PUBLIC)
    response = Client().get("/api/contests/")
    assert response.status_code == 200
    keys = [item["key"] for item in response.json()]
    assert contest.key in keys


@pytest.mark.django_db
def test_jwt_auth_works_across_contests_tickets_content_and_judge_routers():
    user = UserFactory()
    staff = UserFactory(is_staff=True)
    contest = ContestFactory(key="private-jwt-c", visibility=ContestVisibility.PRIVATE)
    contest.organizers.add(user)

    # Contest detail via JWT
    assert _jwt_client(user).get(f"/api/contests/{contest.key}").status_code == 200

    # Ticket creation via JWT
    ticket_resp = _jwt_client(user).post(
        "/api/tickets/",
        data=json.dumps({"title": "Need help", "body": "Testing JWT ticket"}),
        content_type="application/json",
    )
    assert ticket_resp.status_code == 200

    # Judge metrics (staff-only) via JWT
    assert _jwt_client(user).get("/api/judge/metrics").status_code == 403
    assert _jwt_client(staff).get("/api/judge/metrics").status_code == 200


@pytest.mark.django_db
def test_problem_publish_requires_staff_and_validates_limits_and_hides_unlisted():
    regular = UserFactory()
    staff = UserFactory(is_staff=True)

    # Regular user cannot create a public problem
    resp = _jwt_client(regular).post(
        "/api/problems/",
        data=json.dumps({"code": "pub-nope", "name": "Nope", "description": "d", "visibility": "public"}),
        content_type="application/json",
    )
    assert resp.status_code == 403

    # Invalid limits are rejected via full_clean()
    bad_resp = _jwt_client(staff).post(
        "/api/problems/",
        data=json.dumps(
            {
                "code": "bad-limit",
                "name": "Bad",
                "description": "d",
                "visibility": "public",
                "time_limit": -5.0,
            }
        ),
        content_type="application/json",
    )
    assert bad_resp.status_code == 422

    # Unlisted problems do not leak in public listings
    unlisted = ProblemFactory(code="secret-unlisted", visibility=ProblemVisibility.UNLISTED)
    visible_codes = set(ProblemService.get_visible_problems(regular).values_list("code", flat=True))
    assert unlisted.code not in visible_codes


def test_rate_limit_uses_rightmost_untrusted_xff_and_exempts_health_and_judge():
    cache.clear()
    rf = RequestFactory()
    middleware = RateLimitMiddleware(lambda req: None)

    with override_settings(TRUST_X_FORWARDED_FOR=True, TRUSTED_PROXY_IPS=["10.0.0.1"]):
        req = rf.get("/api/problems/", REMOTE_ADDR="10.0.0.1", HTTP_X_FORWARDED_FOR="1.2.3.4, 203.0.113.9, 10.0.0.1")
        assert middleware._get_client_ip(req) == "203.0.113.9"

    called = []
    mw = RateLimitMiddleware(lambda req: called.append(req.path) or "ok")
    mw.limit = 1
    assert mw(rf.get("/api/health/ready")) == "ok"
    assert mw(rf.get("/api/health/ready")) == "ok"
    assert mw(rf.post("/api/v1/judge/heartbeat")) == "ok"
    assert mw(rf.post("/api/v1/judge/heartbeat")) == "ok"
    assert len(called) == 4


@pytest.mark.django_db
def test_refresh_jwt_token_allows_expired_access_within_session_window():
    user = UserFactory()
    now = datetime.now(UTC)
    expired_recent = jwt.encode(
        {
            "sub": str(user.pk),
            "username": user.username,
            "type": "access",
            "ver": user.token_version,
            "auth_time": int((now - timedelta(hours=2)).timestamp()),
            "iat": int((now - timedelta(hours=2)).timestamp()),
            "exp": int((now - timedelta(hours=1)).timestamp()),
        },
        settings.SECRET_KEY,
        algorithm=AuthService.JWT_ALGORITHM,
    )
    refreshed = AuthService.refresh_jwt_token(expired_recent)
    assert refreshed

    too_old = jwt.encode(
        {
            "sub": str(user.pk),
            "username": user.username,
            "type": "access",
            "ver": user.token_version,
            "auth_time": int((now - timedelta(days=AuthService.REFRESH_MAX_AGE_DAYS + 1)).timestamp()),
            "iat": int((now - timedelta(days=AuthService.REFRESH_MAX_AGE_DAYS + 1)).timestamp()),
            "exp": int((now - timedelta(hours=1)).timestamp()),
        },
        settings.SECRET_KEY,
        algorithm=AuthService.JWT_ALGORITHM,
    )
    with pytest.raises(ValidationError):
        AuthService.refresh_jwt_token(too_old)


@pytest.mark.django_db
def test_profile_rating_history_and_recalculate_ratings_command():
    u1 = UserFactory()
    u2 = UserFactory()
    contest = ContestFactory(
        key="rated-cli-1",
        is_rated=True,
        start_time=timezone.now() - timedelta(hours=3),
        end_time=timezone.now() - timedelta(hours=1),
    )
    p1 = ContestParticipation.objects.create(contest=contest, user=u1, status=ParticipationStatus.LIVE, score=100.0)
    p2 = ContestParticipation.objects.create(contest=contest, user=u2, status=ParticipationStatus.LIVE, score=50.0)
    problem = ProblemFactory()
    SubmissionFactory(user=u1, problem=problem, contest_participation=p1, result=SubmissionResult.AC)
    SubmissionFactory(user=u2, problem=problem, contest_participation=p2, result=SubmissionResult.WA)

    call_command("recalculate_ratings", contest=contest.key)
    assert Rating.objects.filter(contest=contest).count() == 2

    history = ProfileService.get_rating_history(u1)
    assert len(history) == 1
    assert history[0]["contest_id"] == contest.pk
    assert history[0]["new_rating"] is not None


@pytest.mark.django_db
def test_rejudge_uses_latest_active_package_and_returns_queued_status():
    staff = UserFactory(is_staff=True)
    user = UserFactory()
    problem = ProblemFactory()
    language = LanguageFactory(key="PY3")

    pkg1 = PackageImportService.import_zip(problem, _make_package_zip("1 2\n", "3\n"), activate=True)
    submission = SubmissionFactory(user=user, problem=problem, language=language, status=SubmissionStatus.COMPLETED)
    job = JudgeJob.objects.create(submission=submission, package=pkg1, language=language, status=JudgeJobStatus.SUCCEEDED)

    pkg2 = PackageImportService.import_zip(problem, _make_package_zip("10 20\n", "30\n"), activate=True)

    resp = _jwt_client(staff).post(f"/api/submissions/{submission.pk}/rejudge")
    assert resp.status_code == 200
    assert resp.json()["status"] == SubmissionStatus.QUEUED

    job.refresh_from_db()
    assert job.package_id == pkg2.pk


@pytest.mark.django_db
def test_judge_fail_clears_stale_cases_and_maintenance_expires_gateway_leases():
    user = UserFactory()
    problem = ProblemFactory()
    language = LanguageFactory(key="CPP17")
    judge = JudgeFactory(online=True)
    pkg = PackageImportService.import_zip(problem, _make_package_zip(), activate=True)

    sub = SubmissionFactory(user=user, problem=problem, language=language, status=SubmissionStatus.JUDGING)
    job = JudgeJob.objects.create(
        submission=sub,
        package=pkg,
        language=language,
        status=JudgeJobStatus.RUNNING,
        claimed_by=judge,
        lease_expires_at=timezone.now() + timedelta(minutes=5),
    )
    SubmissionTestCase.objects.create(submission=sub, case_number=1, status=SubmissionResult.AC)

    JudgeResultService.fail(job, judge, {"result": SubmissionResult.IE, "error_message": "sandbox crash"})
    assert SubmissionTestCase.objects.filter(submission=sub).count() == 0

    # Expired lease on RUNNING job cannot be resurrected via start() and is reaped by cleanup_stale_sessions()
    sub2 = SubmissionFactory(user=user, problem=problem, language=language, status=SubmissionStatus.JUDGING)
    expired_job = JudgeJob.objects.create(
        submission=sub2,
        package=pkg,
        language=language,
        status=JudgeJobStatus.RUNNING,
        claimed_by=judge,
        lease_expires_at=timezone.now() - timedelta(minutes=1),
    )
    with pytest.raises(JudgeJobConflictError):
        JudgeResultService.start(expired_job, judge)

    reaped = JudgeMaintenanceService.cleanup_stale_sessions()
    assert reaped >= 1
    expired_job.refresh_from_db()
    assert expired_job.status == JudgeJobStatus.QUEUED
