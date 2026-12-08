"""Builds and stores the feedback of an attempt once its tests have run.

The deterministic rules always run first. When AI feedback is turned on and its
answer passes every check (feedback/ai.py), the AI wording is stored instead;
otherwise the rules' feedback is stored. Either way the attempt keeps its test
results (FR-16).
"""

import logging

from django.db import transaction

from audit.models import record
from courses.models import TestCase
from submissions.languages import LANGUAGE_BY_FILE
from submissions.models import Submission

from .ai import EVIDENCE_VERSION as AI_EVIDENCE_VERSION
from .ai import PROMPT_VERSION, try_ai_feedback
from .models import Feedback, FeedbackItem
from .rules import EVIDENCE_VERSION, AttemptEvidence, ResultEvidence, build_feedback

logger = logging.getLogger(__name__)


def collect_evidence(submission):
    """Everything the rules may use, read from the database. Hidden tests are
    named the way students see them, so no message can reveal their names."""
    assignment = submission.assignment
    entry = submission.files.filter(is_entry_point=True).first()
    results = list(submission.test_results.select_related('test_case__criterion').order_by('test_case_id'))

    hidden_number = 0
    evidence = []
    for result in results:
        test = result.test_case
        is_hidden = test.visibility == TestCase.Visibility.HIDDEN
        if is_hidden:
            hidden_number += 1
        evidence.append(
            ResultEvidence(
                test_result_id=result.id,
                name=f'Hidden test {hidden_number}' if is_hidden else test.name,
                is_hidden=is_hidden,
                passed=result.passed,
                error_type=result.error_type,
                stdin=test.stdin_input,
                expected=test.expected_output,
                actual=result.actual_output or '',
                stderr=result.error_output or '',
                time_limit_ms=test.time_limit_ms,
                criterion_id=test.criterion_id,
                criterion_title=test.criterion.title if test.criterion else None,
            )
        )

    previous = (
        Submission.objects.filter(
            assignment=assignment,
            student=submission.student,
            attempt_number__lt=submission.attempt_number,
            status=Submission.Status.COMPLETED,
        )
        .order_by('-attempt_number')
        .first()
    )
    previous_passed = None
    if previous is not None and previous.test_results.exists():
        previous_passed = previous.test_results.filter(passed=True).count()

    untested = list(
        assignment.rubric_criteria.filter(test_cases__isnull=True).order_by('position', 'id').values_list(
            'title', flat=True
        )
    )

    return AttemptEvidence(
        language=LANGUAGE_BY_FILE.get(entry.path) if entry else '',
        depth=assignment.feedback_depth,
        results=evidence,
        attempt_number=submission.attempt_number,
        previous_passed=previous_passed,
        untested_criteria=untested,
    )


def _store(submission, entry, draft, **fields):
    feedback = Feedback.objects.create(submission=submission, summary=draft.summary, **fields)
    FeedbackItem.objects.bulk_create(
        FeedbackItem(
            feedback=feedback,
            kind=item.kind,
            message=item.message,
            error_category=item.error_category,
            line_start=item.line_start,
            line_end=item.line_start,
            criterion_id=item.criterion_id,
            test_result_id=item.test_result_id,
            # A line number always refers to the student's entry file.
            file=entry if item.line_start else None,
        )
        for item in draft.items
    )
    return feedback


def create_feedback(submission, ai_provider=None):
    """Stores the attempt's feedback, replacing any earlier one. Returns None
    when no test ran (for example, no tests or HTML)."""
    evidence = collect_evidence(submission)
    draft = build_feedback(evidence)
    entry = submission.files.filter(is_entry_point=True).first()

    ai = None
    if draft is not None:
        rubric = list(submission.assignment.rubric_criteria.order_by('position', 'id'))
        ai = try_ai_feedback(submission, evidence, rubric, entry.content if entry else '', provider=ai_provider)

    with transaction.atomic():
        Feedback.objects.filter(submission=submission).delete()
        if draft is None:
            return None
        if ai is None:
            return _store(submission, entry, draft, source=Feedback.Source.RULES, evidence_version=EVIDENCE_VERSION)
        feedback = _store(
            submission,
            entry,
            ai.draft,
            source=Feedback.Source.AI,
            model_name=ai.model_name,
            prompt_version=PROMPT_VERSION,
            evidence_version=AI_EVIDENCE_VERSION,
        )
        # FR-23: who produced the feedback, with which prompt and evidence. Ids and
        # numbers only, never code or feedback text (audit/models.py).
        record(
            None,
            'feedback.ai_generated',
            feedback,
            {
                'submission_id': submission.id,
                'model': ai.model_name,
                'prompt_version': PROMPT_VERSION,
                'evidence_version': AI_EVIDENCE_VERSION,
                'confidence': ai.draft.confidence,
                'items': len(ai.draft.items),
                'dropped_items': ai.draft.dropped_items,
                'evidence': {
                    'test_result_ids': sorted({i.test_result_id for i in ai.draft.items if i.test_result_id}),
                    'criterion_ids': sorted({i.criterion_id for i in ai.draft.items if i.criterion_id}),
                },
            },
        )
        return feedback


def safely_create_feedback(submission):
    """Feedback is extra: a bug in it must never undo the test results."""
    try:
        create_feedback(submission)
    except Exception:
        logger.exception('could not build feedback for submission %s', submission.id)
