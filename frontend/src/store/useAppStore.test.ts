import { beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "../services/api";
import { makeProfile, makeProgress } from "../test/fixtures";
import { readDraft, saveDraft } from "../utils/drafts";
import { useAppStore } from "./useAppStore";

// No real network: every API call the store makes is replaced. ApiError stays
// real, because the store checks `instanceof ApiError`.
vi.mock("../services/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../services/api")>();
  return {
    ApiError: actual.ApiError,
    fetchCurrentStudent: vi.fn(),
    fetchProgress: vi.fn(),
    register: vi.fn(),
    removeProfilePhoto: vi.fn(),
    signIn: vi.fn(),
    signOut: vi.fn(),
    updateProfile: vi.fn(),
    uploadProfilePhoto: vi.fn(),
  };
});

const initialState = useAppStore.getState();

beforeEach(() => {
  vi.mocked(api.signIn).mockReset();
  vi.mocked(api.signOut).mockReset();
  vi.mocked(api.fetchCurrentStudent).mockReset();
  vi.mocked(api.fetchProgress).mockReset();
  useAppStore.setState(initialState, true);
});

describe("signIn", () => {
  it("stores the student after a successful sign-in", async () => {
    // Arrange
    const student = makeProfile({ name: "Aru Student" });
    vi.mocked(api.signIn).mockResolvedValue(student);

    // Act
    await useAppStore.getState().signIn("a@sdu.edu.kz", "correct-password");

    // Assert
    const state = useAppStore.getState();
    expect(api.signIn).toHaveBeenCalledWith("a@sdu.edu.kz", "correct-password");
    expect(state.student).toEqual(student);
    expect(state.isAuthenticating).toBe(false);
    expect(state.authError).toBeNull();
  });

  it("shows the server message and field errors when sign-in is refused", async () => {
    vi.mocked(api.signIn).mockRejectedValue(
      new api.ApiError(400, "Please check the highlighted fields.", {
        email: ["Enter a valid email address."],
      }),
    );

    await useAppStore.getState().signIn("not-an-email", "x");

    const state = useAppStore.getState();
    expect(state.student).toBeNull();
    expect(state.isAuthenticating).toBe(false);
    expect(state.authError).toBe("Please check the highlighted fields.");
    expect(state.authFieldErrors).toEqual({
      email: ["Enter a valid email address."],
    });
  });

  it("shows a generic message when the failure is not an Error", async () => {
    vi.mocked(api.signIn).mockRejectedValue("network down");

    await useAppStore.getState().signIn("a@sdu.edu.kz", "x");

    expect(useAppStore.getState().authError).toBe(
      "Something went wrong. Please try again.",
    );
    expect(useAppStore.getState().authFieldErrors).toEqual({});
  });
});

describe("loadSession", () => {
  it("treats the visitor as signed out when the session cannot be confirmed", async () => {
    useAppStore.setState({ student: makeProfile() });
    vi.mocked(api.fetchCurrentStudent).mockRejectedValue(new Error("401"));

    await useAppStore.getState().loadSession();

    expect(useAppStore.getState().student).toBeNull();
    expect(useAppStore.getState().isAuthChecked).toBe(true);
  });

  it("stores the signed-in student", async () => {
    const student = makeProfile();
    vi.mocked(api.fetchCurrentStudent).mockResolvedValue(student);

    await useAppStore.getState().loadSession();

    expect(useAppStore.getState().student).toEqual(student);
    expect(useAppStore.getState().isAuthChecked).toBe(true);
  });
});

describe("signOut", () => {
  it("removes the student, their progress and unsent code drafts", async () => {
    // Arrange
    useAppStore.setState({ student: makeProfile(), progress: makeProgress() });
    saveDraft(1, 10, { code: "my unsent code", language: "python" });
    vi.mocked(api.signOut).mockResolvedValue();

    // Act
    await useAppStore.getState().signOut();

    // Assert
    const state = useAppStore.getState();
    expect(state.student).toBeNull();
    expect(state.progress).toBeNull();
    expect(state.isSignedOut).toBe(true);
    expect(readDraft(1, 10)).toBeNull();
  });

  it("keeps the student signed in and shows an error when sign-out fails", async () => {
    const student = makeProfile();
    useAppStore.setState({ student });
    saveDraft(1, 10, { code: "keep me", language: "python" });
    vi.mocked(api.signOut).mockRejectedValue(new Error("500"));

    await useAppStore.getState().signOut();

    const state = useAppStore.getState();
    expect(state.student).toEqual(student);
    expect(state.isSigningOut).toBe(false);
    expect(state.error).toBe("Unable to sign out. Please try again.");
    expect(readDraft(1, 10)?.code).toBe("keep me");
  });
});

describe("loadProgress", () => {
  it("stores progress from the API", async () => {
    const progress = makeProgress({ streakDays: 3 });
    vi.mocked(api.fetchProgress).mockResolvedValue(progress);

    await useAppStore.getState().loadProgress();

    expect(useAppStore.getState().progress).toEqual(progress);
    expect(useAppStore.getState().error).toBeNull();
  });

  it("shows an error when progress cannot be loaded", async () => {
    vi.mocked(api.fetchProgress).mockRejectedValue(new Error("500"));

    await useAppStore.getState().loadProgress();

    expect(useAppStore.getState().error).toBe("Unable to load your progress.");
  });
});

describe("setThemePreference", () => {
  it("applies and remembers a dark theme, and forgets it for system", () => {
    useAppStore.getState().setThemePreference("dark");

    expect(useAppStore.getState().themePreference).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem("learnlens-theme")).toBe("dark");

    useAppStore.getState().setThemePreference("system");

    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(window.localStorage.getItem("learnlens-theme")).toBeNull();
  });
});
