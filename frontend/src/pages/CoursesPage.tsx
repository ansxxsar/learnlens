import { CoursesPageContainer } from "../components/containers/CoursesPageContainer";
import { MainNav } from "../components/presentational/MainNav";
import { PageHeader } from "../components/presentational/PageHeader";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { useAppStore } from "../store/useAppStore";

export function CoursesPage() {
  useDocumentTitle("Courses");
  const isTeacher = useAppStore(
    (state) => state.student?.accountType === "teacher",
  );

  return (
    <div className="app">
      <PageHeader>
        <MainNav showProgress={!isTeacher} />
      </PageHeader>

      <main className="courses-page">
        <div className="courses-page__heading">
          <span className="eyebrow">Courses</span>
          <h1>{isTeacher ? "Courses I teach" : "My courses"}</h1>
          <p>
            {isTeacher
              ? "Open a course to manage its assignments, or jump straight to its gradebook."
              : "Every course you are enrolled in, with your tasks and next deadlines."}
          </p>
        </div>
        <CoursesPageContainer />
      </main>
    </div>
  );
}
