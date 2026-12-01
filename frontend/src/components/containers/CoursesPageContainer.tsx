import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useCourseOverview } from "../../hooks/useCourseOverview";
import { defaultFilters, filterAndSort, termsOf } from "../../utils/courseList";
import type {
  CourseFilters,
  CourseSort,
  RoleFilter,
} from "../../utils/courseList";
import { CourseTile } from "../presentational/CourseTile";
import { CourseToolbar } from "../presentational/CourseToolbar";
import { Skeleton } from "../presentational/Skeleton";

type Layout = "grid" | "list";
const LAYOUT_KEY = "learnlens:courses-layout";

// The layout is a per-browser convenience; storage may be unavailable.
const readLayout = (): Layout => {
  try {
    return window.localStorage.getItem(LAYOUT_KEY) === "list" ? "list" : "grid";
  } catch {
    return "grid";
  }
};

const roles: RoleFilter[] = ["all", "student", "instructor"];
const sorts: CourseSort[] = ["code", "title", "term", "deadline"];

// Filters live in the address (?q=&role=&term=&sort=), so Back, reload and a
// shared link keep them. Unknown values fall back to the defaults.
const readFilters = (params: URLSearchParams): CourseFilters => {
  const role = params.get("role") as RoleFilter | null;
  const sort = params.get("sort") as CourseSort | null;
  return {
    query: params.get("q") ?? "",
    role: role && roles.includes(role) ? role : defaultFilters.role,
    term: params.get("term") ?? "",
    sort: sort && sorts.includes(sort) ? sort : defaultFilters.sort,
  };
};

export function CoursesPageContainer() {
  const { overview, courses, isLoading, error } = useCourseOverview();
  const [params, setParams] = useSearchParams();
  const [layout, setLayout] = useState<Layout>(readLayout);
  const filters = readFilters(params);

  const updateFilters = (changes: Partial<CourseFilters>) => {
    const next = { ...filters, ...changes };
    const entries: [string, string][] = [];
    if (next.query) entries.push(["q", next.query]);
    if (next.role !== defaultFilters.role) entries.push(["role", next.role]);
    if (next.term) entries.push(["term", next.term]);
    if (next.sort !== defaultFilters.sort) entries.push(["sort", next.sort]);
    // Typing replaces the history entry instead of adding one per letter.
    setParams(new URLSearchParams(entries), { replace: "query" in changes });
  };

  const changeLayout = (next: Layout) => {
    setLayout(next);
    try {
      window.localStorage.setItem(LAYOUT_KEY, next);
    } catch {
      // Not remembered; the page still works.
    }
  };

  const hasLearning = courses.some((course) => course.role === "student");
  const hasTeaching = courses.some((course) => course.role === "instructor");
  const terms = useMemo(() => termsOf(courses), [courses]);
  const shown = useMemo(
    () => filterAndSort(overview, filters),
    // filters is rebuilt from params on every render; params is the source.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [overview, params],
  );
  const isFiltered =
    filters.query !== "" || filters.role !== "all" || filters.term !== "";

  // Summary tiles. Students: their tasks. Teachers: their students and work.
  const summary = useMemo(() => {
    let total = 0;
    let done = 0;
    let overdue = 0;
    let students = 0;
    let published = 0;
    let drafts = 0;
    for (const { course, stats } of overview) {
      if (stats?.kind === "student") {
        total += stats.total;
        done += stats.done;
        overdue += stats.overdue;
      }
      if (course.role === "instructor") students += course.studentCount ?? 0;
      if (stats?.kind === "teacher") {
        published += stats.published;
        drafts += stats.drafts;
      }
    }
    return { total, done, overdue, students, published, drafts };
  }, [overview]);

  if (isLoading) {
    return <Skeleton label="Loading your courses" variant="cards" count={6} />;
  }
  if (error) return <p className="error-message">{error}</p>;

  if (courses.length === 0) {
    return (
      <div className="courses-empty">
        <span className="courses-empty__art" aria-hidden="true">
          📚
        </span>
        <h2>No courses yet</h2>
        <p>
          You are not in any course yet. Your teacher or an administrator will
          add you, and your courses will appear here.
        </p>
      </div>
    );
  }

  const tiles: { label: string; value: string; tone?: string }[] = [
    { label: "Courses", value: String(courses.length) },
  ];
  if (hasLearning) {
    tiles.push(
      {
        label: "Tasks done",
        value: summary.total > 0 ? `${summary.done} / ${summary.total}` : "–",
        tone: "done",
      },
      {
        label: "Overdue",
        value: String(summary.overdue),
        tone: summary.overdue > 0 ? "warn" : undefined,
      },
    );
  }
  if (hasTeaching) {
    tiles.push(
      { label: "Students", value: String(summary.students) },
      { label: "Published", value: String(summary.published), tone: "done" },
      { label: "Drafts", value: String(summary.drafts) },
    );
  }

  return (
    <>
      <ul className="courses-summary" aria-label="Summary">
        {tiles.map((tile) => (
          <li
            key={tile.label}
            className={`courses-summary__tile ${tile.tone ? `courses-summary__tile--${tile.tone}` : ""}`}
          >
            <strong>{tile.value}</strong>
            <span>{tile.label}</span>
          </li>
        ))}
      </ul>

      <CourseToolbar
        filters={filters}
        terms={terms}
        showRoleFilter={hasLearning && hasTeaching}
        showDeadlineSort={hasLearning}
        layout={layout}
        onChange={updateFilters}
        onLayoutChange={changeLayout}
      />

      <p className="courses-count" aria-live="polite">
        {isFiltered
          ? `Showing ${shown.length} of ${courses.length} courses`
          : `${courses.length} ${courses.length === 1 ? "course" : "courses"}`}
      </p>

      {shown.length === 0 ? (
        <div className="courses-empty">
          <span className="courses-empty__art" aria-hidden="true">
            🔍
          </span>
          <h2>No matching courses</h2>
          <p>Try another search, or clear the filters.</p>
          <button
            type="button"
            className="secondary-button"
            onClick={() => setParams(new URLSearchParams())}
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className={`courses-${layout}`}>
          {shown.map((item) => (
            <CourseTile key={item.course.id} item={item} layout={layout} />
          ))}
        </div>
      )}
    </>
  );
}
