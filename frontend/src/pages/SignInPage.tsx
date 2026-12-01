import { SignInContainer } from "../components/containers/SignInContainer";
import { AuthLayout } from "../components/presentational/AuthLayout";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export function SignInPage() {
  useDocumentTitle("Sign in");
  return (
    <AuthLayout backdrop>
      <SignInContainer />
    </AuthLayout>
  );
}
