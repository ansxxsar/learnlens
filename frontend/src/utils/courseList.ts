import type { CourseAssignment, MyCourse, ProgressTask } from "../types";

// What the courses page knows about one course beyond the course itself.
// Students: their published tasks from GET /progress. Instructors: counts of
// the course's assignments by status. Practice data only, never grades.
export interface StudentCourseStats {
  kind: "student";
  total: number;
  done: number;
  overdue: number;
  nextTask: ProgressTask | null;
}

export interface TeacherCourseStats {
  kind: "teacher";
  published: number;
  drafts: number;
  closed: number;
}

export type CourseStats = StudentCourseStats | TeacherCourseStats;

export interface CourseOverview {
  course: MyCourse;
  // null while still loading, or when the numbers could not be loaded.
  stats: CourseStats | null;
}

export type RoleFilter = "all" | "student" | "instructor";
export type CourseSort = "code" | "title" | "term" | "deadline";

export interface CourseFilters {
  query: string;
  role: RoleFilter;
  term: string; // "" means every term
  sort: CourseSort;
}

export const defaultFilters: CourseFilters = {
  query: "",
  role: "all",
  term: "",
  sort: "code",
};

export const studentStats = (
  courseId: number,
  tasks: ProgressTask[],
): StudentCourseStats => {
  const own = tasks.filter((task) => task.courseId === courseId);
  // The soonest unfinished task that is not overdue yet; overdue ones are
  // counted separately so they are not hidden behind "next".
  const upcoming = own
    .filter((task) => !task.isDone && !task.isOverdue)
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  return {
    kind: "student",
    total: own.length,
    done: own.filter((task) => task.isDone).length,
    overdue: own.filter((task) => !task.isDone && task.isOverdue).length,
    nextTask: upcoming[0] ?? null,
  };
};

export const teacherStats = (
  assignments: CourseAssignment[],
): TeacherCourseStats => ({
  kind: "teacher",
  published: assignments.filter((item) => item.status === "published").length,
  drafts: assignments.filter((item) => item.status === "draft").length,
  closed: assignments.filter((item) => item.status === "closed").length,
});

const matchesQuery = (course: MyCourse, query: string): boolean => {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return [
    course.code,
    course.title,
    course.term,
    course.sectionCode ?? "",
    ...course.instructorNames,
  ].some((value) => value.toLowerCase().includes(needle));
};

const nextDue = (item: CourseOverview): string =>
  item.stats?.kind === "student" && item.stats.nextTask
    ? item.stats.nextTask.dueAt
    : // Courses with nothing due sort last.
      "￿";

export const filterAndSort = (
  items: CourseOverview[],
  filters: CourseFilters,
): CourseOverview[] => {
  const shown = items.filter(
    ({ course }) =>
      matchesQuery(course, filters.query) &&
      (filters.role === "all" || course.role === filters.role) &&
      (!filters.term || course.term === filters.term),
  );

  const byText =
    (pick: (course: MyCourse) => string) =>
    (a: CourseOverview, b: CourseOverview) =>
      pick(a.course).localeCompare(pick(b.course), "en", { numeric: true });

  const compare = {
    code: byText((course) => course.code),
    title: byText((course) => course.title),
    term: byText((course) => course.term),
    deadline: (a: CourseOverview, b: CourseOverview) =>
      nextDue(a).localeCompare(nextDue(b)) ||
      a.course.code.localeCompare(b.course.code),
  }[filters.sort];

  return [...shown].sort(compare);
};

export const termsOf = (courses: MyCourse[]): string[] =>
  [...new Set(courses.map((course) => course.term))].sort();

// A stable accent colour per course, so a course looks the same everywhere.
export const courseAccent = (code: string): number => {
  let hash = 0;
  for (const char of code) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % 5;
};
