"""Course analytics for instructors (FR-22): aggregates only.

Counts cover the instructor's own students (their section, or the whole
course), like the gradebook. No names, emails or code are returned, and there
is no ranking of students. Mistakes are counted on each student's latest
attempt that finished running, so a student who fixed an error no longer
counts toward it.
"""

from collections import Counter, defaultdict
from dataclasses import dataclass, field

from courses.models import Assignment
from courses.selectors import STUDENT_VISIBLE_STATUSES
from submissions.models import Submission

from .selectors import my_students

# How many criteria the course-wide list names.
TOP_CRITERIA = 5


@dataclass
class CriterionStat:
    criterion_id: int
    title: str
    assignment_id: int
    assignment_title: str
    # Students whose latest finished attempt fails at least one of its tests.
    failing_students: int = 0
    checked_students: int = 0

    @property
    def failure_rate(self):
        return round(self.failing_students / self.checked_students, 3) if self.checked_students else 0.0


@dataclass
class AssignmentStat:
    assignment: Assignment
    submitted_students: int = 0
    solved_students: int = 0
    attempts: int = 0
    error_types: Counter = field(default_factory=Counter)
    criteria: list = field(default_factory=list)


@dataclass
class CourseAnalytics:
    student_count: int
    assignments: list
    error_types: Counter
    top_failed_criteria: list


def _latest_finished(attempts):
    finished = [attempt for attempt in attempts if attempt.status == Submission.Status.COMPLETED]
    return finished[-1] if finished else None


def get_course_analytics(course_id, instructor):
    student_ids = list(my_students(course_id, instructor).values_list('user_id', flat=True))
    assignments = list(
        Assignment.objects.filter(course_id=course_id, status__in=STUDENT_VISIBLE_STATUSES)
        .prefetch_related('rubric_criteria__test_cases')
        .order_by('due_at', 'id')
    )
    attempts = (
        Submission.objects.filter(assignment__in=assignments, student_id__in=student_ids)
        .prefetch_related('test_results__test_case')
        .order_by('attempt_number')
    )
    by_student = defaultdict(list)  # (assignment_id, student_id) -> attempts, oldest first
    for attempt in attempts:
        by_student[(attempt.assignment_id, attempt.student_id)].append(attempt)

    stats, all_criteria, all_errors = [], [], Counter()
    for assignment in assignments:
        stat = AssignmentStat(assignment)
        criteria = {
            criterion.id: CriterionStat(criterion.id, criterion.title, assignment.id, assignment.title)
            for criterion in assignment.rubric_criteria.all()
            if criterion.test_cases.all()
        }
        for (assignment_id, _), history in by_student.items():
            if assignment_id != assignment.id:
                continue
            stat.submitted_students += 1
            stat.attempts += len(history)
            latest = _latest_finished(history)
            if latest is None:
                continue
            results = list(latest.test_results.all())
            if results and all(result.passed for result in results):
                stat.solved_students += 1
            stat.error_types.update(result.error_type for result in results if result.error_type)

            failing = {result.test_case.criterion_id for result in results if not result.passed}
            for criterion_id, criterion in criteria.items():
                criterion.checked_students += 1
                if criterion_id in failing:
                    criterion.failing_students += 1

        stat.criteria = sorted(criteria.values(), key=lambda c: -c.failure_rate)
        all_criteria.extend(stat.criteria)
        all_errors.update(stat.error_types)
        stats.append(stat)

    top = sorted(
        (criterion for criterion in all_criteria if criterion.failing_students),
        key=lambda c: (-c.failure_rate, -c.failing_students),
    )[:TOP_CRITERIA]
    return CourseAnalytics(
        student_count=len(student_ids), assignments=stats, error_types=all_errors, top_failed_criteria=top
    )


def _criterion_data(criterion):
    return {
        'criterion_id': criterion.criterion_id,
        'title': criterion.title,
        'assignment_id': criterion.assignment_id,
        'assignment_title': criterion.assignment_title,
        'failing_students': criterion.failing_students,
        'checked_students': criterion.checked_students,
        'failure_rate': criterion.failure_rate,
    }


def analytics_data(analytics):
    students = analytics.student_count

    def rate(count):
        return round(count / students, 3) if students else 0.0

    return {
        'student_count': students,
        'error_types': dict(analytics.error_types.most_common()),
        'top_failed_criteria': [_criterion_data(criterion) for criterion in analytics.top_failed_criteria],
        'assignments': [
            {
                'id': stat.assignment.id,
                'title': stat.assignment.title,
                'status': stat.assignment.status,
                'due_at': stat.assignment.due_at,
                'submitted_students': stat.submitted_students,
                'solved_students': stat.solved_students,
                'completion_rate': rate(stat.submitted_students),
                'solved_rate': rate(stat.solved_students),
                'average_attempts': round(stat.attempts / stat.submitted_students, 2)
                if stat.submitted_students
                else 0.0,
                'error_types': dict(stat.error_types.most_common()),
                'criteria': [_criterion_data(criterion) for criterion in stat.criteria],
            }
            for stat in analytics.assignments
        ],
    }
