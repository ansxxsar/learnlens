"""Practice XP and levels: a reward for practising, never a grade.

XP is not stored. It is worked out again from the student's attempts every
time, so it is reproducible and cannot drift from the evidence (FR-10). Official
points live only in grading.criterion_scores and are never read here.

Rules, per assignment:
- Practice: 10 XP for each attempt, at most 3 attempts per day, so sending the
  same code again and again does not pay.
- Improvement: 5 XP for each test passed beyond the best earlier attempt, so
  every test is rewarded once, when the student first gets it right.
- Mastery: 25 XP the first time an attempt passes every test.

Level n starts at 50 * (n - 1)^2 XP: 0, 50, 200, 450, 800, ...
"""

import math
from collections import defaultdict
from dataclasses import dataclass
from datetime import date

PRACTICE_XP = 10
PRACTICE_ATTEMPTS_PER_DAY = 3
IMPROVEMENT_XP_PER_TEST = 5
MASTERY_XP = 25
LEVEL_STEP = 50


@dataclass(frozen=True)
class AttemptFacts:
    assignment_id: int
    attempt_number: int
    day: date
    passed_count: int
    test_count: int


@dataclass(frozen=True)
class XpSummary:
    total: int
    practice: int
    improvement: int
    mastery: int
    level: int
    level_start: int
    next_level_at: int


def level_for(xp):
    return math.isqrt(xp // LEVEL_STEP) + 1


def level_start(level):
    return LEVEL_STEP * (level - 1) ** 2


def compute_xp(attempts):
    practice = improvement = mastery = 0
    attempts_per_day = defaultdict(int)
    best_passed = {}
    mastered = set()

    for attempt in sorted(attempts, key=lambda a: (a.assignment_id, a.attempt_number)):
        key = (attempt.assignment_id, attempt.day)
        attempts_per_day[key] += 1
        if attempts_per_day[key] <= PRACTICE_ATTEMPTS_PER_DAY:
            practice += PRACTICE_XP

        best = best_passed.get(attempt.assignment_id, 0)
        if attempt.passed_count > best:
            improvement += (attempt.passed_count - best) * IMPROVEMENT_XP_PER_TEST
            best_passed[attempt.assignment_id] = attempt.passed_count

        all_passed = attempt.test_count > 0 and attempt.passed_count == attempt.test_count
        if all_passed and attempt.assignment_id not in mastered:
            mastered.add(attempt.assignment_id)
            mastery += MASTERY_XP

    total = practice + improvement + mastery
    level = level_for(total)
    return XpSummary(
        total=total,
        practice=practice,
        improvement=improvement,
        mastery=mastery,
        level=level,
        level_start=level_start(level),
        next_level_at=level_start(level + 1),
    )
