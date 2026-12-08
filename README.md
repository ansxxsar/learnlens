# LearnLens

LearnLens is an AI-assisted formative assessment platform for introductory programming courses. It helps students understand mistakes immediately after submitting code and helps instructors reduce repetitive grading work while retaining oversight of assessment criteria and final decisions.

## Problem

Programming instructors often review many similar submissions, repeat the same explanations, and struggle to provide detailed feedback quickly. Students may receive feedback too late to use it, see only a score, or fail to understand how their skills develop across a semester.

## Proposed solution

For the first release, LearnLens focuses on one complete learning cycle:

1. An instructor creates a programming assignment, rubric, and automated tests.
2. A student chooses a language (Python, Java, C++, JavaScript, HTML, or CSS) and submits code.
3. The platform runs the code in an isolated execution environment.
4. Deterministic tests produce objective evidence about correctness.
5. An AI feedback service converts that evidence into personalized, rubric-aligned guidance without directly giving away the final solution.
6. The student answers a short reflection or reinforcement question and may resubmit.
7. The student and instructor dashboards update progress and common-error analytics.

## Target users

- Students in introductory programming courses (Python, Java, C++, JavaScript, HTML, or CSS)
- Instructors and teaching assistants managing programming assignments

## MVP scope

The MVP will include authentication and role-based access, assignment creation, code submission in Python, Java, C++, JavaScript, HTML, or CSS, isolated test execution, rubric-aligned AI feedback, resubmission history, short post-submission questions, XP and level progress, and instructor analytics.

The MVP will not include a native mobile application, languages beyond Python, Java, C++, JavaScript, HTML, and CSS, a complete learning-management system, real-time multiplayer features, or fully automatic final grading. The web interface will be responsive and usable on laptops and phones.

## Success indicators

- Students receive feedback shortly after submission.
- Students can identify what failed and what concept to review.
- Instructors spend less time on repetitive first-pass feedback.
- Feedback is grounded in test results and the instructor's rubric.
- Students can see improvement across attempts and over the semester.

## Repository documents

- [specifications.md](specifications.md) — product requirements, roles, user stories, and acceptance criteria
- [development.md](development.md) — architecture, milestones, workflow, testing, and risks
- [agents.md](agents.md) — rules for AI coding assistants contributing to the repository
- [docs/TESTING.md](docs/TESTING.md) — how to run the backend and frontend tests, what they cover, and known gaps

## Technology

- Frontend: React, TypeScript, and Vite
- Backend API: Django and Django REST Framework
- Background jobs: Celery and Redis
- Database: PostgreSQL
- Code execution: one throwaway Docker container per test, with no network and strict CPU, memory,
  process, file and time limits ([backend/execution/runner.py](backend/execution/runner.py))
- Feedback: deterministic rules that always work, plus optional AI feedback (Claude) that is checked
  against the test evidence and falls back to the rules on any problem
  ([backend/feedback/](backend/feedback/))

## What works today

| Area | Status |
|---|---|
| Sign-in, registration (`@sdu.edu.kz`), profile, course roles | Done |
| Assignments, rubric, public and hidden tests, publish / close / archive | Done (courses and enrollments are created in the admin site or with `seed_demo`) |
| Submissions in Python, Java, C++ and JavaScript run in isolated containers | Done; HTML and CSS are stored but not checked yet |
| Feedback: strengths, issues and one next step, linked to tests, criteria and code lines | Done (rules); AI wording when enabled |
| Attempt history and comparison | Done |
| Gradebook: suggested points, approval, override with a recorded reason, audit log | Done |
| Practice XP, levels, streaks and daily tasks (separate from grades) | Done |
| Class summary for teachers: completion, attempts, failing criteria, common mistakes | Done |
| Reinforcement questions, skill mastery, achievements | Not built (see Known limitations) |

## Local stack (Docker Compose)

The full product, including code execution, runs locally with Docker Desktop (Windows, macOS or Linux).

```powershell
# 1. Runner images, once (the worker starts these for every test)
docker pull python:3.12-alpine
docker pull node:22-alpine
docker pull eclipse-temurin:21-jdk-alpine
docker build -t learnlens-runner-cpp:1 -f backend/execution/images/cpp.Dockerfile backend/execution/images

# 2. Settings: copy the template and set DJANGO_SECRET_KEY and POSTGRES_PASSWORD
Copy-Item .env.example .env

# 3. Start PostgreSQL, Redis, the app and the worker: http://localhost:8000
docker compose up --build -d

# 4. Demo course DEMO101 with a teacher and two students (choose a strong password)
docker compose exec -e DEMO_PASSWORD="<password>" web python manage.py seed_demo
docker compose exec web python manage.py createsuperuser   # admin site, optional
```

Demo accounts: `demo.teacher@sdu.edu.kz`, `demo.student1@sdu.edu.kz`, `demo.student2@sdu.edu.kz`, all
with the password given to `seed_demo`. The teacher sees the published "Sum of two numbers" assignment
(public and hidden tests) and a draft to publish.

Only the worker container gets the Docker socket, because it starts the runner containers; the web
container never does. That is fine for local use and demonstrations; production needs a separate,
hardened worker host (see [development.md](development.md)).

### AI feedback (optional)

Set `AI_FEEDBACK_ENABLED=True` and `ANTHROPIC_API_KEY` in `.env`, then `docker compose up -d`. The
worker then asks Claude to explain each attempt. The model receives the assignment, rubric, the
student's code and **public** test details only; hidden tests are sent as a verdict, and no names or
emails are sent. An answer is used only if it is valid JSON, has confidence ≥ 0.7, references only this
attempt's tests, criteria and lines, has exactly one next step and contains no code blocks. Anything else,
including a timeout after 20 seconds, keeps the rule-based feedback. Every AI feedback stores its model
and prompt version and adds an audit log entry.

## Deployment (Render)

LearnLens deploys as one Render web service: Django serves the API, the admin site and the built
frontend. [render.yaml](render.yaml) describes it as a Blueprint; to set it up by hand instead, use:

| Setting | Value |
|---|---|
| Runtime | Python 3 |
| Build command | `pip install -r backend/requirements.txt && npm run build` |
| Start command | `npm start` |
| Health check path | `/health` |

- `npm run build` builds the frontend and collects static files. `npm start` applies migrations and
  starts gunicorn on `$PORT`.
- Set the environment variables listed in [backend/.env.example](backend/.env.example): at least
  `DJANGO_SECRET_KEY` and `DATABASE_URL` (a Render PostgreSQL internal URL). Leave `DJANGO_DEBUG` unset.
- `GET /health` answers `{"status": "ok"}` without sign-in and reveals no infrastructure details.
- The code execution worker needs Docker, which Render web services do not provide, so submitted
  attempts stay `queued` until a worker runs somewhere with Docker (see [backend/README.md](backend/README.md)).
  Use the [local stack](#local-stack-docker-compose) to show the complete flow.
- Uploaded profile photos are stored on the service's disk, which Render resets on every deploy unless a
  persistent disk is mounted at `DJANGO_MEDIA_ROOT`.

## Tests

```powershell
cd backend; .venv\Scripts\python manage.py test   # needs PostgreSQL; runner tests also need Docker and the images
cd frontend; npm run build; npm run lint
```

## Known limitations

- Reinforcement questions, skill mastery and achievements (FR-18, FR-20) are not built.
- HTML and CSS attempts are stored but not checked.
- Courses, sections and enrollments are managed in the admin site; students cannot join a course
  themselves.
- Sign-in has rate limits but no per-account lockout, sessions use Django's default lifetime, an
  assignment can be published without tests, and submissions after the due date are accepted
  (SRS FR-03, NFR-S5, FR-09, FR-11).
- Submission statuses are `queued`, `running`, `completed` and `failed` (the SRS names `tested` and
  `feedback_ready`); feedback is ready when an attempt is `completed`.
- Registration does not verify email ownership yet.

## Project status

The MVP vertical slice is implemented: an instructor publishes an assignment with a rubric and tests,
students submit code that runs in isolated containers, receive evidence-based feedback, resubmit and see
their practice progress, and the instructor reviews attempts, approves grades and sees a class summary.

## Team

- **Team member 1:** Ansar Murat  
- **Team member 2:** Ardak Artykbayeva

## Repository

**GitHub Classroom URL:** https://github.com/ansxxsar/learnlens

## License

This repository is created for academic coursework. A software license will be selected before public distribution.
