import { MyCoursesContainer } from "../components/containers/MyCoursesContainer";
import { PageHeader } from "../components/presentational/PageHeader";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { MainNav } from "../components/presentational/MainNav";
import { COURSES_PATH } from "../utils/coursesNavigation";

interface TeacherHomePageProps {
  name: string;
}

export function TeacherHomePage({ name }: TeacherHomePageProps) {
  useDocumentTitle("My courses");
  return (
    <div className="app">
      <PageHeader>
        <MainNav showProgress={false} />
      </PageHeader>

      <section className="hero">
        <div>
          <span className="eyebrow">Teacher</span>
          <h1>Welcome, {name}</h1>
          <p>
            Open a course to create assignments and publish them to your
            students.
          </p>
        </div>
      </section>

      <main>
        <MyCoursesContainer
          title="Courses I teach"
          viewAllTo={COURSES_PATH}
          emptyMessage="You do not teach any course yet. An administrator will add you to your courses."
        />
      </main>
    </div>
  );
}
