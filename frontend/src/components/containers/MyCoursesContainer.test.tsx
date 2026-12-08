import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "../../services/api";
import { makeCourse } from "../../test/fixtures";
import { MyCoursesContainer } from "./MyCoursesContainer";

// No real network: the container's only API call is replaced.
vi.mock("../../services/api", () => ({ fetchMyCourses: vi.fn() }));

const renderContainer = () =>
  render(
    <MemoryRouter>
      <MyCoursesContainer title="My courses" emptyMessage="You have no courses yet." />
    </MemoryRouter>,
  );

beforeEach(() => {
  vi.mocked(api.fetchMyCourses).mockReset();
});

describe("MyCoursesContainer", () => {
  it("shows a loading state and then the student's courses", async () => {
    // Arrange
    vi.mocked(api.fetchMyCourses).mockResolvedValue([
      makeCourse({ id: 1, title: "Introduction to Programming" }),
      makeCourse({ id: 2, code: "CSS201", title: "Data Structures" }),
    ]);

    // Act
    renderContainer();

    // Assert
    expect(screen.getByRole("status")).toHaveTextContent("Loading your courses");
    expect(await screen.findByRole("link", { name: "Data Structures" })).toBeInTheDocument();
    expect(screen.getAllByRole("article")).toHaveLength(2);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(api.fetchMyCourses).toHaveBeenCalledTimes(1);
  });

  it("shows the empty message when the student has no courses", async () => {
    vi.mocked(api.fetchMyCourses).mockResolvedValue([]);

    renderContainer();

    expect(await screen.findByText("You have no courses yet.")).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });

  it("shows the error message when courses cannot be loaded", async () => {
    vi.mocked(api.fetchMyCourses).mockRejectedValue(new Error("Unable to load your courses."));

    renderContainer();

    expect(await screen.findByText("Unable to load your courses.")).toBeInTheDocument();
    expect(screen.queryByText("You have no courses yet.")).not.toBeInTheDocument();
  });
});
