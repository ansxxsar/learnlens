import { SignOutContainer } from "../components/containers/SignOutContainer";
import { AuthLayout } from "../components/presentational/AuthLayout";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export function SignOutPage() {
  useDocumentTitle("Sign out");
  return (
    <AuthLayout backdrop>
      <SignOutContainer />
    </AuthLayout>
  );
}
