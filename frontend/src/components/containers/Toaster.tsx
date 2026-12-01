import { useToastStore } from "../../store/useToastStore";

// One live region for every confirmation, so screen readers announce them.
// Toasts repeat what the page already shows; nothing exists only here.
export function Toaster() {
  const toasts = useToastStore((state) => state.toasts);
  const dismiss = useToastStore((state) => state.dismiss);

  return (
    <div className="toaster" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast--${toast.tone}`}>
          <span className="toast__icon" aria-hidden="true">
            {toast.tone === "success"
              ? "✓"
              : toast.tone === "error"
                ? "!"
                : "i"}
          </span>
          <span className="toast__message">{toast.message}</span>
          <button
            type="button"
            className="toast__close"
            aria-label="Dismiss notification"
            onClick={() => dismiss(toast.id)}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
