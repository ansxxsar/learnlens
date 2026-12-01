import { RegisterContainer } from "../components/containers/RegisterContainer";
import { AuthLayout } from "../components/presentational/AuthLayout";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export function RegisterPage() {
  useDocumentTitle("Create account");
  return (
    <AuthLayout backdrop>
      <RegisterContainer />
    </AuthLayout>
  );
}
