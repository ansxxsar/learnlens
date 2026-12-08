from datetime import date, datetime, timedelta
from unittest import mock
from zoneinfo import ZoneInfo

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.db import IntegrityError, transaction
from django.test import SimpleTestCase, TestCase
from django.utils import timezone

from courses.models import Assignment, Course, Enrollment
from courses.models import TestCase as TestCaseModel  # django.test.TestCase is already TestCase here

from .models import Submission, SubmissionFile, TestResult
from .selectors import _streak
from .xp import AttemptFacts, compute_xp, level_for

ALMATY = ZoneInfo('Asia/Almaty')


class SubmissionTestCase(TestCase):
    def setUp(self):
        cache.clear()  # throttle counters live in the cache
        self.course = Course.objects.create(code='CSS105', title='Introduction to Programming', term='Fall 2026')
        self.other_course = Course.objects.create(code='CSS201', title='Data Structures', term='Fall 2026')
        self.student = self.enroll('Student', Enrollment.Role.STUDENT)
        self.classmate = self.enroll('Classmate', Enrollment.Role.STUDENT)
        self.teacher = self.enroll('Teacher', Enrollment.Role.INSTRUCTOR)
        self.outsider = self.enroll('Outsider', Enrollment.Role.STUDENT, course=self.other_course)
        self.assignment = self.make('Hello world')

    def enroll(self, name, role, course=None):
        count = get_user_model().objects.count()
        user = get_user_model().objects.create_user(
            email=f'2200000{count:02d}@sdu.edu.kz', full_name=name, password='test-pass-123'
        )
        Enrollment.objects.create(user=user, course=course or self.course, role=role)
        return user

    def make(self, title, status=Assignment.Status.PUBLISHED, course=None, due_in_days=7):
        return Assignment.objects.create(
            course=course or self.course,
            title=title,
            instructions='Do it.',
            status=status,
            due_at=timezone.now() + timedelta(days=due_in_days),
        )

    def url(self, assignment=None, course=None):
        assignment = assignment or self.assignment
        return f'/courses/{(course or assignment.course).id}/assignments/{assignment.id}/submissions'

    def submit(self, user, assignment=None, course=None, **body):
        self.client.force_login(user)
        payload = {'language': 'python', 'code': 'print("Hello")\n'} | body
        return self.client.post(self.url(assignment, course), payload, content_type='application/json')


class SubmitTests(SubmissionTestCase):
    def test_student_submission_is_stored_and_queued(self):
        response = self.submit(self.student)

        self.assertEqual(response.status_code, 201)
        body = response.json()
        self.assertEqual(body['attempt_number'], 1)
        self.assertEqual(body['status'], 'queued')
        self.assertEqual(body['language'], 'python')
        self.assertEqual(body['code'], 'print("Hello")\n')
        file = SubmissionFile.objects.get()
        self.assertEqual((file.path, file.is_entry_point), ('main.py', True))

    def test_language_decides_the_entry_file(self):
        self.submit(self.student, language='java', code='class Main {}')

        self.assertEqual(SubmissionFile.objects.get().path, 'Main.java')

    def test_attempt_numbers_count_up_per_student(self):
        self.submit(self.student)
        self.submit(self.classmate)

        self.assertEqual(self.submit(self.student).json()['attempt_number'], 2)
        self.assertEqual(Submission.objects.get(student=self.classmate).attempt_number, 1)

    def test_code_whitespace_is_kept(self):
        code = 'def f():\n    return 1\n'

        self.assertEqual(self.submit(self.student, code=code).json()['code'], code)

    def test_empty_code_is_rejected(self):
        response = self.submit(self.student, code='   \n')

        self.assertEqual(response.status_code, 400)
        self.assertIn('code', response.json())
        self.assertFalse(Submission.objects.exists())

    def test_unknown_language_is_rejected(self):
        self.assertEqual(self.submit(self.student, language='rust').status_code, 400)

    def test_oversized_code_is_rejected(self):
        self.assertEqual(self.submit(self.student, code='x' * 50_001).status_code, 400)

    def test_closed_assignment_takes_no_attempts(self):
        closed = self.make('Closed', status=Assignment.Status.CLOSED)

        response = self.submit(self.student, closed)

        self.assertEqual(response.status_code, 400)
        self.assertIn('closed', response.json()['detail'])

    def test_draft_is_not_found(self):
        draft = self.make('Draft', status=Assignment.Status.DRAFT)

        self.assertEqual(self.submit(self.student, draft).status_code, 404)

    def test_instructor_cannot_submit(self):
        self.assertEqual(self.submit(self.teacher).status_code, 403)

    def test_student_of_another_course_cannot_submit(self):
        self.assertEqual(self.submit(self.outsider).status_code, 403)

    def test_assignment_cannot_be_reached_through_another_course(self):
        # The outsider is a student of other_course, so the permission check
        # passes; the lookup must still be scoped to that course.
        response = self.submit(self.outsider, course=self.other_course)

        self.assertEqual(response.status_code, 404)
        self.assertFalse(Submission.objects.exists())

    def test_anonymous_request_gets_401(self):
        response = self.client.post(self.url(), {}, content_type='application/json')

        self.assertEqual(response.status_code, 401)

    def test_submissions_are_rate_limited(self):
        for _ in range(20):
            self.submit(self.student)

        self.assertEqual(self.submit(self.student).status_code, 429)


class MyAttemptsTests(SubmissionTestCase):
    def test_student_sees_only_their_own_attempts_newest_first(self):
        self.submit(self.student, code='print(1)')
        self.submit(self.student, code='print(2)')
        self.submit(self.classmate, code='secret()')

        self.client.force_login(self.student)
        attempts = self.client.get(self.url()).json()

        self.assertEqual([a['code'] for a in attempts], ['print(2)', 'print(1)'])

    def test_instructor_cannot_list_through_student_endpoint(self):
        self.client.force_login(self.teacher)

        self.assertEqual(self.client.get(self.url()).status_code, 403)

    def test_course_assignment_list_shows_own_attempt_count(self):
        self.submit(self.student)
        self.submit(self.student)
        self.submit(self.classmate)
        self.client.force_login(self.student)

        [assignment] = self.client.get(f'/courses/{self.course.id}/assignments').json()

        self.assertEqual(assignment['attempt_count'], 2)

    def test_instructor_list_has_no_attempt_count(self):
        self.client.force_login(self.teacher)

        [assignment] = self.client.get(f'/courses/{self.course.id}/assignments').json()

        self.assertIsNone(assignment['attempt_count'])


class DailyProgressTests(SubmissionTestCase):
    def progress(self, user=None):
        self.client.force_login(user or self.student)
        response = self.client.get('/progress')
        self.assertEqual(response.status_code, 200)
        return response.json()

    def attempt_at(self, when, assignment=None, student=None):
        submission = Submission.objects.create(
            assignment=assignment or self.assignment,
            student=student or self.student,
            attempt_number=Submission.objects.count() + 1,
        )
        # submitted_at is auto_now_add, so it is moved after creation.
        Submission.objects.filter(id=submission.id).update(submitted_at=when)

    def test_new_student_has_no_streak_and_open_tasks(self):
        body = self.progress()

        self.assertEqual(body['streak_days'], 0)
        self.assertFalse(body['practiced_today'])
        self.assertEqual(len(body['week']), 7)
        self.assertEqual([t['title'] for t in body['tasks']], ['Hello world'])
        self.assertEqual((body['completed_tasks'], body['total_tasks']), (0, 1))

    def test_submitting_marks_the_task_done_and_today_practiced(self):
        self.submit(self.student)

        body = self.progress()

        self.assertTrue(body['practiced_today'])
        self.assertEqual(body['streak_days'], 1)
        self.assertTrue(body['tasks'][0]['is_done'])
        self.assertEqual(body['week'][-1]['submissions'], 1)
        self.assertEqual(body['completed_tasks'], 1)

    def test_tasks_include_only_published_work_in_own_courses(self):
        self.make('Draft', status=Assignment.Status.DRAFT)
        self.make('Closed', status=Assignment.Status.CLOSED)
        self.make('Elsewhere', course=self.other_course)

        titles = [t['title'] for t in self.progress()['tasks']]

        self.assertEqual(titles, ['Hello world'])

    def test_tasks_are_sorted_by_deadline_and_flag_overdue(self):
        self.make('Due soon', due_in_days=1)
        overdue = self.make('Overdue', due_in_days=1)
        Assignment.objects.filter(id=overdue.id).update(due_at=timezone.now() - timedelta(hours=1))

        tasks = self.progress()['tasks']

        self.assertEqual([t['title'] for t in tasks], ['Overdue', 'Due soon', 'Hello world'])
        self.assertTrue(tasks[0]['is_overdue'])
        self.assertFalse(tasks[1]['is_overdue'])

    def test_streak_counts_consecutive_days_up_to_yesterday(self):
        now = timezone.now()
        for days_ago in (1, 2, 3, 5):
            self.attempt_at(now - timedelta(days=days_ago))

        body = self.progress()

        # Today is not done yet, but the 3-day streak is still alive.
        self.assertEqual(body['streak_days'], 3)
        self.assertFalse(body['practiced_today'])

    def test_classmates_attempts_do_not_count(self):
        self.submit(self.classmate)

        body = self.progress()

        self.assertEqual(body['streak_days'], 0)
        self.assertFalse(body['tasks'][0]['is_done'])

    def test_day_starts_at_midnight_in_almaty_not_utc(self):
        # 23:30 in Almaty is 18:30 UTC the same day; 00:30 the next day in
        # Almaty is still the previous day in UTC.
        late_evening = datetime(2026, 11, 16, 23, 30, tzinfo=ALMATY)
        just_after_midnight = datetime(2026, 11, 17, 0, 30, tzinfo=ALMATY)
        self.attempt_at(late_evening)
        self.attempt_at(just_after_midnight)

        with mock.patch('django.utils.timezone.now', return_value=datetime(2026, 11, 17, 12, tzinfo=ALMATY)):
            body = self.progress()

        self.assertEqual(body['today'], '2026-11-17')
        self.assertTrue(body['practiced_today'])
        self.assertEqual(body['streak_days'], 2)
        self.assertEqual([d['submissions'] for d in body['week'][-2:]], [1, 1])


class StreakTests(TestCase):
    def test_streak_rules(self):
        today = datetime(2026, 11, 17).date()
        day = lambda n: today - timedelta(days=n)  # noqa: E731

        self.assertEqual(_streak(set(), today), 0)
        self.assertEqual(_streak({day(0)}, today), 1)
        self.assertEqual(_streak({day(0), day(1), day(2)}, today), 3)
        self.assertEqual(_streak({day(1), day(2)}, today), 2)  # alive until tonight
        self.assertEqual(_streak({day(2), day(3)}, today), 0)  # a missed day ends it


class XpRuleTests(SimpleTestCase):
    DAY = date(2026, 12, 1)

    def facts(self, number, passed, tests=4, assignment=1, day=None):
        return AttemptFacts(assignment, number, day or self.DAY, passed, tests)

    def test_no_attempts_is_level_one(self):
        xp = compute_xp([])
        self.assertEqual((xp.total, xp.level, xp.level_start, xp.next_level_at), (0, 1, 0, 50))

    def test_improvement_and_mastery_are_paid_once(self):
        xp = compute_xp([self.facts(1, 1), self.facts(2, 3), self.facts(3, 4), self.facts(4, 4, day=date(2026, 12, 2))])

        self.assertEqual(xp.practice, 40)
        # 1 + 2 + 1 newly passed tests; passing again pays nothing.
        self.assertEqual(xp.improvement, 4 * 5)
        self.assertEqual(xp.mastery, 25)
        self.assertEqual((xp.total, xp.level, xp.next_level_at), (85, 2, 200))

    def test_practice_is_capped_per_assignment_per_day(self):
        xp = compute_xp([self.facts(n, 0) for n in range(1, 11)])

        self.assertEqual(xp.practice, 30)

    def test_attempt_order_matters_not_the_input_order(self):
        attempts = [self.facts(2, 4), self.facts(1, 2)]
        self.assertEqual(compute_xp(attempts), compute_xp(list(reversed(attempts))))

    def test_assignment_without_tests_gives_no_mastery(self):
        self.assertEqual(compute_xp([self.facts(1, 0, tests=0)]).mastery, 0)

    def test_levels(self):
        self.assertEqual([level_for(xp) for xp in (0, 49, 50, 199, 200, 450)], [1, 1, 2, 2, 3, 4])


class ProgressXpTests(SubmissionTestCase):
    def test_progress_reports_xp_from_test_results(self):
        test = TestCaseModel.objects.create(
            assignment=self.assignment, name='t', visibility=TestCaseModel.Visibility.HIDDEN, expected_output='1'
        )
        self.submit(self.student)
        submission = Submission.objects.get()
        TestResult.objects.create(submission=submission, test_case=test, passed=True)

        self.client.force_login(self.student)
        xp = self.client.get('/progress').json()['xp']

        self.assertEqual((xp['practice'], xp['improvement'], xp['mastery'], xp['total']), (10, 5, 25, 40))
        self.assertEqual(xp['level'], 1)

    def test_classmates_do_not_share_xp(self):
        self.submit(self.classmate)

        self.client.force_login(self.student)
        self.assertEqual(self.client.get('/progress').json()['xp']['total'], 0)


class AttemptAccessBoundaryTests(SubmissionTestCase):
    """Who may list attempts, and which assignments accept them."""

    ATTEMPT_FIELDS = {
        'id', 'attempt_number', 'status', 'submitted_at', 'language', 'code', 'passed_count', 'test_count',
        'results', 'feedback', 'grade',
    }

    def list_as(self, user, assignment=None):
        self.client.force_login(user)
        return self.client.get(self.url(assignment))

    def test_anonymous_user_cannot_list_attempts(self):
        response = self.client.get(self.url())

        self.assertEqual(response.status_code, 401)

    def test_student_cannot_list_attempts_of_unenrolled_course(self):
        self.submit(self.student, code='print("mine")')

        response = self.list_as(self.outsider)

        self.assertEqual(response.status_code, 403)
        self.assertNotIn('mine', response.content.decode())

    def test_archived_assignment_is_not_found_for_listing_or_submitting(self):
        archived = self.make('Archived', status=Assignment.Status.ARCHIVED)

        listed = self.list_as(self.student, archived)
        submitted = self.submit(self.student, archived)

        self.assertEqual((listed.status_code, submitted.status_code), (404, 404))
        self.assertFalse(Submission.objects.exists())

    def test_student_still_sees_own_attempts_after_assignment_is_closed(self):
        self.submit(self.student, code='print(1)')
        Assignment.objects.filter(id=self.assignment.id).update(status=Assignment.Status.CLOSED)

        response = self.list_as(self.student)

        self.assertEqual(response.status_code, 200)
        self.assertEqual([attempt['code'] for attempt in response.json()], ['print(1)'])

    def test_student_without_attempts_gets_an_empty_list(self):
        self.submit(self.classmate)

        response = self.list_as(self.student)

        self.assertEqual((response.status_code, response.json()), (200, []))

    def test_attempt_response_has_only_expected_fields(self):
        self.submit(self.student)

        [attempt] = self.list_as(self.student).json()

        self.assertEqual(set(attempt), self.ATTEMPT_FIELDS)
        self.assertIsNone(attempt['grade'])

    def test_course_assignment_list_never_shows_classmates_attempt_count(self):
        self.submit(self.classmate)
        self.submit(self.classmate)
        self.client.force_login(self.student)

        [assignment] = self.client.get(f'/courses/{self.course.id}/assignments').json()

        self.assertEqual(assignment['attempt_count'], 0)


class SubmissionConstraintTests(SubmissionTestCase):
    """Database rules that protect attempt history."""

    def attempt(self, number=1, student=None):
        return Submission.objects.create(
            assignment=self.assignment, student=student or self.student, attempt_number=number
        )

    def test_attempt_number_must_be_at_least_one(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            self.attempt(number=0)

        self.assertFalse(Submission.objects.exists())

    def test_student_cannot_have_two_attempts_with_the_same_number(self):
        self.attempt(number=1)

        with self.assertRaises(IntegrityError), transaction.atomic():
            self.attempt(number=1)

        self.assertEqual(Submission.objects.count(), 1)

    def test_two_students_may_each_have_attempt_one(self):
        self.attempt(number=1)
        self.attempt(number=1, student=self.classmate)

        self.assertEqual(Submission.objects.filter(attempt_number=1).count(), 2)

    def test_attempt_cannot_have_two_files_with_the_same_path(self):
        submission = self.attempt()
        SubmissionFile.objects.create(submission=submission, path='main.py', content='print(1)')

        with self.assertRaises(IntegrityError), transaction.atomic():
            SubmissionFile.objects.create(submission=submission, path='main.py', content='print(2)')

        self.assertEqual(submission.files.count(), 1)

    def test_attempt_has_at_most_one_result_per_test(self):
        submission = self.attempt()
        test_case = TestCaseModel.objects.create(assignment=self.assignment, name='Example')
        TestResult.objects.create(submission=submission, test_case=test_case, passed=True)

        with self.assertRaises(IntegrityError), transaction.atomic():
            TestResult.objects.create(submission=submission, test_case=test_case, passed=False)

        self.assertEqual(submission.test_results.count(), 1)

    def test_result_runtime_cannot_be_negative(self):
        submission = self.attempt()
        test_case = TestCaseModel.objects.create(assignment=self.assignment, name='Example')

        with self.assertRaises(IntegrityError), transaction.atomic():
            TestResult.objects.create(submission=submission, test_case=test_case, passed=True, runtime_ms=-1)

        self.assertFalse(TestResult.objects.exists())
