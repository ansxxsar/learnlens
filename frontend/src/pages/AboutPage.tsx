import { AboutContent } from "../components/presentational/AboutContent";
import { AuthLayout } from "../components/presentational/AuthLayout";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export function AboutPage() {
  useDocumentTitle("About");
  return (
    <AuthLayout>
      <AboutContent />
    </AuthLayout>
  );
}
