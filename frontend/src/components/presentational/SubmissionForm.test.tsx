import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import type { SubmitStatus } from "../../hooks/useSubmitStatus";
import type { ProgrammingLanguage } from "../../types";
import { SubmissionForm } from "./SubmissionForm";

// CodeMirror cannot be typed into under jsdom, so the editor is replaced by a
// plain text box with the same label. The editor itself is not tested here.
vi.mock("./CodeEditor", () => ({
  default: ({
    value,
    labelId,
    onChange,
  }: {
    value: string;
    labelId: string;
    onChange: (value: string) => void;
  }) => (
    <textarea
      aria-labelledby={labelId}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  ),
}));

const idle: SubmitStatus = {
  isSaving: false,
  isSaved: false,
  error: null,
  fieldErrors: {},
};

interface HarnessProps {
  initialCode?: string;
  status?: SubmitStatus;
  savedAttempt?: number | null;
  restoredDraftAt?: Date | null;
  onSubmit?: () => void;
  onCancel?: () => void;
  onDiscardDraft?: () => void;
  onLanguageChange?: (language: ProgrammingLanguage) => void;
}

// Holds the code and language the way SubmissionContainer does, so the test
// can type and choose like a user.
function Harness({
  initialCode = "",
  status = idle,
  savedAttempt = null,
  restoredDraftAt = null,
  onSubmit = vi.fn(),
  onCancel = vi.fn(),
  onDiscardDraft = vi.fn(),
  onLanguageChange = vi.fn(),
}: HarnessProps) {
  const [code, setCode] = useState(initialCode);
  const [language, setLanguage] = useState<ProgrammingLanguage>("python");
  return (
    <SubmissionForm
      language={language}
      code={code}
      status={status}
      savedAttempt={savedAttempt}
      hasUnsubmittedChanges={false}
      restoredDraftAt={restoredDraftAt}
      focusLine={null}
      onLanguageChange={(next) => {
        setLanguage(next);
        onLanguageChange(next);
      }}
      onCodeChange={setCode}
      onDiscardDraft={onDiscardDraft}
      onSubmit={onSubmit}
      onCancel={onCancel}
    />
  );
}

const codeBox = () => screen.findByRole("textbox", { name: "Your code" });

describe("SubmissionForm", () => {
  it("offers all six languages and reports the chosen one", async () => {
    // Arrange
    const onLanguageChange = vi.fn();
    render(<Harness onLanguageChange={onLanguageChange} />);
    const select = screen.getByRole("combobox", { name: "Language" });

    // Act
    await userEvent.selectOptions(select, "Java");

    // Assert
    expect(screen.getAllByRole("option")).toHaveLength(6);
    expect(onLanguageChange).toHaveBeenCalledWith("java");
    expect(select).toHaveValue("java");
  });

  it("refuses to submit empty code and explains why", async () => {
    const onSubmit = vi.fn();
    render(<Harness onSubmit={onSubmit} />);
    await codeBox();

    await userEvent.click(screen.getByRole("button", { name: "Submit solution" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Write some code before submitting.",
    );
  });

  it("refuses to submit code that is only whitespace", async () => {
    const onSubmit = vi.fn();
    render(<Harness initialCode={"   \n  "} onSubmit={onSubmit} />);
    await codeBox();

    await userEvent.click(screen.getByRole("button", { name: "Submit solution" }));

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits once the student has typed code", async () => {
    const onSubmit = vi.fn();
    render(<Harness onSubmit={onSubmit} />);

    await userEvent.type(await codeBox(), "print(5)");
    await userEvent.click(screen.getByRole("button", { name: "Submit solution" }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("hides the empty-code error as soon as the student types", async () => {
    render(<Harness />);
    const box = await codeBox();
    await userEvent.click(screen.getByRole("button", { name: "Submit solution" }));
    expect(screen.getByRole("alert")).toBeInTheDocument();

    await userEvent.type(box, "x");

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("disables both buttons and shows progress while submitting", async () => {
    render(<Harness status={{ ...idle, isSaving: true }} />);

    expect(screen.getByRole("button", { name: "Submitting..." })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Close" })).toBeDisabled();
  });

  it("shows server errors for the whole form and for the code", async () => {
    const status: SubmitStatus = {
      ...idle,
      error: "This assignment is closed and no longer accepts attempts.",
      fieldErrors: { code: ["Ensure this field has no more than 50000 characters."] },
    };
    render(<Harness initialCode="print(1)" status={status} />);
    await codeBox();

    const alerts = screen.getAllByRole("alert").map((alert) => alert.textContent);

    expect(alerts).toContain(
      "This assignment is closed and no longer accepts attempts.",
    );
    expect(alerts).toContain("Ensure this field has no more than 50000 characters.");
  });

  it("confirms which attempt was saved", () => {
    render(<Harness savedAttempt={3} />);

    expect(screen.getByRole("status")).toHaveTextContent("Attempt 3 saved.");
  });

  it("closes the form when Close is clicked", async () => {
    const onCancel = vi.fn();
    render(<Harness onCancel={onCancel} />);

    await userEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("offers to discard a restored draft", async () => {
    const onDiscardDraft = vi.fn();
    render(
      <Harness
        restoredDraftAt={new Date("2026-12-08T10:30:00Z")}
        onDiscardDraft={onDiscardDraft}
      />,
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Discard and start from the last attempt" }),
    );

    expect(screen.getByText(/It has not been submitted yet/)).toBeInTheDocument();
    expect(onDiscardDraft).toHaveBeenCalledTimes(1);
  });
});
