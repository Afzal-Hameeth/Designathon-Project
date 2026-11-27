"""Persistence for gap-analysis evidence matches and verdicts."""

from dataclasses import dataclass
from datetime import datetime, timezone

from tortoise.transactions import in_transaction

from database.models import Coverage, GapAssessment, Obligation, ObligationMatch
from services.gap_analysis.assessor import AssessmentInput, AssessmentOutcome


@dataclass
class ObligationGap:
    obligation: Obligation
    assessment: GapAssessment | None
    matches: list[ObligationMatch]


async def _obligation_ids(circular_id: int) -> list[int]:
    return await Obligation.filter(circular_id=circular_id).values_list("id", flat=True)


async def replace_for_circular(
    circular_id: int,
    inputs: list[AssessmentInput],
    outcomes: list[AssessmentOutcome],
    model: str,
    prompt_version: str,
) -> None:
    assessed_at = datetime.now(timezone.utc)
    async with in_transaction():
        obligation_ids = await _obligation_ids(circular_id)
        await GapAssessment.filter(obligation_id__in=obligation_ids).delete()
        await ObligationMatch.filter(obligation_id__in=obligation_ids).delete()
        await ObligationMatch.bulk_create([
            ObligationMatch(
                obligation=item.obligation,
                node_label=node.label,
                node_id=node.id,
                title=node.title,
                score=node.score,
                method=node.method,
                rank=node.rank,
                via=node.via,
                snapshot=node.snapshot,
                relationships=node.relationships,
            )
            for item in inputs
            for node in item.evidence.nodes
        ])
        await GapAssessment.bulk_create([
            GapAssessment(
                obligation=outcome.input.obligation,
                coverage=Coverage(outcome.coverage),
                rationale=outcome.rationale,
                evidence=outcome.evidence,
                missing_requirements=outcome.missing_requirements,
                section_ids=outcome.section_ids,
                control_ids=outcome.control_ids,
                system_ids=outcome.system_ids,
                owner_ids=outcome.owner_ids,
                recommended_actions=outcome.recommended_actions,
                confidence=outcome.confidence,
                validation_notes=outcome.validation_notes,
                context_snapshot=outcome.input.context,
                context_hash=outcome.input.context_hash,
                model=model,
                prompt_version=prompt_version,
                assessed_at=assessed_at,
            )
            for outcome in outcomes
        ])


async def list_for_circular(circular_id: int, coverage: Coverage | None = None) -> list[ObligationGap]:
    obligations = await Obligation.filter(circular_id=circular_id)
    ids = [obligation.id for obligation in obligations]
    assessments = {a.obligation_id: a for a in await GapAssessment.filter(obligation_id__in=ids)}
    matches: dict[int, list[ObligationMatch]] = {}
    for match in await ObligationMatch.filter(obligation_id__in=ids):
        matches.setdefault(match.obligation_id, []).append(match)

    gaps = [ObligationGap(o, assessments.get(o.id), matches.get(o.id, [])) for o in obligations]
    if coverage is not None:
        gaps = [gap for gap in gaps if gap.assessment and gap.assessment.coverage == coverage]
    return gaps


async def summary(circular_id: int) -> dict[str, int]:
    obligations = await Obligation.filter(circular_id=circular_id)
    ids = [obligation.id for obligation in obligations]
    counts = {coverage.value: 0 for coverage in Coverage}
    for assessment in await GapAssessment.filter(obligation_id__in=ids):
        counts[assessment.coverage.value] += 1
    return {
        "obligations": len(obligations),
        "applicable": sum(1 for obligation in obligations if obligation.applicable),
        "assessed": sum(counts.values()),
        **counts,
    }
