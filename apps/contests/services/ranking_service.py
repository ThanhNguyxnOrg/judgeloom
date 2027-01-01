from __future__ import annotations

from typing import TYPE_CHECKING, Any

from django.core.cache import cache
from django.db import transaction

from apps.contests.formats import get_format
from core.cache import invalidate_keys, make_key

if TYPE_CHECKING:
    from apps.contests.models import Contest, ContestParticipation


class RankingService:
    """Ranking orchestration service for contests."""

    RANKING_CACHE_TTL_SECONDS = 15

    @staticmethod
    def _ranking_cache_key(contest_id: int, *, frozen: bool = False) -> str:
        return make_key("contest", contest_id, "ranking", "frozen" if frozen else "live")

    @staticmethod
    def invalidate_contest_cache(contest_id: int) -> None:
        """Invalidate cached live and frozen rankings for a contest."""

        invalidate_keys(
            RankingService._ranking_cache_key(contest_id, frozen=False),
            RankingService._ranking_cache_key(contest_id, frozen=True),
        )

    @staticmethod
    def get_contest_ranking(contest: Contest) -> list[dict[str, Any]]:
        """Return ranking entries for a contest.

        Args:
            contest: Contest to rank.

        Returns:
            Ranking entries.
        """

        cache_key = RankingService._ranking_cache_key(contest.id, frozen=False)
        cached = cache.get(cache_key)
        if cached is not None:
            return cached

        format_impl = get_format(contest.format_name)
        entries = format_impl.get_ranking(contest)
        cache.set(cache_key, entries, timeout=RankingService.RANKING_CACHE_TTL_SECONDS)
        return entries

    @staticmethod
    @transaction.atomic
    def recalculate_participation(participation: ContestParticipation) -> None:
        """Recalculate score data for one participation.

        Args:
            participation: Participation to recompute.
        """

        format_impl = get_format(participation.contest.format_name)
        format_impl.update_participation(participation)
        RankingService.invalidate_contest_cache(participation.contest_id)

    @staticmethod
    @transaction.atomic
    def recalculate_contest(contest: Contest) -> None:
        """Recalculate all participations for a contest.

        Args:
            contest: Contest whose participations should be recalculated.
        """

        for participation in contest.participations.select_related("contest").all():
            RankingService.recalculate_participation(participation)
        RankingService.invalidate_contest_cache(contest.id)

    @staticmethod
    def get_frozen_ranking(contest: Contest) -> list[dict[str, Any]]:
        """Return scoreboard with freeze-sensitive presentation.

        When freeze is active, per-problem format data is hidden while preserving
        rank order by currently stored participation aggregate metrics.

        Args:
            contest: Contest to rank.

        Returns:
            Ranking entries appropriate for freeze window display.
        """

        if not contest.is_frozen:
            return RankingService.get_contest_ranking(contest)

        cache_key = RankingService._ranking_cache_key(contest.id, frozen=True)
        cached = cache.get(cache_key)
        if cached is not None:
            return cached

        freeze_time = contest.start_time + contest.scoreboard_frozen_after
        format_impl = get_format(contest.format_name)
        entries: list[dict[str, Any]] = []

        for participation in contest.participations.select_related("user").filter(is_disqualified=False):
            frozen = format_impl.calculate_participation(participation, freeze_time=freeze_time)
            entries.append(
                {
                    "participation_id": participation.id,
                    "user_id": participation.user_id,
                    "username": getattr(participation.user, "username", str(participation.user_id)),
                    "score": float(frozen["score"]),
                    "tiebreaker": float(frozen["tiebreaker"]),
                    "cumulative_time": frozen["cumulative_time"],
                    "format_data": {"frozen": True},
                }
            )

        entries.sort(key=lambda item: (-item["score"], item["tiebreaker"], item["user_id"]))
        for rank, entry in enumerate(entries, start=1):
            entry["rank"] = rank
        cache.set(cache_key, entries, timeout=RankingService.RANKING_CACHE_TTL_SECONDS)
        return entries
