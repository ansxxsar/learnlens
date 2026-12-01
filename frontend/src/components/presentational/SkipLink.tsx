import type { MouseEvent } from "react";

// First thing a keyboard user reaches: jumps past the header to the page's
// <main>, whichever page is showing.
export function SkipLink() {
  const skip = (event: MouseEvent<HTMLAnchorElement>) => {
    const main = document.querySelector("main");
    if (!main) return;
    event.preventDefault();
    main.setAttribute("tabindex", "-1");
    main.focus();
  };

  return (
    <a className="skip-link" href="#main-content" onClick={skip}>
      Skip to main content
    </a>
  );
}
