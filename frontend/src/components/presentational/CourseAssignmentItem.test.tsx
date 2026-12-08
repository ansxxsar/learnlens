import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { makeAssignment } from "../../test/fixtures";
import { CourseAssignmentItem } from "./CourseAssignmentItem";

type Props = ComponentProps<typeof CourseAssignmentItem>;

const renderItem = (overrides: Partial<Props> = {}) => {
  const props: Props = {
    assignment: makeAssignment(),
    canManage: false,
    isBusy: false,
    onEdit: vi.fn(),
    onAction: vi.fn(),
    onStartSubmission: vi.fn(),
    isDetailsOpen: false,
    onToggleDetails: vi.fn(),
    ...overrides,
  };
  render(<CourseAssignmentItem {...props} />);
  return props;
};

describe("CourseAssignmentItem for a student", () => {
  it("shows the title, instructions and a submit button for open work", async () => {
    // Arrange
    const props = renderItem();

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Submit solution" }));

    // Assert
    expect(screen.getByRole("heading", { name: "Sum two numbers" })).toBeInTheDocument();
    expect(screen.getByText("Read two numbers and print their sum.")).toBeInTheDocument();
    expect(props.onStartSubmission).toHaveBeenCalledTimes(1);
  });

  it("shows how many attempts the student made and offers to submit again", () => {
    renderItem({ assignment: makeAssignment({ attemptCount: 2 }) });

    expect(screen.getByText("Submitted · 2 attempts")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Submit again" })).toBeInTheDocument();
  });

  it("uses the singular for one attempt", () => {
    renderItem({ assignment: makeAssignment({ attemptCount: 1 }) });

    expect(screen.getByText("Submitted · 1 attempt")).toBeInTheDocument();
  });

  it("marks closed work and offers no submit button", () => {
    renderItem({ assignment: makeAssignment({ status: "closed" }) });

    expect(screen.getByText("Closed")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Submit/ })).not.toBeInTheDocument();
  });

  it("hides the submit button while the form is already open", () => {
    renderItem({ isSubmitting: true });

    expect(screen.queryByRole("button", { name: "Submit solution" })).not.toBeInTheDocument();
  });

  it("never shows instructor controls", () => {
    renderItem();

    for (const name of ["Edit", "Publish", "Close", "Archive", "Delete"]) {
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    }
    expect(screen.getByRole("button", { name: "Rubric & examples" })).toBeInTheDocument();
  });
});

describe("CourseAssignmentItem for an instructor", () => {
  it("offers Edit and the status changes allowed for a draft", async () => {
    const props = renderItem({
      canManage: true,
      assignment: makeAssignment({ status: "draft", attemptCount: null }),
    });

    await userEvent.click(screen.getByRole("button", { name: "Publish" }));

    expect(screen.getByText("Draft")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Delete" })).toBeInTheDocument();
    expect(props.onAction).toHaveBeenCalledWith(
      expect.objectContaining({ label: "Publish", status: "published" }),
    );
    expect(screen.queryByRole("button", { name: /Submit/ })).not.toBeInTheDocument();
  });

  it("disables the controls while a change is being saved", () => {
    renderItem({ canManage: true, isBusy: true });

    expect(screen.getByRole("button", { name: "Edit" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Close" })).toBeDisabled();
  });

  it("offers only the rubric for archived work", () => {
    renderItem({ canManage: true, assignment: makeAssignment({ status: "archived" }) });

    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Rubric & tests",
    ]);
  });

  it("toggles the rubric panel", async () => {
    const props = renderItem({ canManage: true, isDetailsOpen: true });
    const toggle = screen.getByRole("button", { name: "Hide rubric" });

    await userEvent.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(props.onToggleDetails).toHaveBeenCalledTimes(1);
  });
});
