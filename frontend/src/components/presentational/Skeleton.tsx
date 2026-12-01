interface SkeletonProps {
  // Read by screen readers instead of the grey shapes.
  label: string;
  variant?: "cards" | "list" | "table" | "panel";
  count?: number;
}

function Bar({ width }: { width: string }) {
  return <span className="skeleton__bar" style={{ width }} />;
}

// A grey outline of the content that is loading, so the page does not jump
// when it arrives.
export function Skeleton({
  label,
  variant = "list",
  count = 3,
}: SkeletonProps) {
  const items = Array.from({ length: count }, (_, index) => index);

  return (
    <div
      className={`skeleton skeleton--${variant}`}
      role="status"
      aria-busy="true"
    >
      <span className="visually-hidden">{label}</span>
      {variant === "cards" &&
        items.map((index) => (
          <div key={index} className="skeleton__card" aria-hidden="true">
            <span className="skeleton__banner" />
            <Bar width="70%" />
            <Bar width="45%" />
            <Bar width="90%" />
          </div>
        ))}
      {variant === "list" &&
        items.map((index) => (
          <div key={index} className="skeleton__row" aria-hidden="true">
            <Bar width={index % 2 ? "55%" : "40%"} />
            <Bar width="85%" />
          </div>
        ))}
      {variant === "table" && (
        <div className="skeleton__table" aria-hidden="true">
          {[...items, count, count + 1].map((index) => (
            <div key={index} className="skeleton__table-row">
              <Bar width="80%" />
              <Bar width="60%" />
              <Bar width="60%" />
              <Bar width="60%" />
            </div>
          ))}
        </div>
      )}
      {variant === "panel" && (
        <div className="skeleton__row" aria-hidden="true">
          <Bar width="35%" />
          <span className="skeleton__block" />
          <Bar width="60%" />
        </div>
      )}
    </div>
  );
}
