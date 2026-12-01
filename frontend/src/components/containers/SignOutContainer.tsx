import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAppStore } from "../../store/useAppStore";
import { SignOutPanel } from "../presentational/SignOutPanel";
import type { AuthTab } from "../presentational/SignOutPanel";
import { RegisterContainer } from "./RegisterContainer";
import { SignInContainer } from "./SignInContainer";
import { Skeleton } from "../presentational/Skeleton";

export function SignOutContainer() {
  const navigate = useNavigate();
  const student = useAppStore((state) => state.student);
  const isSigningOut = useAppStore((state) => state.isSigningOut);
  const isSignedOut = useAppStore((state) => state.isSignedOut);
  const error = useAppStore((state) => state.error);
  const signOut = useAppStore((state) => state.signOut);
  const isAuthChecked = useAppStore((state) => state.isAuthChecked);
  const clearAuthErrors = useAppStore((state) => state.clearAuthErrors);
  const [activeTab, setActiveTab] = useState<AuthTab>("sign-in");
  // Signing in again clears the store's isSignedOut flag, so this page
  // remembers that it got here by signing out.
  const [didSignOut, setDidSignOut] = useState(false);

  const handleConfirm = async () => {
    await signOut();
    // signOut reports failure through the store instead of throwing.
    if (useAppStore.getState().isSignedOut) setDidSignOut(true);
  };

  if (!isAuthChecked) {
    return <Skeleton label="Loading" variant="panel" />;
  }

  // Signed in again from the forms on this page: go home.
  if (didSignOut && student) {
    return <Navigate to="/" replace />;
  }

  // Nobody to sign out, for example after reloading this page once signed out.
  if (!student && !isSignedOut) {
    return <Navigate to="/sign-in" replace />;
  }

  return (
    <SignOutPanel
      account={
        student && {
          name: student.name,
          email: student.email,
          initials: student.initials,
          photoUrl: student.photoUrl,
        }
      }
      isSigningOut={isSigningOut}
      isSignedOut={isSignedOut}
      error={error}
      activeTab={activeTab}
      signInForm={<SignInContainer embedded />}
      registerForm={<RegisterContainer embedded />}
      onTabChange={(tab) => {
        // Errors from one form must not show up under the other.
        clearAuthErrors();
        setActiveTab(tab);
      }}
      onConfirm={() => void handleConfirm()}
      onCancel={() => navigate("/")}
    />
  );
}
