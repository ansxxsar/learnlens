import { AccountContainer } from "../components/containers/AccountContainer";
import { AuthLayout } from "../components/presentational/AuthLayout";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export function AccountPage() {
  useDocumentTitle("My account");
  return (
    <AuthLayout>
      <AccountContainer />
    </AuthLayout>
  );
}
