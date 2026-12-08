import { describe, expect, it } from "vitest";
import { makeSubmission } from "../test/fixtures";
import { isPending } from "./testResults";

describe("isPending", () => {
  it.each([
    ["queued", true],
    ["running", true],
    ["completed", false],
    ["failed", false],
  ] as const)("treats a %s attempt as pending: %s", (status, expected) => {
    expect(isPending(makeSubmission({ status }))).toBe(expected);
  });
});
