import { useEffect, useMemo, useState } from "react";
import { useSubmitStatus } from "../../hooks/useSubmitStatus";
import { fetchMyAttempts, submitAttempt } from "../../services/api";
import { useAppStore } from "../../store/useAppStore";
import type { ProgrammingLanguage, Submission } from "../../types";
import {
  compareAttempts,
  findApprovedGrade,
  findPreviousRun,
} from "../../utils/attempts";
import { readDraft, removeDraft, saveDraft } from "../../utils/drafts";
import { isPending } from "../../utils/testResults";
import { AttemptHistory } from "../presentational/AttemptHistory";
import { AttemptResults } from "../presentational/AttemptResults";
import { SubmissionForm } from "../presentational/SubmissionForm";
import { Skeleton } from "../presentational/Skeleton";
import { toast } from "../../store/useToastStore";

// How often a running attempt is checked, and when the page stops asking.
// The attempt keeps running on the server either way.
const POLL_INTERVAL_MS = 2_000;
const POLL_GIVE_UP_MS = 3 * 60_000;

interface SubmissionContainerProps {
  courseId: number;
  assignmentId: number;
  onSubmitted: (attemptNumber: number) => void;
  onClose: () => void;
}

export function SubmissionContainer({
  courseId,
  assignmentId,
  onSubmitted,
  onClose,
}: SubmissionContainerProps) {
  const preferredLanguage = useAppStore(
    (state) => state.student?.preferredLanguage,
  );
  const [language, setLanguage] = useState<ProgrammingLanguage>(
    preferredLanguage ?? "python",
  );
  const [code, setCode] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [savedAttempt, setSavedAttempt] = useState<number | null>(null);
  // Every attempt, newest first, exactly as the server returned it.
  const [attempts, setAttempts] = useState<Submission[]>([]);
  // The attempt whose results are shown; null means the newest one.
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [pollStartedAt, setPollStartedAt] = useState(() => Date.now());
  const [pollTimedOut, setPollTimedOut] = useState(false);
  const [restoredDraftAt, setRestoredDraftAt] = useState<Date | null>(null);
  const [focusLine, setFocusLine] = useState<{
    line: number;
    request: number;
  } | null>(null);
  const { status, run } = useSubmitStatus();

  // Starts from the last attempt, so fixing a mistake does not mean retyping.
  useEffect(() => {
    let isCurrent = true;

    fetchMyAttempts(courseId, assignmentId)
      .then((history) => {
        if (!isCurrent) return;
        setAttempts(history);
        const [newest] = history;
        const draft = readDraft(courseId, assignmentId);
        if (draft && draft.code !== (newest?.code ?? "")) {
          // Code typed before a reload or before leaving the page.
          setCode(draft.code);
          setLanguage(draft.language);
          setRestoredDraftAt(new Date(draft.savedAt));
        } else if (newest) {
          setCode(newest.code);
          if (newest.language) setLanguage(newest.language);
        }
      })
      // Without the history the student can still write a fresh attempt.
      .catch(() => undefined)
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [courseId, assignmentId]);

  const latest = attempts[0] ?? null;
  const latestId = latest?.id;
  const latestIsPending = latest !== null && isPending(latest);

  // Asks for news until the newest attempt has finished running.
  useEffect(() => {
    if (!latestIsPending) return;
    let isCurrent = true;

    const timer = window.setInterval(() => {
      if (Date.now() - pollStartedAt > POLL_GIVE_UP_MS) {
        window.clearInterval(timer);
        // Says so instead of showing "Running..." forever.
        if (isCurrent) setPollTimedOut(true);
        return;
      }
      fetchMyAttempts(courseId, assignmentId)
        .then((history) => {
          if (isCurrent && history.some((item) => item.id === latestId)) {
            setAttempts(history);
          }
        })
        // A failed check is tried again on the next tick.
        .catch(() => undefined);
    }, POLL_INTERVAL_MS);

    return () => {
      isCurrent = false;
      window.clearInterval(timer);
    };
  }, [courseId, assignmentId, latestId, latestIsPending, pollStartedAt]);

  // What the editor holds compared with the last submitted code.
  const baseline = latest?.code ?? "";
  const hasUnsubmittedChanges = code !== baseline && code.trim() !== "";

  // The browser asks before closing or reloading the tab with unsent code.
  useEffect(() => {
    if (!hasUnsubmittedChanges) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsubmittedChanges]);

  const keepDraft = (nextCode: string, nextLanguage: ProgrammingLanguage) => {
    if (nextCode === baseline || !nextCode.trim()) {
      removeDraft(courseId, assignmentId);
    } else {
      saveDraft(courseId, assignmentId, {
        code: nextCode,
        language: nextLanguage,
      });
    }
  };

  const discardDraft = () => {
    removeDraft(courseId, assignmentId);
    setRestoredDraftAt(null);
    setCode(baseline);
    if (latest?.language) setLanguage(latest.language);
  };

  const shown = attempts.find((attempt) => attempt.id === selectedId) ?? latest;

  const comparison = useMemo(() => {
    if (!shown) return null;
    const previous = findPreviousRun(attempts, shown);
    return previous ? compareAttempts(shown, previous) : null;
  }, [attempts, shown]);

  const approved = findApprovedGrade(attempts);
  // Shown when the attempt on screen is not the graded one, so the approved
  // grade never disappears just because the student tried again.
  const showApprovedNote =
    approved !== null && shown !== null && shown.grade === null;

  const handleSubmit = async () => {
    setSavedAttempt(null);
    await run(async () => {
      const attempt = await submitAttempt(
        courseId,
        assignmentId,
        language,
        code,
      );
      setSavedAttempt(attempt.attemptNumber);
      removeDraft(courseId, assignmentId);
      setRestoredDraftAt(null);
      setAttempts((current) => [attempt, ...current]);
      setSelectedId(null);
      setPollStartedAt(Date.now());
      setPollTimedOut(false);
      onSubmitted(attempt.attemptNumber);
      toast(
        `Attempt ${attempt.attemptNumber} submitted. Running the tests...`,
        "info",
      );
    });
  };

  const checkAgain = () => {
    setPollTimedOut(false);
    setPollStartedAt(Date.now());
  };

  if (isLoading) {
    return <Skeleton label="Loading your last attempt" variant="panel" />;
  }

  const isViewingOlder = shown !== null && shown.id !== latestId;

  return (
    <>
      <SubmissionForm
        language={language}
        code={code}
        status={status}
        savedAttempt={savedAttempt}
        hasUnsubmittedChanges={hasUnsubmittedChanges}
        restoredDraftAt={restoredDraftAt}
        focusLine={focusLine}
        onLanguageChange={(value) => {
          setLanguage(value);
          keepDraft(code, value);
        }}
        onCodeChange={(value) => {
          setCode(value);
          setSavedAttempt(null);
          keepDraft(value, language);
        }}
        onDiscardDraft={discardDraft}
        onSubmit={() => void handleSubmit()}
        onCancel={onClose}
      />

      {showApprovedNote && (
        <p className="student-grade student-grade--note" role="status">
          <strong>
            Approved grade: {approved.grade.points} / {approved.grade.maxPoints}
          </strong>
          <span className="auth-form__hint">
            From attempt {approved.attemptNumber}. Newer attempts are graded
            only after your teacher reviews them.
          </span>
        </p>
      )}

      {isViewingOlder && (
        <div className="attempt-viewing" role="status">
          <span>
            You are viewing attempt {shown.attemptNumber}. It is kept exactly as
            you submitted it.
          </span>
          <div className="attempt-viewing__actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                setCode(shown.code);
                if (shown.language) setLanguage(shown.language);
                setSavedAttempt(null);
                keepDraft(shown.code, shown.language ?? language);
              }}
            >
              Put this code in the editor
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => setSelectedId(null)}
            >
              Back to the latest
            </button>
          </div>
        </div>
      )}

      {shown && (
        <AttemptResults
          attempt={shown}
          comparison={comparison}
          // Line numbers only match while the editor holds this attempt's code.
          onShowLine={
            shown.code === code
              ? (line) =>
                  setFocusLine((current) => ({
                    line,
                    request: (current?.request ?? 0) + 1,
                  }))
              : undefined
          }
        />
      )}

      {pollTimedOut && latestIsPending && !isViewingOlder && (
        <div className="attempt-viewing" role="status">
          <span>
            Checking is taking longer than usual. Your attempt is saved and will
            still be checked.
          </span>
          <div className="attempt-viewing__actions">
            <button
              type="button"
              className="secondary-button"
              onClick={checkAgain}
            >
              Check again
            </button>
          </div>
        </div>
      )}

      {shown && (
        <AttemptHistory
          attempts={attempts}
          selectedId={shown.id}
          onSelect={(id) => setSelectedId(id === latestId ? null : id)}
        />
      )}
    </>
  );
}
