import type { AttemptComparison, TestChange } from "../../utils/attempts";

interface AttemptComparisonPanelProps {
  comparison: AttemptComparison;
}

const changeLabels: Record<TestChange, string> = {
  fixed: "Now passes",
  broken: "Now fails",
  still_failing: "Still fails",
  still_passing: "Still passes",
};

const changeClass: Record<TestChange, string> = {
  fixed: "test-result--passed",
  broken: "test-result--failed",
  still_failing: "test-result--failed",
  still_passing: "attempt-compare__same",
};

// Lists what changed since the previous attempt that ran. Practice evidence
// only: it does not affect grades.
export function AttemptComparisonPanel({
  comparison,
}: AttemptComparisonPanelProps) {
  const { passedDelta, previousNumber, tests, addedTests, removedTests } =
    comparison;
  const fixed = tests.filter((test) => test.change === "fixed").length;
  const broken = tests.filter((test) => test.change === "broken").length;
  // Unchanged passing tests are noise here; everything else is worth a look.
  const shown = tests.filter((test) => test.change !== "still_passing");

  const summary =
    passedDelta > 0
      ? `${passedDelta} more ${passedDelta === 1 ? "test passes" : "tests pass"} than in attempt ${previousNumber}.`
      : passedDelta < 0
        ? `${-passedDelta} fewer ${passedDelta === -1 ? "test passes" : "tests pass"} than in attempt ${previousNumber}.`
        : `The same number of tests pass as in attempt ${previousNumber}.`;

  return (
    <section
      className="attempt-compare"
      aria-label="Changes since the previous attempt"
    >
      <h5>Since attempt {previousNumber}</h5>
      <p>
        {summary}
        {fixed > 0 && ` Fixed: ${fixed}.`}
        {broken > 0 && ` Newly failing: ${broken}.`}
      </p>

      {shown.length > 0 && (
        <ul className="attempt-compare__list">
          {shown.map((test) => (
            <li key={test.testName}>
              <span>{test.testName}</span>
              <span className={`status ${changeClass[test.change]}`}>
                {changeLabels[test.change]}
              </span>
            </li>
          ))}
        </ul>
      )}

      {(addedTests.length > 0 || removedTests.length > 0) && (
        <p className="auth-form__hint">
          Your teacher changed the tests between these attempts
          {addedTests.length > 0 && `; new: ${addedTests.join(", ")}`}
          {removedTests.length > 0 && `; removed: ${removedTests.join(", ")}`}.
        </p>
      )}
    </section>
  );
}
