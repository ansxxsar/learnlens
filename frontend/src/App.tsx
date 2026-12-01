import "./App.css";
import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { GuestOnly, RequireAuth } from "./components/containers/AuthGuards";
import { AboutPage } from "./pages/AboutPage";
import { AccountPage } from "./pages/AccountPage";
import { CoursePage } from "./pages/CoursePage";
import { GradebookPage } from "./pages/GradebookPage";
import { HomeGate } from "./components/containers/HomeGate";
import { RegisterPage } from "./pages/RegisterPage";
import { SignInPage } from "./pages/SignInPage";
import { SignOutPage } from "./pages/SignOutPage";
import { useAppStore } from "./store/useAppStore";
import { ABOUT_PATH } from "./utils/aboutNavigation";
import { ErrorBoundary } from "./components/containers/ErrorBoundary";
import { Toaster } from "./components/containers/Toaster";
import { SkipLink } from "./components/presentational/SkipLink";
import { NotFoundPage } from "./pages/NotFoundPage";
import { CoursesPage } from "./pages/CoursesPage";
import { COURSES_PATH } from "./utils/coursesNavigation";

function App() {
  const loadSession = useAppStore((state) => state.loadSession);
  const { pathname, hash } = useLocation();

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  // A new page starts at the top, even after a long page was scrolled down.
  // A link to a section ("/#progress") scrolls there instead (DashboardPage).
  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, hash]);

  return (
    <ErrorBoundary>
      <SkipLink />
      <Routes>
        {/* Dashboard when signed in, the public landing page otherwise. */}
        <Route path="/" element={<HomeGate />} />
        <Route element={<RequireAuth />}>
          <Route path="/account" element={<AccountPage />} />
          {/* Not "/courses": the dev server sends that path to the API. */}
          <Route path={COURSES_PATH} element={<CoursesPage />} />
          <Route path="/course/:courseId" element={<CoursePage />} />
          <Route
            path="/course/:courseId/gradebook"
            element={<GradebookPage />}
          />
        </Route>
        <Route element={<GuestOnly />}>
          <Route path="/sign-in" element={<SignInPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
        <Route path={ABOUT_PATH} element={<AboutPage />} />
        <Route path="/sign-out" element={<SignOutPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <Toaster />
    </ErrorBoundary>
  );
}

export default App;
