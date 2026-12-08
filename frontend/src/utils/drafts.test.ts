import { describe, expect, it, vi } from "vitest";
import { clearAllDrafts, readDraft, removeDraft, saveDraft } from "./drafts";

describe("code drafts", () => {
  it("returns a saved draft for the same course and assignment", () => {
    // Arrange
    saveDraft(1, 10, { code: "print(1)", language: "python" });

    // Act
    const draft = readDraft(1, 10);

    // Assert
    expect(draft).toMatchObject({ code: "print(1)", language: "python" });
    expect(Number.isNaN(Date.parse(draft?.savedAt ?? ""))).toBe(false);
  });

  it("keeps drafts of different assignments apart", () => {
    saveDraft(1, 10, { code: "first", language: "python" });
    saveDraft(1, 11, { code: "second", language: "java" });

    expect(readDraft(1, 10)?.code).toBe("first");
    expect(readDraft(1, 11)?.code).toBe("second");
    expect(readDraft(2, 10)).toBeNull();
  });

  it("stores drafts in sessionStorage, never in localStorage", () => {
    saveDraft(1, 10, { code: "secret", language: "python" });

    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(1);
  });

  it("removes one draft without touching others", () => {
    saveDraft(1, 10, { code: "first", language: "python" });
    saveDraft(1, 11, { code: "second", language: "python" });

    removeDraft(1, 10);

    expect(readDraft(1, 10)).toBeNull();
    expect(readDraft(1, 11)?.code).toBe("second");
  });

  it("clears every draft but leaves unrelated storage alone", () => {
    saveDraft(1, 10, { code: "first", language: "python" });
    saveDraft(2, 20, { code: "second", language: "cpp" });
    window.sessionStorage.setItem("other-app-key", "keep");

    clearAllDrafts();

    expect(readDraft(1, 10)).toBeNull();
    expect(readDraft(2, 20)).toBeNull();
    expect(window.sessionStorage.getItem("other-app-key")).toBe("keep");
  });

  it("ignores a stored draft that is not valid JSON or misses fields", () => {
    window.sessionStorage.setItem("learnlens:draft:1:10", "{not json");
    window.sessionStorage.setItem(
      "learnlens:draft:1:11",
      JSON.stringify({ code: "x" }),
    );

    expect(readDraft(1, 10)).toBeNull();
    expect(readDraft(1, 11)).toBeNull();
  });

  it("keeps working when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });

    expect(() =>
      saveDraft(1, 10, { code: "x", language: "python" }),
    ).not.toThrow();
    expect(readDraft(1, 10)).toBeNull();
  });
});
