import { create } from "zustand";

export type ToastTone = "success" | "info" | "error";

export interface Toast {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastState {
  toasts: Toast[];
  push: (message: string, tone?: ToastTone) => void;
  dismiss: (id: number) => void;
}

// Long enough to read a short sentence; errors stay until dismissed, because
// missing one matters more than a confirmation.
const TOAST_DURATION_MS = 4_500;
// Older confirmations make room so the corner never fills the screen.
const MAX_TOASTS = 3;

let nextId = 1;

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  push: (message, tone = "success") => {
    const id = nextId++;
    set({
      toasts: [...get().toasts, { id, message, tone }].slice(-MAX_TOASTS),
    });
    if (tone !== "error") {
      window.setTimeout(() => get().dismiss(id), TOAST_DURATION_MS);
    }
  },
  dismiss: (id) => {
    set({ toasts: get().toasts.filter((toast) => toast.id !== id) });
  },
}));

// Short form for containers: toast("Grade approved").
export const toast = (message: string, tone?: ToastTone) =>
  useToastStore.getState().push(message, tone);
