"""Creates a small, clearly fake course for demonstrations.

Running it again updates the same records instead of adding new ones. It never
touches anything outside the DEMO101 course and the demo.* accounts.

Security: there is no default password. It must be passed with --password or the
DEMO_PASSWORD environment variable, and it must pass Django's password validators,
so a deployment never gets demo accounts with a well-known password by accident.
"""

import os
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from courses.models import Assignment, Course, CourseSection, Enrollment, RubricCriterion, TestCase

COURSE_CODE = 'DEMO101'
TEACHER = ('demo.teacher@sdu.edu.kz', 'Demo Teacher')
STUDENTS = [
    ('demo.student1@sdu.edu.kz', 'Demo Student One'),
    ('demo.student2@sdu.edu.kz', 'Demo Student Two'),
]

SUM_INSTRUCTIONS = (
    'Read two integers a and b separated by a space from standard input and print their sum.\n\n'
    'Example: input "2 3" prints "5".'
)
VOWELS_INSTRUCTIONS = (
    'Read one line of text and print how many vowels (a, e, i, o, u, in any letter case) it contains.'
)


class Command(BaseCommand):
    help = 'Creates or updates the DEMO101 demonstration course with a teacher, two students and assignments.'

    def add_arguments(self, parser):
        parser.add_argument('--password', help='password for every demo account (or set DEMO_PASSWORD)')

    def handle(self, *args, password=None, **options):
        password = password or os.environ.get('DEMO_PASSWORD')
        if not password:
            raise CommandError('Give a password with --password or the DEMO_PASSWORD environment variable.')
        try:
            validate_password(password)
        except ValidationError as error:
            raise CommandError(' '.join(error.messages)) from error

        with transaction.atomic():
            course, _ = Course.objects.update_or_create(
                code=COURSE_CODE,
                defaults={'title': 'Introduction to Programming (Demo)', 'term': 'Fall 2026'},
            )
            section, _ = CourseSection.objects.get_or_create(course=course, code='01')

            teacher = self._user(*TEACHER, password)
            self._enroll(teacher, course, Enrollment.Role.INSTRUCTOR, section=None)
            for email, name in STUDENTS:
                self._enroll(self._user(email, name, password), course, Enrollment.Role.STUDENT, section=section)

            self._sum_assignment(course)
            self._vowels_assignment(course)

        self.stdout.write(self.style.SUCCESS(f'Demo course {COURSE_CODE} is ready.'))
        self.stdout.write(f'Teacher: {TEACHER[0]}')
        for email, _ in STUDENTS:
            self.stdout.write(f'Student: {email}')

    def _user(self, email, full_name, password):
        user = get_user_model().objects.filter(email=email).first()
        if user is None:
            return get_user_model().objects.create_user(email=email, full_name=full_name, password=password)
        user.full_name = full_name
        user.is_active = True
        user.set_password(password)
        user.save()
        return user

    def _enroll(self, user, course, role, section):
        Enrollment.objects.update_or_create(user=user, course=course, defaults={'role': role, 'section': section})

    def _assignment(self, course, title, **fields):
        assignment, created = Assignment.objects.get_or_create(
            course=course,
            title=title,
            defaults={'due_at': timezone.now() + timedelta(days=14), **fields},
        )
        return assignment, created

    def _sum_assignment(self, course):
        """Published, with public and hidden tests, ready for students to submit."""
        assignment, created = self._assignment(
            course,
            'Sum of two numbers',
            instructions=SUM_INSTRUCTIONS,
            feedback_depth=Assignment.FeedbackDepth.GUIDED,
            status=Assignment.Status.PUBLISHED,
            published_at=timezone.now(),
        )
        if not created:
            return
        correct = RubricCriterion.objects.create(
            assignment=assignment, title='Correct sums', description='Prints the right sum.', max_points=6, position=0
        )
        negative = RubricCriterion.objects.create(
            assignment=assignment,
            title='Negative and large numbers',
            description='Works for any integers.',
            max_points=4,
            position=1,
        )
        public, hidden = TestCase.Visibility.PUBLIC, TestCase.Visibility.HIDDEN
        for name, visibility, stdin, expected, criterion in [
            ('Small numbers', public, '2 3\n', '5\n', correct),
            ('Zeros', public, '0 0\n', '0\n', correct),
            ('Negative numbers', hidden, '-4 9\n', '5\n', negative),
            ('Large numbers', hidden, '1000000000 2000000000\n', '3000000000\n', negative),
        ]:
            TestCase.objects.create(
                assignment=assignment,
                name=name,
                visibility=visibility,
                stdin_input=stdin,
                expected_output=expected,
                criterion=criterion,
            )

    def _vowels_assignment(self, course):
        """A draft, so the teacher can show adding tests and publishing."""
        assignment, created = self._assignment(
            course,
            'Count the vowels',
            instructions=VOWELS_INSTRUCTIONS,
            feedback_depth=Assignment.FeedbackDepth.DETAILED,
        )
        if not created:
            return
        RubricCriterion.objects.create(assignment=assignment, title='Counts vowels', max_points=10, position=0)
