import { describe, expect, it } from "vitest";
import { languageOptions } from "./languages";

describe("languageOptions", () => {
  it("offers exactly the six languages the backend accepts", () => {
    // Arrange: the ids in backend/submissions/languages.py (ENTRY_FILES).
    const backendIds = ["python", "java", "cpp", "javascript", "html", "css"];

    // Act
    const ids = languageOptions.map((option) => option.id);

    // Assert
    expect([...ids].sort()).toEqual([...backendIds].sort());
  });

  it("has no duplicate ids or labels", () => {
    const ids = languageOptions.map((option) => option.id);
    const labels = languageOptions.map((option) => option.label);

    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it("shows readable names, not ids, for languages with special spelling", () => {
    const labelOf = (id: string) =>
      languageOptions.find((option) => option.id === id)?.label;

    expect(labelOf("cpp")).toBe("C++");
    expect(labelOf("javascript")).toBe("JavaScript");
  });
});
