import { Link, useLocation } from "react-router-dom";
import { AuthLayout } from "../components/presentational/AuthLayout";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useAppStore } from "../store/useAppStore";

export function NotFoundPage() {
  useDocumentTitle("Page not found");
  const { pathname } = useLocation();
  const isSignedIn = useAppStore((state) => state.student !== null);

  return (
    <AuthLayout>
      <section className="auth-panel status-page">
        <span className="status-page__code" aria-hidden="true">
          404
        </span>
        <h1>Page not found</h1>
        <p>
          There is no page at{" "}
          <code className="status-page__path">{pathname}</code>. The link may be
          old, or the address has a typo.
        </p>
        <div className="status-page__actions">
          <Link className="primary-button" to="/">
            {isSignedIn ? "Go to my courses" : "Go to the home page"}
          </Link>
          {!isSignedIn && (
            <Link className="secondary-button" to="/sign-in">
              Sign in
            </Link>
          )}
        </div>
      </section>
    </AuthLayout>
  );
}
