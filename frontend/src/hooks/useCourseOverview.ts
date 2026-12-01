import { useEffect, useMemo, useState } from "react";
import { fetchCourseAssignments, fetchMyCourses } from "../services/api";
import { useAppStore } from "../store/useAppStore";
import type { CourseAssignment, MyCourse } from "../types";
import { studentStats, teacherStats } from "../utils/courseList";
import type { CourseOverview } from "../utils/courseList";

interface OverviewState {
  courses: MyCourse[];
  isLoading: boolean;
  error: string | null;
}

// The signed-in user's courses with the numbers each card shows. The course
// list comes first; the numbers fill in after, so the page is usable at once.
export function useCourseOverview() {
  const [state, setState] = useState<OverviewState>({
    courses: [],
    isLoading: true,
    error: null,
  });
  // Instructor courses only: assignment lists, keyed by course id.
  const [assignments, setAssignments] = useState<
    Record<number, CourseAssignment[] | "failed">
  >({});
  const progress = useAppStore((store) => store.progress);
  const loadProgress = useAppStore((store) => store.loadProgress);

  useEffect(() => {
    let isCurrent = true;

    fetchMyCourses()
      .then((courses) => {
        if (!isCurrent) return;
        setState({ courses, isLoading: false, error: null });

        if (courses.some((course) => course.role === "student")) {
          void loadProgress();
        }
        // One request per taught course. Fine for a handful of courses; a
        // summary endpoint would be needed if teachers have many.
        for (const course of courses) {
          if (course.role !== "instructor") continue;
          fetchCourseAssignments(course.id)
            .then((list) => {
              if (isCurrent) {
                setAssignments((current) => ({
                  ...current,
                  [course.id]: list,
                }));
              }
            })
            .catch(() => {
              if (isCurrent) {
                setAssignments((current) => ({
                  ...current,
                  [course.id]: "failed",
                }));
              }
            });
        }
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          setState({
            courses: [],
            isLoading: false,
            error:
              error instanceof Error
                ? error.message
                : "Something went wrong. Please try again.",
          });
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [loadProgress]);

  const overview = useMemo<CourseOverview[]>(
    () =>
      state.courses.map((course) => {
        if (course.role === "student") {
          return {
            course,
            stats: progress ? studentStats(course.id, progress.tasks) : null,
          };
        }
        const list = assignments[course.id];
        return {
          course,
          stats: Array.isArray(list) ? teacherStats(list) : null,
        };
      }),
    [state.courses, progress, assignments],
  );

  return { ...state, overview };
}
