import { Link, NavLink } from "react-router-dom";
import { COURSES_PATH } from "../../utils/coursesNavigation";

interface MainNavProps {
  // Students also get a link to their practice progress on the dashboard.
  showProgress: boolean;
}

const linkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? "navigation__link navigation__link--active" : "navigation__link";

// NavLink marks the current page with aria-current="page" and the active style.
export function MainNav({ showProgress }: MainNavProps) {
  return (
    <nav className="navigation" aria-label="Main navigation">
      <NavLink className={linkClass} to="/" end>
        {showProgress ? "Dashboard" : "Home"}
      </NavLink>
      <NavLink className={linkClass} to={COURSES_PATH}>
        Courses
      </NavLink>
      {showProgress && (
        // A section of the dashboard, not a page: a plain Link, so it is never
        // announced as the current page.
        <Link className="navigation__link" to="/#progress">
          Progress
        </Link>
      )}
    </nav>
  );
}
