import { useRef } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { Link } from "react-router-dom";
import { Avatar } from "./Avatar";

export type AuthTab = "sign-in" | "register";

interface SignOutAccount {
  name: string;
  email: string;
  initials: string;
  photoUrl: string | null;
}

interface SignOutPanelProps {
  account: SignOutAccount | null;
  isSigningOut: boolean;
  isSignedOut: boolean;
  error: string | null;
  activeTab: AuthTab;
  // The forms come from containers, so this component stays presentational.
  signInForm: ReactNode;
  registerForm: ReactNode;
  onTabChange: (tab: AuthTab) => void;
  onConfirm: () => void;
  onCancel: () => void;
}

const tabs: { id: AuthTab; label: string }[] = [
  { id: "sign-in", label: "Sign in" },
  { id: "register", label: "Create account" },
];

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        d="M5 12.5l4.2 4.2L19 7"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function WarningIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        d="M12 8v5m0 3.5v.01M10.3 3.9L2.6 17.2A2 2 0 004.3 20h15.4a2 2 0 001.7-2.8L13.7 3.9a2 2 0 00-3.4 0z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DeviceIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        d="M4 5h16v10H4zM2 19h20M9 15v4m6-4v4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Step 1: confirm. Step 2: signed out, with sign-in and registration on the
// same page so nobody has to look for them.
export function SignOutPanel({
  account,
  isSigningOut,
  isSignedOut,
  error,
  activeTab,
  signInForm,
  registerForm,
  onTabChange,
  onConfirm,
  onCancel,
}: SignOutPanelProps) {
  const tabRefs = useRef<Record<AuthTab, HTMLButtonElement | null>>({
    "sign-in": null,
    register: null,
  });

  // WAI-ARIA tabs: arrow keys, Home and End move between the two tabs.
  const handleTabKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = tabs.findIndex((tab) => tab.id === activeTab);
    let next: number | null = null;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    if (event.key === "ArrowLeft")
      next = (index - 1 + tabs.length) % tabs.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = tabs.length - 1;
    if (next === null) return;
    event.preventDefault();
    const tab = tabs[next].id;
    onTabChange(tab);
    tabRefs.current[tab]?.focus();
  };

  if (isSignedOut) {
    return (
      <section className="auth-panel signout-panel signout-panel--done">
        <div className="signout-done__header" aria-live="polite">
          <span className="signout-done__badge" aria-hidden="true">
            <CheckIcon />
          </span>
          <h1>You're signed out</h1>
          <p>
            Your attempts, feedback and grades are saved. Sign in again or
            create an account to continue.
          </p>
        </div>

        <div className="auth-tabs" role="tablist" aria-label="Account">
          {tabs.map((tab) => {
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                ref={(node) => {
                  tabRefs.current[tab.id] = node;
                }}
                type="button"
                role="tab"
                id={`auth-tab-${tab.id}`}
                aria-selected={isActive}
                aria-controls={`auth-panel-${tab.id}`}
                tabIndex={isActive ? 0 : -1}
                className="auth-tabs__tab"
                onClick={() => onTabChange(tab.id)}
                onKeyDown={handleTabKey}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div
          role="tabpanel"
          id={`auth-panel-${activeTab}`}
          aria-labelledby={`auth-tab-${activeTab}`}
          className="auth-tabs__panel"
        >
          {activeTab === "sign-in" ? signInForm : registerForm}
        </div>

        <p className="signout-panel__footnote">
          Using a shared computer? Close this browser window when you're done.
        </p>
      </section>
    );
  }

  return (
    <section
      className="auth-panel signout-panel"
      aria-labelledby="signout-title"
    >
      <span className="eyebrow">Account</span>
      <h1 id="signout-title">Sign out of LearnLens?</h1>

      {account && (
        <div className="signout-account">
          <Avatar
            className="signout-account__avatar"
            initials={account.initials}
            photoUrl={account.photoUrl}
          />
          <div className="signout-account__text">
            <strong>{account.name}</strong>
            <span>{account.email}</span>
          </div>
        </div>
      )}

      <h2 className="signout-checklist__title">Before you go</h2>
      <ul className="signout-checklist">
        <li className="signout-checklist__item signout-checklist__item--ok">
          <span className="signout-checklist__icon">
            <CheckIcon />
          </span>
          <span>Submitted attempts, feedback and grades stay saved.</span>
        </li>
        <li className="signout-checklist__item signout-checklist__item--warn">
          <span className="signout-checklist__icon">
            <WarningIcon />
          </span>
          <span>Code you typed but did not submit will be lost.</span>
        </li>
        <li className="signout-checklist__item">
          <span className="signout-checklist__icon">
            <DeviceIcon />
          </span>
          <span>
            Only this browser is signed out. To sign out everywhere,{" "}
            <Link to="/account">change your password</Link>.
          </span>
        </li>
      </ul>

      {error && (
        <p className="error-message" role="alert">
          {error}
        </p>
      )}

      <div className="signout-panel__actions">
        <button
          type="button"
          className="primary-button"
          onClick={onConfirm}
          disabled={isSigningOut}
        >
          {isSigningOut ? "Signing out..." : "Sign out"}
        </button>
        <button
          type="button"
          className="secondary-button"
          onClick={onCancel}
          disabled={isSigningOut}
        >
          Stay signed in
        </button>
      </div>
    </section>
  );
}
