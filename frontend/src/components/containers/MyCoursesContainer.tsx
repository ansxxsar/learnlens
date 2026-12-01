import { useMyCourses } from "../../hooks/useMyCourses";
import { CourseCard } from "../presentational/CourseCard";
import { Skeleton } from "../presentational/Skeleton";

interface MyCoursesContainerProps {
  title: string;
  emptyMessage: string;
}

export function MyCoursesContainer({
  title,
  emptyMessage,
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
        <h2 id="my-courses-title">{title}</h2>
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
