import type { StudentGrade, Submission } from "../types";

// How one test changed between two attempts.
export type TestChange = "fixed" | "broken" | "still_failing" | "still_passing";

export interface TestComparison {
  testName: string;
  change: TestChange;
}

export interface AttemptComparison {
  previousNumber: number;
  passedDelta: number;
  tests: TestComparison[];
  // Tests that exist in only one of the two attempts, because the teacher
  // added, removed or renamed them in between.
  addedTests: string[];
  removedTests: string[];
}

// Only attempts whose tests ran can be compared.
const hasResults = (attempt: Submission): boolean =>
  attempt.status === "completed" && attempt.testCount > 0;

// Attempts come newest first. Returns the closest earlier attempt that ran, so
// a failed or still-running attempt in between is skipped.
export const findPreviousRun = (
  attempts: Submission[],
  current: Submission,
): Submission | null =>
  attempts.find(
    (attempt) =>
      attempt.attemptNumber < current.attemptNumber && hasResults(attempt),
  ) ?? null;

// Matches tests by name. Hidden tests are named "Hidden test N" by the server,
// which stays stable while the teacher does not change the tests, and the
// comparison uses only their pass/fail verdicts, never their inputs.
export const compareAttempts = (
  current: Submission,
  previous: Submission,
): AttemptComparison | null => {
  if (!hasResults(current) || !hasResults(previous)) return null;

  const before = new Map(
    previous.results.map((result) => [result.testName, result.passed]),
  );
  const nowNames = new Set(current.results.map((result) => result.testName));

  const tests: TestComparison[] = [];
  const addedTests: string[] = [];
  for (const result of current.results) {
    const passedBefore = before.get(result.testName);
    if (passedBefore === undefined) {
      addedTests.push(result.testName);
      continue;
    }
    const change: TestChange = result.passed
      ? passedBefore
        ? "still_passing"
        : "fixed"
      : passedBefore
        ? "broken"
        : "still_failing";
    tests.push({ testName: result.testName, change });
  }

  return {
    previousNumber: previous.attemptNumber,
    passedDelta: current.passedCount - previous.passedCount,
    tests,
    addedTests,
    removedTests: previous.results
      .map((result) => result.testName)
      .filter((name) => !nowNames.has(name)),
  };
};

// The grade the teacher approved, wherever it sits in the history. A newer
// attempt has no grade until the teacher reviews it, and the approved one must
// stay visible meanwhile.
export const findApprovedGrade = (
  attempts: Submission[],
): { attemptNumber: number; grade: StudentGrade } | null => {
  const graded = attempts.find((attempt) => attempt.grade !== null);
  return graded?.grade
    ? { attemptNumber: graded.attemptNumber, grade: graded.grade }
    : null;
};
