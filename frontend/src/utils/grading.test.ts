import { describe, expect, it } from "vitest";
import type { GradebookCell } from "../types";
import { cellState, formatPoints } from "./grading";

const cell = (overrides: Partial<GradebookCell> = {}): GradebookCell => ({
  assignmentId: 10,
  studentId: 1,
  latest: {
    id: 100,
    attemptNumber: 1,
    status: "completed",
    submittedAt: "2026-12-08T10:00:00Z",
    passedCount: 1,
    testCount: 2,
  },
  suggestedPoints: 5,
  needsReview: false,
  grade: null,
  ...overrides,
});

describe("cellState", () => {
  it("shows an approved grade as graded", () => {
    const graded = cell({
      grade: { submissionId: 100, points: 5, isOutdated: false },
    });

    expect(cellState(graded)).toBe("graded");
  });

  it("marks a grade as outdated when a newer attempt arrived", () => {
    const outdated = cell({
      grade: { submissionId: 99, points: 5, isOutdated: true },
    });

    expect(cellState(outdated)).toBe("outdated");
  });

  it("shows running while the latest attempt is queued or running", () => {
    const queued = cell({ latest: { ...cell().latest, status: "queued" } });

    expect(cellState(queued)).toBe("running");
  });

  it("asks for review when a criterion has no suggestion", () => {
    expect(cellState(cell({ needsReview: true }))).toBe("review");
    expect(cellState(cell({ needsReview: false }))).toBe("suggested");
  });
});

describe("formatPoints", () => {
  it("drops trailing zeros and rounds to two decimals", () => {
    expect(formatPoints(5)).toBe("5");
    expect(formatPoints(2.5)).toBe("2.5");
    expect(formatPoints(1 / 3)).toBe("0.33");
  });
});
