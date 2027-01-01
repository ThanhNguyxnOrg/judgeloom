"""
JudgeLoom — seed_demo management command
========================================

Populates realistic, idempotent sample data across all apps so the platform
can be explored and tested end-to-end immediately:
  - Organizations & memberships
  - Problem tags
  - 5 additional classic CP problems with statements and samples
  - 3 contests (past rated, live sprint, upcoming cup) with scoreboard data
  - Elo-MMR rating history rows across 3 rated rounds
  - Submissions with per-test-case breakdowns across 8 languages
  - Blog posts / editorials
  - Support tickets
  - Judge worker records

Usage::

    python manage.py seed_demo
"""

from __future__ import annotations

from datetime import timedelta

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.utils import timezone

from apps.content.models import BlogPost
from apps.contests.constants import ContestVisibility, ParticipationStatus
from apps.contests.models import Contest, ContestParticipation, ContestProblem
from apps.judge.models import Judge, Language
from apps.organizations.models import Organization
from apps.problems.constants import ProblemDifficulty, ProblemVisibility
from apps.problems.models import Problem
from apps.ratings.models import Rating
from apps.submissions.constants import SubmissionResult
from apps.submissions.models import Submission, SubmissionTestCase
from apps.tags.models import Tag
from apps.tickets.models import Ticket

User = get_user_model()

TAGS = [
    ("dp", "Dynamic Programming"),
    ("graphs", "Graphs"),
    ("greedy", "Greedy"),
    ("math", "Mathematics"),
    ("data-structures", "Data Structures"),
    ("strings", "Strings"),
    ("binary-search", "Binary Search"),
    ("implementation", "Implementation"),
]

DEMO_PROBLEMS = [
    {
        "code": "two-sum-pairs",
        "name": "Two Sum Pairs",
        "difficulty": ProblemDifficulty.EASY,
        "points": 100.0,
        "time_limit": 1.0,
        "memory_limit": 262144,
        "tags": ["implementation", "data-structures"],
        "summary": "Count distinct index pairs summing to a target value.",
        "description": (
            "Given an array of $n$ integers $a_1, a_2, \\dots, a_n$ and a target integer $K$, "
            "count the number of index pairs $(i, j)$ with $1 \\le i < j \\le n$ such that $a_i + a_j = K$.\n\n"
            "## Input\n"
            "The first line contains two integers $n$ and $K$ ($1 \\le n \\le 2 \\cdot 10^5$, $|K| \\le 10^9$).\n"
            "The second line contains $n$ integers $a_i$ ($|a_i| \\le 10^9$).\n\n"
            "## Output\n"
            "Print a single integer: the number of valid pairs.\n\n"
            "## Sample Input\n"
            "```text\n5 6\n1 5 7 -1 5\n```\n\n"
            "## Sample Output\n"
            "```text\n3\n```\n"
        ),
    },
    {
        "code": "coin-change-ways",
        "name": "Coin Change Ways",
        "difficulty": ProblemDifficulty.MEDIUM,
        "points": 200.0,
        "time_limit": 1.5,
        "memory_limit": 262144,
        "tags": ["dp", "math"],
        "summary": "Count unordered combinations of coins forming sum S modulo 10^9+7.",
        "description": (
            "You are given $n$ distinct coin denominations and a target sum $S$. "
            "Compute the number of unordered ways to form $S$ using an unlimited supply of each coin, "
            "modulo $10^9 + 7$.\n\n"
            "## Input\n"
            "First line: $n$ and $S$ ($1 \\le n \\le 100$, $0 \\le S \\le 10^5$).\n"
            "Second line: $n$ positive integers $c_1, \\dots, c_n$.\n\n"
            "## Output\n"
            "One integer: the count modulo $10^9 + 7$.\n\n"
            "## Sample Input\n"
            "```text\n3 9\n2 3 5\n```\n\n"
            "## Sample Output\n"
            "```text\n3\n```\n"
        ),
    },
    {
        "code": "shortest-path-grid",
        "name": "Grid Shortest Escape",
        "difficulty": ProblemDifficulty.MEDIUM,
        "points": 250.0,
        "time_limit": 2.0,
        "memory_limit": 524288,
        "tags": ["graphs"],
        "summary": "Find the minimum number of steps from S to E avoiding walls.",
        "description": (
            "Given an $R \\times C$ grid consisting of open cells `.`, walls `#`, start `S`, and exit `E`, "
            "find the length of the shortest orthogonal path from `S` to `E`, or print `-1` if unreachable.\n\n"
            "## Input\n"
            "First line: $R$ and $C$ ($1 \\le R, C \\le 1000$).\n"
            "Next $R$ lines: $C$ characters each.\n\n"
            "## Output\n"
            "Minimum number of moves, or `-1`.\n\n"
            "## Sample Input\n"
            "```text\n3 4\nS..#\n.##.\n...E\n```\n\n"
            "## Sample Output\n"
            "```text\n5\n```\n"
        ),
    },
    {
        "code": "segment-range-sum",
        "name": "Point Update Range Sum",
        "difficulty": ProblemDifficulty.HARD,
        "points": 350.0,
        "time_limit": 2.0,
        "memory_limit": 524288,
        "tags": ["data-structures"],
        "summary": "Process online point updates and subarray sum queries.",
        "description": (
            "Maintain an array of length $n$ under $q$ operations:\n"
            "- `1 idx val`: set $a_{idx} \\leftarrow val$.\n"
            "- `2 l r`: output $\\sum_{i=l}^{r} a_i$.\n\n"
            "## Input\n"
            "First line: $n$ and $q$ ($1 \\le n, q \\le 2 \\cdot 10^5$).\n"
            "Second line: initial array $a_1, \\dots, a_n$.\n"
            "Next $q$ lines: one operation per line.\n\n"
            "## Sample Input\n"
            "```text\n5 3\n1 2 3 4 5\n2 1 3\n1 2 10\n2 1 3\n```\n\n"
            "## Sample Output\n"
            "```text\n6\n14\n```\n"
        ),
    },
    {
        "code": "palindrome-substrings",
        "name": "Distinct Palindromic Cuts",
        "difficulty": ProblemDifficulty.MEDIUM,
        "points": 200.0,
        "time_limit": 1.0,
        "memory_limit": 262144,
        "tags": ["strings", "dp"],
        "summary": "Minimum cuts to partition a string into palindromic substrings.",
        "description": (
            "Given a lowercase string $s$ of length up to $5000$, determine the minimum number of cuts "
            "needed so that every resulting substring is a palindrome.\n\n"
            "## Input\n"
            "A single string $s$ ($1 \\le |s| \\le 5000$).\n\n"
            "## Output\n"
            "Minimum number of cuts.\n\n"
            "## Sample Input\n"
            "```text\naab\n```\n\n"
            "## Sample Output\n"
            "```text\n1\n```\n"
        ),
    },
]

ORGS = [
    ("hust-acm", "HUST ACM Club", "HUST", "University competitive programming society hosting weekly sprints.", True),
    ("vietcp-lab", "VietCP Lab", "VCP", "Algorithm research group and problem-setting collective.", True),
    ("open-algo", "OpenAlgo Study Group", "OAG", "Open practice group for ICPC and interview prep.", True),
]


class Command(BaseCommand):
    """Seed comprehensive demo data across all JudgeLoom apps."""

    help = "Create realistic, idempotent demo data for local testing and showcase."

    def handle(self, *args: object, **options: object) -> None:
        now = timezone.now()

        if not User.objects.exists():
            call_command("seed_users")
        if not Language.objects.exists():
            call_command("seed_languages")
        if not Problem.objects.exists():
            call_command("seed_problems")

        users = {u.username: u for u in User.objects.all()}
        admin = users.get("admin") or next(iter(users.values()))
        setter = users.get("setter") or admin
        alice = users.get("alice") or admin
        bob = users.get("bob") or admin

        # Tags
        tags_map: dict[str, Tag] = {}
        for code, name in TAGS:
            tag, _ = Tag.objects.update_or_create(
                code=code,
                defaults={"name": name, "slug": code},
            )
            tags_map[code] = tag

        # Organizations & memberships
        for slug, name, short_name, about, is_open in ORGS:
            org, _ = Organization.objects.update_or_create(
                slug=slug,
                defaults={"name": name, "short_name": short_name, "about": about, "is_open": is_open},
            )
            org.admins.add(admin, setter)

        # Problems
        for data in DEMO_PROBLEMS:
            tag_codes = data["tags"]
            prob, _ = Problem.objects.update_or_create(
                code=data["code"],
                defaults={
                    "slug": data["code"],
                    "name": data["name"],
                    "description": data["description"],
                    "summary": data["summary"],
                    "difficulty": data["difficulty"],
                    "points": data["points"],
                    "time_limit": data["time_limit"],
                    "memory_limit": data["memory_limit"],
                    "visibility": ProblemVisibility.PUBLIC,
                },
            )
            prob.authors.add(setter)
            for tcode in tag_codes:
                tag_obj = tags_map.get(tcode)
                if tag_obj is not None and hasattr(prob, "tags"):
                    prob.tags.add(tag_obj)

        problems = list(Problem.objects.filter(visibility=ProblemVisibility.PUBLIC).order_by("code"))
        prob_by_code = {p.code: p for p in problems}

        # Contests (3 historical/live/upcoming)
        contest_specs = [
            (
                "round-01",
                "JudgeLoom Warmup Round #1",
                now - timedelta(days=28),
                now - timedelta(days=28) + timedelta(hours=2),
                "icpc",
                True,
                ["aplusb", "helloworld", "fizzbuzz"],
            ),
            (
                "round-02",
                "JudgeLoom Algorithm Cup #2",
                now - timedelta(days=14),
                now - timedelta(days=14) + timedelta(hours=2, minutes=30),
                "atcoder",
                True,
                ["two-sum-pairs", "coin-change-ways", "palindrome-substrings"],
            ),
            (
                "judgeloom-open-1",
                "JudgeLoom Open Round #3",
                now - timedelta(days=3),
                now - timedelta(days=3) + timedelta(hours=3),
                "icpc",
                True,
                ["two-sum-pairs", "coin-change-ways", "shortest-path-grid", "segment-range-sum"],
            ),
            (
                "weekly-sprint-12",
                "Weekly Sprint #12",
                now - timedelta(minutes=45),
                now + timedelta(hours=2),
                "default",
                False,
                ["aplusb", "two-sum-pairs", "coin-change-ways"],
            ),
            (
                "algolab-cup-2027",
                "AlgoLab Spring Cup",
                now + timedelta(days=5),
                now + timedelta(days=5, hours=3),
                "ioi",
                True,
                ["coin-change-ways", "shortest-path-grid", "palindrome-substrings", "segment-range-sum"],
            ),
        ]

        contests: dict[str, Contest] = {}
        for key, name, start, end, fmt, is_rated, pcodes in contest_specs:
            contest, _ = Contest.objects.update_or_create(
                key=key,
                defaults={
                    "slug": key,
                    "name": name,
                    "description": f"Official {fmt.upper()} contest hosted on JudgeLoom.",
                    "start_time": start,
                    "end_time": end,
                    "format_name": fmt,
                    "visibility": ContestVisibility.PUBLIC,
                    "is_visible": True,
                    "is_rated": is_rated,
                    "rate_all": True,
                },
            )
            contest.organizers.add(setter, admin)
            contests[key] = contest
            for idx, pcode in enumerate(pcodes):
                prob = prob_by_code.get(pcode)
                if prob is not None:
                    ContestProblem.objects.update_or_create(
                        contest=contest,
                        problem=prob,
                        defaults={"order": idx, "label": chr(ord("A") + idx), "points": prob.points},
                    )

        # Participations & ratings for realistic Elo-MMR charts
        rating_plan = [
            ("round-01", [
                (alice, 1, 1200, 1412, 1590.0),
                (setter, 2, 1200, 1345, 1475.0),
                (admin, 3, 1200, 1268, 1320.0),
                (bob, 4, 1200, 1142, 1085.0),
            ]),
            ("round-02", [
                (setter, 1, 1345, 1498, 1680.0),
                (alice, 2, 1412, 1486, 1560.0),
                (bob, 3, 1142, 1254, 1365.0),
                (admin, 4, 1268, 1221, 1170.0),
            ]),
            ("judgeloom-open-1", [
                (alice, 1, 1486, 1624, 1810.0),
                (bob, 2, 1254, 1389, 1545.0),
                (setter, 3, 1498, 1512, 1525.0),
                (admin, 4, 1221, 1310, 1415.0),
            ]),
        ]

        for ckey, rows in rating_plan:
            contest = contests[ckey]
            for user, rank, before, after, perf in rows:
                part, _ = ContestParticipation.objects.update_or_create(
                    contest=contest,
                    user=user,
                    defaults={
                        "status": ParticipationStatus.LIVE,
                        "score": float(max(100, 450 - (rank - 1) * 90)),
                        "tiebreaker": float(rank * 600),
                        "cumulative_time": timedelta(minutes=rank * 22),
                    },
                )
                Rating.objects.update_or_create(
                    user=user,
                    contest=contest,
                    defaults={
                        "participation": part,
                        "rank": rank,
                        "rating_before": before,
                        "rating_after": after,
                        "mean": float(after),
                        "volatility_before": 180,
                        "volatility_after": 150,
                        "performance": perf,
                    },
                )

        # Update displayed ratings on users
        for user, rating, peak in [(alice, 1624, 1624), (setter, 1512, 1512), (bob, 1389, 1389), (admin, 1310, 1310)]:
            if hasattr(user, "rating"):
                user.rating = rating
                user.max_rating = peak
                user.save(update_fields=["rating", "max_rating"])

        # Live sprint participations
        sprint = contests["weekly-sprint-12"]
        for user, score, mins in [(alice, 300.0, 28), (bob, 200.0, 35), (setter, 200.0, 41), (admin, 100.0, 12)]:
            ContestParticipation.objects.update_or_create(
                contest=sprint,
                user=user,
                defaults={
                    "status": ParticipationStatus.LIVE,
                    "score": score,
                    "tiebreaker": float(mins * 60),
                    "cumulative_time": timedelta(minutes=mins),
                },
            )

        # Submissions with per-test-case rows
        langs = {lang.key: lang for lang in Language.objects.all()}
        sub_specs = [
            (alice, "aplusb", "CPP20", SubmissionResult.AC, 100.0, 0.012, 3400, 5, 5),
            (bob, "aplusb", "PY3", SubmissionResult.AC, 100.0, 0.048, 9200, 5, 5),
            (alice, "two-sum-pairs", "GO", SubmissionResult.AC, 100.0, 0.031, 6100, 6, 6),
            (bob, "two-sum-pairs", "CPP17", SubmissionResult.WA, 40.0, 0.025, 3800, 6, 2),
            (setter, "coin-change-ways", "RUST", SubmissionResult.AC, 200.0, 0.018, 2900, 8, 8),
            (alice, "shortest-path-grid", "CPP20", SubmissionResult.AC, 250.0, 0.094, 18400, 8, 8),
            (bob, "shortest-path-grid", "JAVA", SubmissionResult.TLE, 62.5, 2.001, 46200, 8, 5),
            (admin, "palindrome-substrings", "JS", SubmissionResult.AC, 200.0, 0.087, 32100, 6, 6),
            (bob, "segment-range-sum", "C", SubmissionResult.CE, 0.0, 0.0, 0, 0, 0),
            (alice, "helloworld", "PY3", SubmissionResult.AC, 50.0, 0.022, 8100, 3, 3),
        ]

        if Submission.objects.count() < len(sub_specs):
            for idx, (u, pcode, lkey, result, pts, t, mem, total, passed) in enumerate(sub_specs):
                prob = prob_by_code.get(pcode)
                lang = langs.get(lkey)
                if prob is None or lang is None:
                    continue
                sub = Submission.objects.create(
                    user=u,
                    problem=prob,
                    language=lang,
                    status="CE" if result == SubmissionResult.CE else "CM",
                    result=result,
                    points=pts,
                    time_used=t,
                    memory_used=mem,
                    case_total=total,
                    case_passed=passed,
                    is_public=True,
                    judged_at=now - timedelta(minutes=idx * 17 + 5),
                    error_message="main.c:4:5: error: expected ';' before 'return'" if result == SubmissionResult.CE else "",
                )
                for cnum in range(1, total + 1):
                    tc_status = SubmissionResult.AC if cnum <= passed else result
                    SubmissionTestCase.objects.create(
                        submission=sub,
                        case_number=cnum,
                        status=tc_status,
                        time_used=round(t * (0.6 + 0.05 * cnum), 4),
                        memory_used=max(1024, mem - 128 * (total - cnum)),
                        points=round(prob.points / total, 2) if tc_status == SubmissionResult.AC else 0.0,
                        total_points=round(prob.points / total, 2),
                    )

        # Blog posts
        post_specs = [
            (
                "welcome-to-judgeloom",
                "Welcome to JudgeLoom",
                "Introducing our sandboxed online judge with eight supported runtimes and live verdict streaming.",
                "JudgeLoom separates control-plane orchestration from untrusted code execution using pull-based Go workers and go-judge.",
                True,
            ),
            (
                "open-round-3-editorial",
                "Open Round #3 Editorial",
                "Brief solutions and complexity notes for Two Sum Pairs, Coin Change Ways, and Grid Shortest Escape.",
                "Problem A uses a hash map in O(n). Problem B applies 1D unbounded knapsack DP. Problem C is standard BFS on an unweighted grid.",
                False,
            ),
            (
                "sandbox-language-guide",
                "Compiler Flags & Runtime Guide",
                "Exact compiler invocations for C11, C++17, C++20, Java 21, Go, Node.js, Python 3, and Rust.",
                "Every worker language profile matches the canonical keys seeded by seed_languages.",
                False,
            ),
        ]
        for slug, title, summary, content, pinned in post_specs:
            BlogPost.objects.update_or_create(
                slug=slug,
                defaults={
                    "title": title,
                    "author": setter,
                    "summary": summary,
                    "content": content,
                    "visibility": "published",
                    "is_pinned": pinned,
                    "publish_date": now - timedelta(days=2),
                },
            )

        # Support tickets
        if not Ticket.objects.exists():
            Ticket.objects.create(
                title="Clarification on Coin Change Ways constraints",
                author=alice,
                linked_problem=prob_by_code.get("coin-change-ways"),
                body="Confirming whether S = 0 expects output 1.",
                status="open",
                priority="normal",
                is_public=True,
            )
            Ticket.objects.create(
                title="Add Go 1.24 note to runtime page",
                author=bob,
                body="Would help contestants know which stdlib packages are available.",
                status="closed",
                priority="low",
                is_public=True,
            )

        # Mock judge worker records for admin view
        for jname, online, desc in [
            ("judge-eu-01", True, "Primary sandbox worker (8 languages enabled)"),
            ("judge-ap-02", True, "Secondary worker node"),
        ]:
            Judge.objects.update_or_create(
                name=jname,
                defaults={
                    "online": online,
                    "last_seen": now - timedelta(seconds=12),
                    "description": desc,
                    "protocol_version": "1",
                    "current_load": 0,
                    "load": 0.12,
                    "ping": 14.5,
                    "capabilities": {"languages": ["PY3", "C", "CPP17", "CPP20", "JAVA", "GO", "JS", "RUST"]},
                },
            )

        self.stdout.write(self.style.SUCCESS("Demo data seeded successfully."))
