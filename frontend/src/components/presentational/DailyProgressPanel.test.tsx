import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { makeProgress, makeTask } from "../../test/fixtures";
import type { DailyProgress } from "../../types";
import { DailyProgressPanel } from "./DailyProgressPanel";

const renderPanel = (progress: DailyProgress) =>
  render(
    <MemoryRouter>
      <DailyProgressPanel progress={progress} />
    </MemoryRouter>,
  );

describe("DailyProgressPanel", () => {
  it("congratulates a student who practiced today", () => {
    // Arrange
    const progress = makeProgress({ practicedToday: true, streakDays: 2 });

    // Act
    renderPanel(progress);

    // Assert
    expect(screen.getByRole("status")).toHaveTextContent(
      "You practiced today. Nice work, see you tomorrow!",
    );
  });

  it.each([
    [1, "keep your 1 day streak"],
    [3, "keep your 3 days streak"],
  ])("reminds the student to keep a %i-day streak", (streakDays, text) => {
    renderPanel(makeProgress({ streakDays }));

    expect(screen.getByRole("status")).toHaveTextContent(text);
  });

  it("invites a student without a streak to start one", () => {
    renderPanel(makeProgress());

    expect(screen.getByRole("status")).toHaveTextContent("Submit a task to start a streak.");
  });

  it("shows an empty state when there are no open tasks", () => {
    renderPanel(makeProgress({ tasks: [] }));

    expect(screen.getByText(/No open tasks right now/)).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Tasks done" })).toHaveAttribute(
      "aria-valuenow",
      "0",
    );
  });

  it("celebrates when every task is done", () => {
    renderPanel(makeProgress({ tasks: [makeTask({ isDone: true })] }));

    expect(screen.getByText("All open tasks are done. Great job!")).toBeInTheDocument();
    expect(screen.getByText("1 of 1 done")).toBeInTheDocument();
  });

  it("lists pending tasks with links and flags overdue ones", () => {
    renderPanel(
      makeProgress({
        tasks: [
          makeTask({ assignmentId: 1, courseId: 4, title: "Loops", isOverdue: true }),
          makeTask({ assignmentId: 2, title: "Strings" }),
        ],
      }),
    );

    expect(screen.getByRole("link", { name: /Loops/ })).toHaveAttribute("href", "/course/4");
    expect(screen.getByRole("link", { name: /Loops/ })).toHaveTextContent("Overdue since");
    expect(screen.getByRole("link", { name: /Strings/ })).not.toHaveTextContent("Overdue");
  });

  it("shows at most five pending tasks and counts the rest", () => {
    const tasks = Array.from({ length: 7 }, (_, index) =>
      makeTask({ assignmentId: index + 1, title: `Task ${index + 1}` }),
    );

    renderPanel(makeProgress({ tasks }));

    expect(screen.getAllByRole("link")).toHaveLength(5);
    expect(screen.getByText("+2 more in your courses")).toBeInTheDocument();
  });

  it("reports the share of finished tasks on the progress bar", () => {
    const tasks = [
      makeTask({ assignmentId: 1, isDone: true }),
      makeTask({ assignmentId: 2 }),
      makeTask({ assignmentId: 3 }),
      makeTask({ assignmentId: 4 }),
    ];

    renderPanel(makeProgress({ tasks }));

    expect(screen.getByRole("progressbar", { name: "Tasks done" })).toHaveAttribute(
      "aria-valuenow",
      "25",
    );
  });

  it("marks the days of the last week with practice", () => {
    const progress = makeProgress();
    progress.week[6] = { date: "2026-12-08", submissions: 2 };

    renderPanel(progress);

    expect(screen.getByText("2 submitted")).toBeInTheDocument();
    expect(screen.getAllByText("no practice")).toHaveLength(6);
  });
});
