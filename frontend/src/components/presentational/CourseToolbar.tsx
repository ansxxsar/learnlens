import { useEffect, useId, useRef } from "react";
import type {
  CourseFilters,
  CourseSort,
  RoleFilter,
} from "../../utils/courseList";

interface CourseToolbarProps {
  filters: CourseFilters;
  terms: string[];
  showRoleFilter: boolean;
  showDeadlineSort: boolean;
  layout: "grid" | "list";
  onChange: (changes: Partial<CourseFilters>) => void;
  onLayoutChange: (layout: "grid" | "list") => void;
}

const roleOptions: { id: RoleFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "student", label: "Learning" },
  { id: "instructor", label: "Teaching" },
];

export function CourseToolbar({
  filters,
  terms,
  showRoleFilter,
  showDeadlineSort,
  layout,
  onChange,
  onLayoutChange,
}: CourseToolbarProps) {
  const searchId = useId();
  const termId = useId();
  const sortId = useId();
  const searchRef = useRef<HTMLInputElement>(null);

  // "/" jumps to the search box, as on many sites, unless the user is typing.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.closest("input, textarea, select, [contenteditable=true]") !==
        null;
      if (event.key === "/" && !isTyping) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="course-toolbar" role="search">
      <div className="course-toolbar__search">
        <label htmlFor={searchId} className="visually-hidden">
          Search courses
        </label>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path
            d="M10.5 18a7.5 7.5 0 110-15 7.5 7.5 0 010 15zm5.3-2.2L21 21"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
        <input
          ref={searchRef}
          id={searchId}
          type="search"
          placeholder="Search by code, title or teacher"
          value={filters.query}
          onChange={(event) => onChange({ query: event.target.value })}
          onKeyDown={(event) => {
            if (event.key === "Escape") onChange({ query: "" });
          }}
        />
        <kbd className="course-toolbar__kbd" aria-hidden="true">
          /
        </kbd>
      </div>

      {showRoleFilter && (
        <div
          className="course-toolbar__segmented"
          role="radiogroup"
          aria-label="Show courses"
        >
          {roleOptions.map((option) => (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={filters.role === option.id}
              onClick={() => onChange({ role: option.id })}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}

      {terms.length > 1 && (
        <div className="course-toolbar__field">
          <label htmlFor={termId}>Term</label>
          <select
            id={termId}
            value={filters.term}
            onChange={(event) => onChange({ term: event.target.value })}
          >
            <option value="">All terms</option>
            {terms.map((term) => (
              <option key={term} value={term}>
                {term}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="course-toolbar__field">
        <label htmlFor={sortId}>Sort</label>
        <select
          id={sortId}
          value={filters.sort}
          onChange={(event) =>
            onChange({ sort: event.target.value as CourseSort })
          }
        >
          <option value="code">Course code</option>
          <option value="title">Title</option>
          <option value="term">Term</option>
          {showDeadlineSort && <option value="deadline">Next deadline</option>}
        </select>
      </div>

      <div
        className="course-toolbar__segmented course-toolbar__layout"
        role="radiogroup"
        aria-label="Layout"
      >
        {(["grid", "list"] as const).map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={layout === option}
            aria-label={option === "grid" ? "Grid" : "List"}
            title={option === "grid" ? "Grid" : "List"}
            onClick={() => onLayoutChange(option)}
          >
            {option === "grid" ? (
              <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                aria-hidden="true"
              >
                <path
                  d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                />
              </svg>
            ) : (
              <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                aria-hidden="true"
              >
                <path
                  d="M4 6h16M4 12h16M4 18h16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
