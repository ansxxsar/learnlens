import { useMyCourses } from "../../hooks/useMyCourses";
import { CourseCard } from "../presentational/CourseCard";
import { Skeleton } from "../presentational/Skeleton";
import { Link } from "react-router-dom";

interface MyCoursesContainerProps {
  title: string;
  emptyMessage: string;
  // When given, the heading itself links to the full courses page.
  titleTo?: string;
}

export function MyCoursesContainer({
  title,
  emptyMessage,
  titleTo,
}: MyCoursesContainerProps) {
  const { courses, isLoading, error } = useMyCourses();

  return (
    <section
      className="my-courses"
      id="courses"
      aria-labelledby="my-courses-title"
    >
      <div className="section-heading">
        <span className="eyebrow">Courses</span>
        <h2 id="my-courses-title">
          {titleTo ? (
            <Link className="my-courses__title-link" to={titleTo}>
              {title}
              <svg
                className="my-courses__title-arrow"
                viewBox="0 0 24 24"
                width="22"
                height="22"
                aria-hidden="true"
              >
                <path
                  d="M9 5l7 7-7 7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
          ) : (
            title
          )}
        </h2>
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
