import type { ReactNode } from "react";
import { ThemeSwitcherContainer } from "../containers/ThemeSwitcherContainer";
import { BrandLink } from "./BrandLink";

interface AuthLayoutProps {
  children: ReactNode;
  // Sign-in, registration and sign-out: a decorative background behind the card.
  backdrop?: boolean;
}

export function AuthLayout({ children, backdrop = false }: AuthLayoutProps) {
  return (
    <div className="app">
      <header className="app-header">
        <BrandLink />

        <ThemeSwitcherContainer />
      </header>

      <main
        className={backdrop ? "auth-page auth-page--backdrop" : "auth-page"}
      >
        {children}
      </main>
    </div>
  );
}
