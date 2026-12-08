import { describe, expect, it } from "vitest";
import { makeResult, makeSubmission } from "../test/fixtures";
import { compareAttempts, findApprovedGrade, findPreviousRun } from "./attempts";

const pass = (testName: string) => makeResult({ testName, passed: true });
const fail = (testName: string) =>
  makeResult({ testName, passed: false, errorType: "wrong_answer" });

describe("compareAttempts", () => {
  it("labels each test as fixed, broken, still failing or still passing", () => {
    // Arrange
    const previous = makeSubmission({
      attemptNumber: 1,
      results: [fail("A"), pass("B"), fail("C"), pass("D")],
    });
    const current = makeSubmission({
      attemptNumber: 2,
      results: [pass("A"), fail("B"), fail("C"), pass("D")],
    });

    // Act
    const comparison = compareAttempts(current, previous);

    // Assert
    expect(comparison?.tests).toEqual([
      { testName: "A", change: "fixed" },
      { testName: "B", change: "broken" },
      { testName: "C", change: "still_failing" },
      { testName: "D", change: "still_passing" },
    ]);
    expect(comparison?.previousNumber).toBe(1);
  });

  it("reports how many more tests pass than before", () => {
    const previous = makeSubmission({ results: [fail("A"), fail("B")] });
    const current = makeSubmission({
      attemptNumber: 2,
      results: [pass("A"), pass("B")],
    });

    expect(compareAttempts(current, previous)?.passedDelta).toBe(2);
  });

  it("lists tests the teacher added or removed between attempts", () => {
    const previous = makeSubmission({ results: [pass("Old"), pass("Kept")] });
    const current = makeSubmission({
      attemptNumber: 2,
      results: [pass("Kept"), fail("New")],
    });

    const comparison = compareAttempts(current, previous);

    expect(comparison?.addedTests).toEqual(["New"]);
    expect(comparison?.removedTests).toEqual(["Old"]);
    expect(comparison?.tests).toEqual([
      { testName: "Kept", change: "still_passing" },
    ]);
  });

  it("does not compare an attempt whose tests have not run", () => {
    const previous = makeSubmission();
    const queued = makeSubmission({
      attemptNumber: 2,
      status: "queued",
      results: [],
    });

    expect(compareAttempts(queued, previous)).toBeNull();
  });
});

describe("findPreviousRun", () => {
  it("skips failed and queued attempts and returns the closest earlier run", () => {
    // Attempts come newest first, as the API sends them.
    const third = makeSubmission({ id: 3, attemptNumber: 3 });
    const second = makeSubmission({
      id: 2,
      attemptNumber: 2,
      status: "failed",
      results: [],
    });
    const first = makeSubmission({ id: 1, attemptNumber: 1 });

    expect(findPreviousRun([third, second, first], third)?.id).toBe(1);
  });

  it("returns null for the first attempt", () => {
    const first = makeSubmission({ attemptNumber: 1 });

    expect(findPreviousRun([first], first)).toBeNull();
  });
});

describe("findApprovedGrade", () => {
  it("keeps showing an older approved grade while the newest attempt is ungraded", () => {
    const grade = { points: 8, maxPoints: 10, criteria: [] };
    const attempts = [
      makeSubmission({ attemptNumber: 2, grade: null }),
      makeSubmission({ attemptNumber: 1, grade }),
    ];

    expect(findApprovedGrade(attempts)).toEqual({ attemptNumber: 1, grade });
  });

  it("returns null when nothing has been approved", () => {
    expect(findApprovedGrade([makeSubmission()])).toBeNull();
  });
});
