import { useEffect } from "react";

// "Gradebook · LearnLens" in the browser tab, so several open tabs can be told
// apart and screen readers announce the page on navigation.
export function useDocumentTitle(title: string | null) {
  useEffect(() => {
    document.title = title ? `${title} · LearnLens` : "LearnLens";
  }, [title]);
}
