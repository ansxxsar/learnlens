import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { makeFeedback } from "../../test/fixtures";
import type { FeedbackItem } from "../../types";
import { FeedbackPanel } from "./FeedbackPanel";

const item = (overrides: Partial<FeedbackItem>): FeedbackItem => ({
  kind: "issue",
  message: "Your program prints 6 instead of 5.",
  lineStart: null,
  criterionTitle: null,
  ...overrides,
});

describe("FeedbackPanel", () => {
  it("groups feedback into what works, what to fix and the next step", () => {
    // Arrange
    const feedback = makeFeedback({
      summary: "1 of 2 tests passed.",
      items: [
        item({ kind: "strength", message: "Small numbers pass." }),
        item({ kind: "issue", message: "Negative numbers fail." }),
        item({ kind: "next_step", message: "Check how you read negative input." }),
      ],
    });

    // Act
    render(<FeedbackPanel feedback={feedback} />);

    // Assert
    expect(screen.getByText("1 of 2 tests passed.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "What works" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "What to fix" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Next step" })).toBeInTheDocument();
    expect(screen.getByText("Negative numbers fail.")).toBeInTheDocument();
  });

  it("leaves out a section that has no items", () => {
    const feedback = makeFeedback({ items: [item({ kind: "issue" })] });

    render(<FeedbackPanel feedback={feedback} />);

    expect(screen.queryByRole("heading", { name: "What works" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Next step" })).not.toBeInTheDocument();
  });

  it("lets the student jump to the line a hint refers to", async () => {
    const onShowLine = vi.fn();
    const feedback = makeFeedback({ items: [item({ lineStart: 3 })] });
    render(<FeedbackPanel feedback={feedback} onShowLine={onShowLine} />);

    await userEvent.click(screen.getByRole("button", { name: "Show line 3" }));

    expect(onShowLine).toHaveBeenCalledWith(3);
  });

  it("shows the line as plain text when there is nowhere to jump", () => {
    const feedback = makeFeedback({ items: [item({ lineStart: 3 })] });

    render(<FeedbackPanel feedback={feedback} />);

    expect(screen.getByText("Line 3")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("names the rubric criterion a hint belongs to", () => {
    const feedback = makeFeedback({
      items: [item({ criterionTitle: "Correct output" })],
    });

    render(<FeedbackPanel feedback={feedback} />);

    expect(screen.getByText("Rubric: Correct output")).toBeInTheDocument();
  });

  it.each([
    ["rules", "Automatic feedback based on your test results. It is not a grade."],
    ["ai", "AI feedback based on your test results and the rubric. It is not a grade."],
  ] as const)("says that %s feedback is not a grade", (source, note) => {
    render(<FeedbackPanel feedback={makeFeedback({ source })} />);

    expect(screen.getByText(note)).toBeInTheDocument();
  });
});
