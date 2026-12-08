import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { makeCourse } from "../../test/fixtures";
import type { MyCourse } from "../../types";
import { CourseCard } from "./CourseCard";

const renderCard = (course: MyCourse, isLink = false) =>
  render(
    <MemoryRouter>
      <CourseCard course={course} isLink={isLink} />
    </MemoryRouter>,
  );

describe("CourseCard", () => {
  it("shows a student the course, their section and their teacher", () => {
    // Arrange
    const course = makeCourse({ instructorNames: ["Teacher One"] });

    // Act
    renderCard(course);

    // Assert
    expect(screen.getByRole("heading", { name: "Introduction to Programming" })).toBeInTheDocument();
    expect(screen.getByText("CSS105")).toBeInTheDocument();
    expect(screen.getByText("01-N")).toBeInTheDocument();
    expect(screen.getByText("Teacher One")).toBeInTheDocument();
    expect(screen.queryByText("Students")).not.toBeInTheDocument();
  });

  it("uses the plural label for several teachers", () => {
    renderCard(makeCourse({ instructorNames: ["Teacher One", "Teacher Two"] }));

    expect(screen.getByText("Teachers")).toBeInTheDocument();
    expect(screen.getByText("Teacher One, Teacher Two")).toBeInTheDocument();
  });

  it("says when no teacher is assigned yet", () => {
    renderCard(makeCourse({ instructorNames: [] }));

    expect(screen.getByText("Not assigned yet")).toBeInTheDocument();
  });

  it("shows whole course when there is no section", () => {
    renderCard(makeCourse({ sectionCode: null }));

    expect(screen.getByText("Whole course")).toBeInTheDocument();
  });

  it.each([
    [1, "1 student"],
    [24, "24 students"],
  ])("shows a teacher the number of students (%i)", (count, label) => {
    renderCard(makeCourse({ role: "instructor", studentCount: count }));

    expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.queryByText("Teacher")).not.toBeInTheDocument();
  });

  it("links the title to the course page when used as a link", () => {
    renderCard(makeCourse({ id: 7 }), true);

    expect(screen.getByRole("link", { name: "Introduction to Programming" })).toHaveAttribute(
      "href",
      "/course/7",
    );
  });

  it("does not link the title by default", () => {
    renderCard(makeCourse());

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
