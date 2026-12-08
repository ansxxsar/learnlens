import { useEffect, useState } from "react";
import { fetchCourseAnalytics } from "../services/api";
import type { CourseAnalytics } from "../types";

// Loads again whenever `version` changes, e.g. after the gradebook reloads.
export function useCourseAnalytics(courseId: number, version = 0) {
  const [analytics, setAnalytics] = useState<CourseAnalytics | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;
    fetchCourseAnalytics(courseId)
      .then((loaded) => {
        if (isCurrent) {
          setAnalytics(loaded);
          setError(null);
        }
      })
      .catch((reason: unknown) => {
        if (isCurrent) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Could not load the class summary.",
          );
        }
      });
    return () => {
      isCurrent = false;
    };
  }, [courseId, version]);

  return { analytics, error };
}
