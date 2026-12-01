import { Suspense, lazy, useId, useState } from "react";
import type { FormEvent } from "react";
import { languageOptions } from "../../data/languages";
import type { SubmitStatus } from "../../hooks/useSubmitStatus";
import type { ProgrammingLanguage } from "../../types";
import { MAX_CODE_LENGTH } from "../../utils/code";

// Loaded with the submission panel only, not with every page.
const CodeEditor = lazy(() => import("./CodeEditor"));

interface SubmissionFormProps {
  language: ProgrammingLanguage;
  code: string;
  status: SubmitStatus;
  savedAttempt: number | null;
  // Code typed since the last submission, kept for this browser tab.
  hasUnsubmittedChanges: boolean;
  restoredDraftAt: Date | null;
  focusLine: { line: number; request: number } | null;
  onLanguageChange: (language: ProgrammingLanguage) => void;
  onCodeChange: (code: string) => void;
  onDiscardDraft: () => void;
  onSubmit: () => void;
  onCancel: () => void;
}

const timeFormatter = new Intl.DateTimeFormat("en-GB", { timeStyle: "short" });

export function SubmissionForm({
  language,
  code,
  status,
  savedAttempt,
  hasUnsubmittedChanges,
  restoredDraftAt,
  focusLine,
  onLanguageChange,
  onCodeChange,
  onDiscardDraft,
  onSubmit,
  onCancel,
}: SubmissionFormProps) {
  const languageId = useId();
  const codeLabelId = useId();
  const hintId = useId();
  const [emptyError, setEmptyError] = useState(false);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    // The editor is not a native field, so "required" is checked here.
    if (!code.trim()) {
      setEmptyError(true);
      return;
    }
    onSubmit();
  };

  const codeErrors = [
    ...(emptyError ? ["Write some code before submitting."] : []),
    ...(status.fieldErrors.code ?? []),
  ];
  const isNearLimit = code.length > MAX_CODE_LENGTH * 0.9;

  return (
    <form className="auth-form submission-form" onSubmit={handleSubmit}>
      {status.error && (
        <p className="error-message" role="alert">
          {status.error}
        </p>
      )}

      {restoredDraftAt && (
        <div className="submission-form__draft" role="status">
          <span>
            Restored the code you were writing at{" "}
            {timeFormatter.format(restoredDraftAt)}. It has not been submitted
            yet.
          </span>
          <button
            type="button"
            className="submission-form__link-button"
            onClick={onDiscardDraft}
          >
            Discard and start from the last attempt
          </button>
        </div>
      )}

      <div className="auth-form__field">
        <label htmlFor={languageId}>Language</label>
        <select
          id={languageId}
          className="account-card__select"
          value={language}
          onChange={(event) =>
            onLanguageChange(event.target.value as ProgrammingLanguage)
          }
        >
          {languageOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className="auth-form__field">
        <div className="submission-form__label-row">
          <span id={codeLabelId}>Your code</span>
          {hasUnsubmittedChanges && (
            <span className="submission-form__unsaved">Not submitted yet</span>
          )}
        </div>
        <Suspense
          fallback={
            <div
              className="code-editor code-editor--loading"
              aria-hidden="true"
            />
          }
        >
          <CodeEditor
            value={code}
            language={language}
            labelId={codeLabelId}
            describedById={hintId}
            invalid={codeErrors.length > 0}
            focusLine={focusLine}
            onChange={(value) => {
              setEmptyError(false);
              onCodeChange(value);
            }}
          />
        </Suspense>
        <span id={hintId} className="submission-form__hint">
          <span>Tab indents. Press Esc, then Tab, to leave the editor.</span>
          <span className={isNearLimit ? "submission-form__count--near" : ""}>
            {code.length.toLocaleString("en-GB")} /{" "}
            {MAX_CODE_LENGTH.toLocaleString("en-GB")} characters
          </span>
        </span>
        {codeErrors.length > 0 && (
          <span className="auth-form__field-error" role="alert">
            {codeErrors.join(" ")}
          </span>
        )}
      </div>

      {savedAttempt !== null && (
        <p className="account-card__saved" role="status">
          Attempt {savedAttempt} saved. It counts for today's progress, and its
          test results will appear below.
        </p>
      )}

      <div className="account-card__row">
        <button
          className="primary-button"
          type="submit"
          disabled={status.isSaving}
        >
          {status.isSaving ? "Submitting..." : "Submit solution"}
        </button>
        <button
          className="secondary-button"
          type="button"
          disabled={status.isSaving}
          onClick={onCancel}
        >
          Close
        </button>
      </div>
    </form>
  );
}
