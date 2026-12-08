import type { CourseAnalytics, TestErrorType } from "../../types";
import { errorLabels } from "../../utils/testResults";

interface AnalyticsPanelProps {
  analytics: CourseAnalytics;
}

const percent = (rate: number): number => Math.round(rate * 100);

// A class summary for the teacher: aggregates only, never a ranking of
// students (FR-22). Mistakes count each student's latest finished attempt.
export function AnalyticsPanel({ analytics }: AnalyticsPanelProps) {
  const errors = Object.entries(analytics.errorTypes) as [
    TestErrorType,
    number,
  ][];

  return (
    <section className="account-card" aria-labelledby="class-summary-title">
      <div className="section-heading">
        <span className="eyebrow">Class summary</span>
        <h2 id="class-summary-title">How the class is doing</h2>
      </div>
      <p className="auth-form__hint">
        {analytics.studentCount} student(s). Mistakes are counted on each
        student&apos;s latest finished attempt, so fixed mistakes drop out.
      </p>

      {analytics.assignments.length === 0 ? (
        <p className="auth-form__hint">No published assignments yet.</p>
      ) : (
        <ul className="detail-list">
          {analytics.assignments.map((assignment) => (
            <li key={assignment.id} className="detail-list__item">
              <div className="detail-list__header">
                <strong>{assignment.title}</strong>
                <span className="detail-list__meta">
                  <span>
                    {assignment.submittedStudents} of {analytics.studentCount}{" "}
                    submitted
                  </span>
                  <span>{assignment.solvedStudents} passing every test</span>
                  <span>{assignment.averageAttempts} attempts on average</span>
                </span>
              </div>
              <div
                className="progress-bar"
                role="progressbar"
                aria-label={`${assignment.title}: students who submitted`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent(assignment.completionRate)}
              >
                <div
                  className="progress-bar__value"
                  style={{ width: `${percent(assignment.completionRate)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="detail-list__header">
        <h3>Criteria to reteach</h3>
      </div>
      {analytics.topFailedCriteria.length === 0 ? (
        <p className="auth-form__hint">
          No failing criteria in the latest attempts.
        </p>
      ) : (
        <ul className="detail-list">
          {analytics.topFailedCriteria.map((criterion) => (
            <li key={criterion.criterionId} className="detail-list__item">
              <div className="detail-list__header">
                <strong>{criterion.title}</strong>
                <span className="detail-list__meta">
                  <span>{criterion.assignmentTitle}</span>
                  <span>
                    fails for {criterion.failingStudents} of{" "}
                    {criterion.checkedStudents} ({percent(criterion.failureRate)}
                    %)
                  </span>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}

      {errors.length > 0 && (
        <>
          <div className="detail-list__header">
            <h3>Most common mistakes</h3>
          </div>
          <ul className="detail-list">
            {errors.map(([type, count]) => (
              <li key={type} className="detail-list__item">
                <div className="detail-list__header">
                  <strong>{errorLabels[type] ?? type}</strong>
                  <span className="detail-list__meta">
                    {count} failed test(s)
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
