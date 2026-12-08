// Small factories for test data. Every value is invented; nothing here comes
// from real students or courses.
import type {
  CourseAssignment,
  DailyProgress,
  Feedback,
  MyCourse,
  ProgressTask,
  StudentProfile,
  Submission,
  TestResult,
} from "../types";

export const makeCourse = (overrides: Partial<MyCourse> = {}): MyCourse => ({
  id: 1,
  code: "CSS105",
  title: "Introduction to Programming",
  term: "Fall 2026",
  role: "student",
  sectionCode: "01-N",
  instructorNames: ["Teacher One"],
  studentCount: null,
  ...overrides,
});

export const makeAssignment = (
  overrides: Partial<CourseAssignment> = {},
): CourseAssignment => ({
  id: 10,
  title: "Sum two numbers",
  instructions: "Read two numbers and print their sum.",
  status: "published",
  feedbackDepth: "guided",
  dueAt: "2026-12-20T18:00:00Z",
  publishedAt: "2026-12-01T09:00:00Z",
  attemptCount: 0,
  ...overrides,
});

export const makeResult = (overrides: Partial<TestResult> = {}): TestResult => ({
  testName: "Small numbers",
  isHidden: false,
  passed: true,
  errorType: null,
  runtimeMs: 20,
  stdinInput: "2 3\n",
  expectedOutput: "5\n",
  actualOutput: "5\n",
  errorOutput: null,
  ...overrides,
});

export const makeSubmission = (
  overrides: Partial<Submission> = {},
): Submission => {
  const results = overrides.results ?? [makeResult()];
  return {
    id: 100,
    attemptNumber: 1,
    status: "completed",
    submittedAt: "2026-12-08T10:00:00Z",
    language: "python",
    code: "print(5)\n",
    passedCount: results.filter((result) => result.passed).length,
    testCount: results.length,
    feedback: null,
    grade: null,
    ...overrides,
    results,
  };
};

export const makeFeedback = (overrides: Partial<Feedback> = {}): Feedback => ({
  source: "rules",
  summary: "1 of 2 tests passed.",
  items: [],
  ...overrides,
});

export const makeTask = (overrides: Partial<ProgressTask> = {}): ProgressTask => ({
  assignmentId: 10,
  courseId: 1,
  courseCode: "CSS105",
  title: "Sum two numbers",
  dueAt: "2026-12-20T18:00:00Z",
  isDone: false,
  isOverdue: false,
  ...overrides,
});

export const makeProgress = (
  overrides: Partial<DailyProgress> = {},
): DailyProgress => {
  const tasks = overrides.tasks ?? [];
  return {
    today: "2026-12-08",
    streakDays: 0,
    practicedToday: false,
    week: [
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
      "2026-12-06",
      "2026-12-07",
      "2026-12-08",
    ].map((date) => ({ date, submissions: 0 })),
    completedTasks: tasks.filter((task) => task.isDone).length,
    totalTasks: tasks.length,
    // Practice XP of a student who has not practised yet (level 1).
    xp: {
      total: 0,
      level: 1,
      levelStart: 0,
      nextLevelAt: 50,
      practice: 0,
      improvement: 0,
      mastery: 0,
    },
    ...overrides,
    tasks,
  };
};

export const makeProfile = (
  overrides: Partial<StudentProfile> = {},
): StudentProfile => ({
  accountType: "student",
  courses: [],
  photoUrl: null,
  preferredLanguage: null,
  memberSince: "2026-09-01",
  name: "Test Student",
  initials: "TS",
  email: "test.student@example.com",
  course: "",
  ...overrides,
});
