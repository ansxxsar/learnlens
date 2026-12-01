import { useMyCourses } from "../../hooks/useMyCourses";
import { CourseCard } from "../presentational/CourseCard";
import { Skeleton } from "../presentational/Skeleton";
import { Link } from "react-router-dom";

interface MyCoursesContainerProps {
  title: string;
  emptyMessage: string;
  // Link to the full courses page, shown beside the heading.
  viewAllTo?: string;
}

export function MyCoursesContainer({
  title,
  emptyMessage,
  viewAllTo,
}: MyCoursesContainerProps) {
  const { courses, isLoading, error } = useMyCourses();

  return (
    <section
      className="my-courses"
      id="courses"
      aria-labelledby="my-courses-title"
    >
      <div className="my-courses__heading">
        <div className="section-heading">
          <span className="eyebrow">Courses</span>
          <h2 id="my-courses-title">{title}</h2>
        </div>
        {viewAllTo && courses.length > 0 && (
          <Link className="my-courses__all" to={viewAllTo}>
            View all courses →
          </Link>
        )}
      </div>

      {isLoading && <Skeleton label="Loading your courses" variant="cards" />}
      {error && <p className="error-message">{error}</p>}
      {!isLoading && !error && courses.length === 0 && (
        <p className="state-message">{emptyMessage}</p>
      )}

      {courses.length > 0 && (
        <div className="my-courses__grid">
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} isLink />
          ))}
        </div>
      )}
    </section>
  );
}
