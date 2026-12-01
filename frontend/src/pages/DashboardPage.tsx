import { MyCoursesContainer } from "../components/containers/MyCoursesContainer";
import { ProgressContainer } from "../components/containers/ProgressContainer";
import { PageHeader } from "../components/presentational/PageHeader";
import { useAppStore } from "../store/useAppStore";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { MainNav } from "../components/presentational/MainNav";
import { COURSES_PATH } from "../utils/coursesNavigation";

export function DashboardPage() {
  useDocumentTitle("My courses");
  // Loaded by ProgressContainer below; the hero shows the same streak.
  const progress = useAppStore((state) => state.progress);
  const { hash } = useLocation();

  // "Progress" in the header links to /#progress; the section only exists
  // once the progress has loaded, so scroll when it appears.
  useEffect(() => {
    if (hash !== "#progress" || !progress) return;
    document
      .getElementById("progress")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [hash, progress]);

  return (
    <div className="app">
      <PageHeader>
        <MainNav showProgress />
      </PageHeader>

      <section className="hero" id="dashboard">
        <div>
          <span className="eyebrow">Student · Welcome back</span>
          <h1>Turn every attempt into progress.</h1>
          <p>
            Write code in Python, Java, C++, JavaScript, HTML, or CSS,
            understand your mistakes, and receive a clear next step.
          </p>
        </div>

        {progress && (
          <div className="hero__streak">
            <strong>
              {progress.streakDays} {progress.streakDays === 1 ? "day" : "days"}
            </strong>
            <span>learning streak</span>
          </div>
        )}
      </section>

      <main>
        <MyCoursesContainer
          title="My courses"
          viewAllTo={COURSES_PATH}
          emptyMessage="You are not enrolled in any course yet. Your teacher or an administrator will add you."
        />

        <div className="dashboard">
          <ProgressContainer />
        </div>
      </main>
    </div>
  );
}
