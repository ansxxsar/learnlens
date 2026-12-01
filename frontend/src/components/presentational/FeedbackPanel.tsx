import type { Feedback, FeedbackItem, FeedbackKind } from "../../types";

interface FeedbackPanelProps {
  feedback: Feedback;
  // When given, line references become buttons that show the line.
  onShowLine?: (line: number) => void;
}

const sections: { kind: FeedbackKind; title: string }[] = [
  { kind: "strength", title: "What works" },
  { kind: "issue", title: "What to fix" },
  { kind: "next_step", title: "Next step" },
];

function Item({
  item,
  onShowLine,
}: {
  item: FeedbackItem;
  onShowLine?: (line: number) => void;
}) {
  const line = item.lineStart;
  return (
    <li>
      {item.message}
      {(item.lineStart !== null || item.criterionTitle) && (
        <span className="feedback-panel__refs">
          {line !== null &&
            (onShowLine ? (
              <button
                type="button"
                className="feedback-panel__line"
                onClick={() => onShowLine(line)}
              >
                Show line {line}
              </button>
            ) : (
              <span>Line {line}</span>
            ))}
          {item.criterionTitle && <span>Rubric: {item.criterionTitle}</span>}
        </span>
      )}
    </li>
  );
}

// Explains an attempt. It is practice guidance, never a grade.
export function FeedbackPanel({ feedback, onShowLine }: FeedbackPanelProps) {
  return (
    <section className="feedback-panel" aria-label="Feedback">
      <p className="feedback-panel__summary">{feedback.summary}</p>
      {sections.map(({ kind, title }) => {
        const items = feedback.items.filter((item) => item.kind === kind);
        if (items.length === 0) return null;
        return (
          <div
            key={kind}
            className={`feedback-panel__group feedback-panel__group--${kind}`}
          >
            <h5>{title}</h5>
            <ul>
              {items.map((item, index) => (
                <Item key={index} item={item} onShowLine={onShowLine} />
              ))}
            </ul>
          </div>
        );
      })}
      <p className="auth-form__hint">
        {feedback.source === "rules"
          ? "Automatic feedback based on your test results. It is not a grade."
          : "AI feedback based on your test results and the rubric. It is not a grade."}
      </p>
    </section>
  );
}
