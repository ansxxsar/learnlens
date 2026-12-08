import { HomePage } from "../../pages/HomePage";
import { LandingPage } from "../../pages/LandingPage";
import { useAppStore } from "../../store/useAppStore";
import { Skeleton } from "../presentational/Skeleton";

// "/" shows the dashboard to signed-in users and the public landing page to
// everyone else. Only chooses a page; the API enforces access.
export function HomeGate() {
  const student = useAppStore((state) => state.student);
  const isAuthChecked = useAppStore((state) => state.isAuthChecked);

  if (!isAuthChecked) return <Skeleton label="Loading" variant="panel" />;
  return student ? <HomePage /> : <LandingPage />;
}
