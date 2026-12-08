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

## Planned technology

- Frontend: React, TypeScript, and Vite
- Backend API: Django and Django REST Framework
- Background jobs: Celery and Redis
- Database: PostgreSQL
- Code execution: isolated Docker workers with strict resource and network limits
- AI feedback: provider-independent LLM service grounded in rubrics and test evidence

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
- Uploaded profile photos are stored on the service's disk, which Render resets on every deploy unless a
  persistent disk is mounted at `DJANGO_MEDIA_ROOT`.

## Project status

Lab 1 defines the product vision, MVP scope, requirements, development approach, and repository standards. Implementation begins after requirements review.

## Team

- **Team member 1:** Ansar Murat  
- **Team member 2:** Ardak Artykbayeva

## Repository

**GitHub Classroom URL:** https://github.com/ansxxsar/learnlens

## License

This repository is created for academic coursework. A software license will be selected before public distribution.
