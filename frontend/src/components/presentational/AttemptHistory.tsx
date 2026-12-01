import type { Submission } from "../../types";
import { formatDueDate } from "../../utils/assignments";

interface AttemptHistoryProps {
  attempts: Submission[];
  selectedId: number;
  onSelect: (attemptId: number) => void;
}

const statusText = (attempt: Submission): string => {
  switch (attempt.status) {
    case "queued":
      return "Waiting";
    case "running":
      return "Running";
    case "failed":
      return "Not checked";
    default:
      return attempt.testCount > 0
        ? `${attempt.passedCount} / ${attempt.testCount} tests`
        : "No tests";
  }
};

// Every earlier attempt stays as it was submitted; picking one shows its
// results, feedback and grade above.
export function AttemptHistory({
  attempts,
  selectedId,
  onSelect,
}: AttemptHistoryProps) {
  if (attempts.length < 2) return null;

  return (
    <section
      className="attempt-history"
      aria-labelledby="attempt-history-title"
    >
      <h4 id="attempt-history-title">Your attempts</h4>
      <ul className="attempt-history__list">
        {attempts.map((attempt) => {
          const isSelected = attempt.id === selectedId;
          return (
            <li key={attempt.id}>
              <button
                type="button"
                className="attempt-history__item"
                aria-pressed={isSelected}
                onClick={() => onSelect(attempt.id)}
              >
                <strong>Attempt {attempt.attemptNumber}</strong>
                <span className="attempt-history__date">
                  {formatDueDate(attempt.submittedAt)}
                </span>
                <span className="attempt-history__result">
                  {statusText(attempt)}
                </span>
                {attempt.grade && (
                  <span className="status test-result--passed">Graded</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
