# Testing LearnLens

This page explains how to run the automated tests, what they cover, and what they do not cover yet.

## Requirements

| Tool | Version | Used for |
|---|---|---|
| Python | 3.12 (production uses 3.12.5, see `render.yaml`) | Backend tests |
| PostgreSQL | A running server; tested locally with PostgreSQL 18 | Backend tests |
| Node.js | 22.12 or newer (see the root `package.json`); tested with 26.10 | Frontend tests |
| Docker | Optional | The 11 sandbox security tests, which are skipped without it |

## Backend (Django + DRF)

### Database

The tests use the same PostgreSQL engine as production. Django creates a separate database called
`test_<POSTGRES_DB>` (by default `test_learnlens`) and drops it after the run, so the development data is not
touched. The database user needs the `CREATEDB` permission.

Do not switch the tests to SQLite. Check constraints, time-zone date truncation (daily streaks) and
integrity errors behave differently there, so tests could pass on SQLite and still fail in production.

**Option A: a local PostgreSQL server (recommended).** Fill in `POSTGRES_*` in `backend/.env` (copy it from
`backend/.env.example`), then grant the user permission to create the test database:

```sh
psql -d postgres -c 'ALTER ROLE learnlens CREATEDB;'
```

**Option B: a disposable Docker container.** Start a container, then set `POSTGRES_HOST=localhost`,
`POSTGRES_USER=learnlens`, `POSTGRES_PASSWORD=<the password you chose>` and `POSTGRES_DB=learnlens` in
`backend/.env`:

```sh
docker run --rm -d --name learnlens-test-db -p 5432:5432 \
  -e POSTGRES_USER=learnlens -e POSTGRES_PASSWORD=<choose-one> -e POSTGRES_DB=learnlens postgres:18
```

### Commands

```sh
cd backend
python -m venv .venv && .venv/bin/pip install -r requirements.txt   # first time only
.venv/bin/python manage.py test --noinput                           # everything (about 3 minutes)
.venv/bin/python manage.py test --noinput courses                   # one app
.venv/bin/python manage.py test --noinput -k Boundary               # tests whose name matches
```

`--noinput` lets Django replace a test database left over from an interrupted run without asking.

Test logs include one traceback, `runner unavailable for submission ...`. It is expected: the test
`test_runner_failure_marks_the_attempt_failed` simulates Docker being down.

## Frontend (React + TypeScript + Vite)

```sh
cd frontend
npm ci              # first time only
npm test            # runs every test once (Vitest + React Testing Library + jsdom)
npm run test:watch  # reruns tests when files change
npm run lint        # oxlint
```

Test files sit next to the code they test (`Foo.tsx` → `Foo.test.tsx`). The shared setup is in
`src/test/setup.ts`, and invented test data is in `src/test/fixtures.ts`.

The tests make no network calls. Tests of code that uses the API replace `services/api.ts` with `vi.mock`.

## What is tested

Results of the last full run: **backend 266 tests, 255 passed, 11 skipped, 0 failed. Frontend 85 tests, 85
passed.**

| Layer | Backend | Frontend | Total |
|---|---|---|---|
| Unit: logic, models, services and stores, without HTTP | 63 | 37 | 100 |
| Component: rendered UI, driven like a user | — | 48 | 48 |
| API: HTTP requests through the Django test client | 192 | — | 192 |
| Sandbox integration: real Docker containers (skipped without Docker) | 11 | — | 11 |
| End-to-end: browser against the running app | 0 | 0 | 0 |
| **Total** | **266** | **85** | **351** |

Some backend classes mix layers. Each class is counted in the layer most of its tests belong to.

### Backend, by area

| Area | File: classes | Covers |
|---|---|---|
| Accounts and auth | `accounts/tests.py`: `SignInTests`, `RegisterTests`, `AccountTypeTests`, `SignOutTests`, `MeTests`, `ProfileUpdateTests`, `ChangePasswordTests`, `ProfilePhotoTests` (65) | Sessions, CSRF, rate limits, SDU-only registration, account types, profile, password, photo upload safety |
| Courses and assignments | `courses/tests.py`: `CourseSetupConstraintTests`, `CoursePermissionTests`, `MyCoursesApiTests`, `CourseAssignmentsApiTests`, `RubricAndTestsApiTests`, `StudentAccessBoundaryApiTests` (78) | Database constraints, course-role permissions, own courses only, section isolation, assignment status rules, hidden tests never reach students, response field allowlists, empty lists, anonymous 401, unknown course id answers like a foreign one |
| Submissions and progress | `submissions/tests.py`: `SubmitTests`, `MyAttemptsTests`, `AttemptAccessBoundaryTests`, `DailyProgressTests`, `StreakTests`, `SubmissionConstraintTests` (39) | Attempt numbering, closed, draft and archived work, own attempts only, attempt field allowlist, database constraints, daily streaks in Almaty time |
| Execution pipeline | `execution/tests.py`: see below (29) | Output judging, the job pipeline with the runner mocked, queueing, hidden-result redaction, Docker sandbox |
| Rule-based feedback | `feedback/tests.py`: see below (24) | Deterministic feedback rules, hidden data never quoted, failure isolation |
| Grading | `grading/tests.py`: see below (23) | Suggested points, gradebook, section isolation, review, approval with reasons, audit log |
| Config | `config/tests.py`: `HealthTests`, `SpaIndexTests`, `DatabaseUrlTests` (8) | Health check, frontend fallback route, `DATABASE_URL` parsing |

#### Execution, Celery, feedback and grading: existing tests, unchanged in this PR

All listed tests passed in the last run, except the `RunnerSecurityTests`, which were **skipped** because Docker
was not available.

- `execution/tests.py`
  - `GradingTests` (output judging): `test_line_end_spaces_and_final_blank_lines_are_ignored`,
    `test_leading_spaces_and_inner_blank_lines_matter`, `test_matching_output_passes`, `test_verdicts`,
    `test_compile_error_keeps_the_compiler_message`, `test_slow_compile_is_a_compile_error`
  - `ExecuteSubmissionTests` (pipeline, `run_code` mocked): `test_every_test_is_run_and_stored`,
    `test_runner_failure_marks_the_attempt_failed`, `test_attempt_not_queued_is_skipped`, `test_html_is_not_run`,
    `test_rerun_replaces_old_results`, `test_assignment_without_tests_completes_with_no_results`
  - `QueueingTests` (Celery hand-off, broker mocked): `test_attempt_is_queued_after_it_is_saved`,
    `test_broker_outage_keeps_the_attempt_queued`, `test_requeue_command_resends_queued_and_failed_attempts`
  - `StudentResultsApiTests`: `test_public_result_shows_output_and_hidden_shows_only_the_verdict`,
    `test_compiler_message_is_shown_even_for_hidden_tests`, `test_queued_attempt_has_no_results_yet`
  - `RunnerSecurityTests` (real containers, **skipped without Docker**): `test_each_language_reads_input_and_prints`,
    `test_compile_error_returns_the_compiler_message`, `test_network_is_disabled`,
    `test_root_filesystem_is_read_only_and_host_is_not_mounted`, `test_code_runs_as_an_unprivileged_user`,
    `test_worker_secrets_are_not_passed_to_the_container`, `test_infinite_loop_is_stopped_at_the_time_limit`,
    `test_memory_is_limited`, `test_process_count_is_limited`, `test_endless_output_is_cut_off`,
    `test_large_files_cannot_be_written`
- `feedback/tests.py`
  - `ParsingTests`: `test_cpp_and_java_compiler_messages`, `test_python_traceback_gives_exception_and_line`,
    `test_python_syntax_error_is_its_own_category`, `test_java_and_javascript_exceptions`
  - `DiagnoseOutputTests`: `test_common_mistakes_are_named`, `test_values_are_quoted_only_when_asked`
  - `BuildFeedbackTests`: `test_no_results_gives_no_feedback`, `test_all_passing`,
    `test_every_draft_ends_with_exactly_one_next_step`, `test_compile_error_is_reported_once_with_its_line`,
    `test_same_crash_in_many_tests_is_grouped`, `test_public_wrong_answer_explains_the_difference`,
    `test_hidden_failures_after_passing_examples_point_to_edge_cases`, `test_hidden_test_data_never_appears`,
    `test_public_crash_message_is_quoted_only_in_detailed`, `test_hint_depth_gives_only_the_next_step`,
    `test_progress_since_the_previous_attempt_is_a_strength`, `test_criterion_whose_tests_all_pass_is_a_strength`,
    `test_untested_criteria_become_the_next_step_when_all_pass`
  - `StoredFeedbackTests`: `test_feedback_is_stored_after_the_tests_run`,
    `test_api_shows_feedback_without_hidden_data`, `test_items_link_to_the_criterion_and_the_code_line`,
    `test_a_feedback_bug_does_not_undo_the_results`, `test_no_feedback_without_tests`
- `grading/tests.py`
  - `SuggestPointsTests`: `test_points_follow_the_weight_of_passed_tests`, `test_untested_criterion_has_no_suggestion`,
    `test_attempt_whose_tests_did_not_run_gets_zero_for_tested_criteria`
  - `GradebookTests`: `test_teacher_sees_students_assignments_and_latest_attempt`,
    `test_students_without_attempts_have_no_cell`, `test_no_review_needed_when_every_criterion_is_tested`,
    `test_only_instructors_of_the_course_can_open_it`, `test_section_teacher_sees_only_their_section`,
    `test_new_attempt_after_grading_marks_the_grade_outdated`
  - `ReviewTests`: `test_teacher_sees_code_hidden_results_and_suggestions`, `test_students_cannot_open_the_review`,
    `test_section_teacher_cannot_review_another_section`, `test_attempt_is_not_found_through_another_assignment`
  - `ApproveGradeTests`: `test_student_sees_nothing_before_approval`,
    `test_approving_saves_scores_and_shows_the_grade_to_the_student`, `test_untested_criterion_needs_points`,
    `test_changing_a_suggestion_needs_a_reason`, `test_points_cannot_exceed_the_maximum`,
    `test_criterion_of_another_assignment_is_rejected`, `test_attempt_still_running_cannot_be_graded`,
    `test_approval_is_audited_without_personal_text`, `test_approving_again_replaces_the_scores_and_keeps_both_logs`,
    `test_students_cannot_approve`

### Frontend

| Layer | File | Covers |
|---|---|---|
| Unit | `data/languages.test.ts` | The six languages match the backend, with no duplicates and readable labels |
| Unit | `utils/drafts.test.ts` | Unsent code is kept per assignment in sessionStorage only, cleared on demand, and survives blocked storage |
| Unit | `utils/attempts.test.ts` | Attempt comparison (fixed, broken, added and removed tests), previous run, approved grade |
| Unit | `utils/testResults.test.ts`, `utils/grading.test.ts` | Pending attempts, gradebook cell states, point formatting |
| Unit | `store/useAppStore.test.ts` | Sign-in success and errors, session check, sign-out clears student data and drafts, failed sign-out, progress loading, theme |
| Component | `SubmissionForm.test.tsx` | Language choice, empty and whitespace-only code refused, typing and submitting, saving state, server errors, saved attempt, Close, discarding a draft |
| Component | `FeedbackPanel.test.tsx` | Feedback groups, empty groups hidden, jump to line, rubric reference, "not a grade" note |
| Component | `CourseAssignmentItem.test.tsx` | Student submit and resubmit, closed work, no instructor controls for students, instructor status actions, busy state, archived work |
| Component | `CourseCard.test.tsx` | Teacher names or student count by role, plurals, missing section or teacher, course link |
| Component | `DailyProgressPanel.test.tsx` | Streak messages, empty and all-done states, overdue tasks, at most five tasks shown, progress bar, week view |
| Component | `MyCoursesContainer.test.tsx` | Loading, list, empty and error states, with `services/api.ts` mocked |

## What is not tested yet, and why

### Not built yet (planned, not tested)

- **AI (LLM) feedback.** Feedback is rule-based only, and the database refuses `source='ai'` rows. Contract
  tests and fallback tests are planned once an AI service exists.
- **XP, levels, achievements and skill mastery.**
- **Instructor cohort analytics.**
- **Reinforcement questions.**
- **Static checks for HTML and CSS submissions.** These attempts are stored and marked completed without running.

### Planned but not in this suite

- **End-to-end browser test** (open dashboard → open course → submit code → see feedback). The "see feedback" step
  needs Redis, a Celery worker and Docker. Without them, attempts stay queued.
- **The code editor (CodeMirror).** In `SubmissionForm` tests it is replaced by a plain text box, because CodeMirror
  cannot be typed into under jsdom. Its behaviour (keyboard handling, "Show line", syntax highlighting) is not
  tested.
- **Most containers, pages and hooks**, for example `SubmissionContainer`, `CourseContainer`,
  `AttemptReviewContainer` and the gradebook. Only `MyCoursesContainer` is tested.
- **`services/api.ts` itself.** Its error parsing (`toApiError`), field mapping and timeouts are mocked away in
  every test and have no tests of their own.
- **CI.** There is no automated pipeline yet. A GitHub Actions workflow with a PostgreSQL service is the natural
  next step.

### Known gaps

**Execution sandbox.** `RunnerSecurityTests` exist, but they were **skipped** in every run made for this suite
(no Docker), and no CI runs them. Treat sandbox safety as *written, not verified*, until they run on a machine
with Docker and the runner images (see `backend/README.md`). Even when they run, they do not cover:

- **CPU limit** (`--cpus 1`): no test checks it.
- **Hostile code in Java, C++ and JavaScript**: only Python is used for network, filesystem, memory, fork-bomb,
  output and file-size tests. Other languages are checked only for reading input and printing.
- **Network**: only an outgoing TCP connection to an IP address is tested. DNS lookups and UDP are not.
- **Dropped Linux capabilities and `no-new-privileges`**: not checked directly.
- **Open-files limit** (`nofile`): not tested.
- **Real compile timeout and container start-up timeout**: only judged from a mocked outcome, never triggered in a
  real container.
- **Docker command flags**: no unit test checks the generated `docker run` arguments, which would catch a removed
  flag without needing Docker.

**Celery.** The task is never run through a real broker or worker. Tests mock `run_submission.delay` and call
`execute_submission` directly. `acks_late` redelivery and two workers claiming the same attempt at once are not
tested.

**Feedback and grading.** Covered at the rule and API level, as listed above. No known gaps beyond AI feedback
not existing yet.

**Student assignment visibility.** In the sanity check below, only one test failed when students could see draft
and archived assignments in the course list. The rule is guarded, but by a single test.

## Sanity check

To check that the tests can fail, one rule was broken on purpose on each side, the suite was run, and the code
was restored. The broken versions were never committed.

| Broken rule | Tests that failed | After restoring |
|---|---|---|
| Backend: removed the `status__in=STUDENT_VISIBLE_STATUSES` filter in `courses/selectors.py:get_course_assignments`, so students would see draft and archived work | 1 of 117 (courses + submissions): `courses.tests.CourseAssignmentsApiTests.test_student_sees_only_published_and_closed_assignments` | All pass |
| Frontend: removed the empty-code check (`if (!code.trim())`) in `SubmissionForm` | 3 of 85: `refuses to submit empty code and explains why`, `refuses to submit code that is only whitespace`, `hides the empty-code error as soon as the student types` | 85 of 85 pass |

The third frontend test passed in the first sanity run, because it never checked that the error appeared before
typing. It was tightened, and it now fails when the check is broken.

## How to add a test

1. **Name it after behaviour**, not the function: `test_student_cannot_see_assignments_of_unenrolled_course`, or
   `it("refuses to submit empty code and explains why")`.
2. **Use Arrange / Act / Assert.** Set up data, do one thing, and check the result. Separate the three with blank
   lines. Every test must have an assertion that would fail if the behaviour broke. Try breaking the code once to
   be sure.
3. **Backend.** Add the test to the app's `tests.py`. Use `APITestCase` or `TestCase`, and reuse the class
   helpers (`enroll`, `make`, `submit`). Use invented names and `@sdu.edu.kz` or `@example.com` addresses, never
   real student data. Wrap expected database errors in `with self.assertRaises(IntegrityError),
   transaction.atomic():`.
4. **Frontend.** Put `Foo.test.tsx` next to `Foo.tsx`. Import `describe`, `it`, `expect` and `vi` from `vitest`.
   Query by role and accessible name (`getByRole("button", { name: "Submit solution" })`), and act with
   `userEvent`. Build data with `src/test/fixtures.ts`. Mock `services/api.ts` with `vi.mock`, never call the
   real API.
5. **Run everything before committing**: `npm run lint && npm test` in `frontend`, and
   `.venv/bin/python manage.py test --noinput` in `backend`.
