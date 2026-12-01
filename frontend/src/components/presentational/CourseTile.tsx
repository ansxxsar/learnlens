import { Link } from "react-router-dom";
import { formatDueDate } from "../../utils/assignments";
import { courseAccent } from "../../utils/courseList";
import type { CourseOverview } from "../../utils/courseList";

interface CourseTileProps {
  item: CourseOverview;
  layout: "grid" | "list";
}

// The subject letters of a course code: "CS" for CS101 or ZZ-CS101, "WEB"
// for WEB110. Falls back to the first characters when there are no letters.
const monogram = (code: string): string => {
  const runs = code.match(/[A-Za-z]{2,}/g);
  return (runs ? runs[runs.length - 1] : code).slice(0, 3).toUpperCase();
};

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

function StudentDetails({ item }: { item: CourseOverview }) {
  const { stats } = item;
  if (stats === null) {
    return <span className="course-tile__pending">Loading progress...</span>;
  }
  if (stats.kind !== "student") return null;
  if (stats.total === 0) {
    return <p className="course-tile__note">No assignments published yet.</p>;
  }

  const percent = Math.round((stats.done / stats.total) * 100);
  return (
    <>
      <div className="course-tile__progress">
        <div className="course-tile__progress-label">
          <span>Tasks done</span>
          <strong>
            {stats.done} / {stats.total}
          </strong>
        </div>
        <div
          className="course-tile__bar"
          role="progressbar"
          aria-label={`Tasks done in ${item.course.code}`}
          aria-valuemin={0}
          aria-valuemax={stats.total}
          aria-valuenow={stats.done}
        >
          <span style={{ width: `${percent}%` }} />
        </div>
      </div>

      <div className="course-tile__chips">
        {stats.overdue > 0 && (
          <span className="course-tile__chip course-tile__chip--overdue">
            {plural(stats.overdue, "overdue task", "overdue tasks")}
          </span>
        )}
        {stats.nextTask ? (
          <span className="course-tile__chip">
            Next: {stats.nextTask.title} · {formatDueDate(stats.nextTask.dueAt)}
          </span>
        ) : (
          stats.overdue === 0 && (
            <span className="course-tile__chip course-tile__chip--done">
              All caught up
            </span>
          )
        )}
      </div>
    </>
  );
}

function TeacherDetails({ item }: { item: CourseOverview }) {
  const { course, stats } = item;
  return (
    <>
      <dl className="course-tile__stats">
        <div>
          <dt>Students</dt>
          <dd>{course.studentCount ?? "–"}</dd>
        </div>
        <div>
          <dt>Published</dt>
          <dd>{stats?.kind === "teacher" ? stats.published : "–"}</dd>
        </div>
        <div>
          <dt>Drafts</dt>
          <dd>{stats?.kind === "teacher" ? stats.drafts : "–"}</dd>
        </div>
      </dl>
      <Link
        className="course-tile__secondary"
        to={`/course/${course.id}/gradebook`}
      >
        Open gradebook
      </Link>
    </>
  );
}

// One course on the courses page. The title link covers the card (CSS), so
// the whole card opens the course; the gradebook link sits above it.
export function CourseTile({ item, layout }: CourseTileProps) {
  const { course } = item;
  const isTeaching = course.role === "instructor";

  return (
    <article
      className={`course-tile course-tile--${layout} course-tile--accent-${courseAccent(course.code)}`}
    >
      <div className="course-tile__banner" aria-hidden="true">
        <span>{monogram(course.code)}</span>
      </div>

      <div className="course-tile__body">
        <div className="course-tile__meta">
          <span className="course-tile__code">{course.code}</span>
          <span className="course-tile__term">{course.term}</span>
          <span
            className={`course-tile__role course-tile__role--${isTeaching ? "teaching" : "learning"}`}
          >
            {isTeaching ? "Teaching" : "Learning"}
          </span>
        </div>

        <h3 className="course-tile__title">
          <Link className="course-tile__link" to={`/course/${course.id}`}>
            {course.title}
          </Link>
        </h3>

        <p className="course-tile__people">
          {course.sectionCode ? `Section ${course.sectionCode} · ` : ""}
          {isTeaching
            ? course.sectionCode
              ? "Your section"
              : "Whole course"
            : course.instructorNames.length > 0
              ? course.instructorNames.join(", ")
              : "Teacher not assigned yet"}
        </p>

        <div className="course-tile__details">
          {isTeaching ? (
            <TeacherDetails item={item} />
          ) : (
            <StudentDetails item={item} />
          )}
        </div>
      </div>
    </article>
  );
}
