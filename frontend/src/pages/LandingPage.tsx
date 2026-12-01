import { Link } from "react-router-dom";
import { ThemeSwitcherContainer } from "../components/containers/ThemeSwitcherContainer";
import { AttemptDemo } from "../components/presentational/AttemptDemo";
import { BrandLink } from "../components/presentational/BrandLink";
import {
  landingAudiences,
  landingFeatures,
  landingLanguages,
  landingSteps,
} from "../data/landing";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import { ABOUT_PATH } from "../utils/aboutNavigation";

// Read once when the page module loads, not on every render.
const currentYear = new Date().getFullYear();

// The first page a signed-out visitor sees at "/". Signed-in users get their
// dashboard at the same address (HomeGate).
export function LandingPage() {
  useDocumentTitle("Learn to code from every attempt");

  return (
    <div className="app landing">
      <header className="app-header landing-header">
        <BrandLink />
        <nav className="landing-header__nav" aria-label="Page sections">
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
          <Link to={ABOUT_PATH}>About</Link>
        </nav>
        <div className="landing-header__actions">
          <ThemeSwitcherContainer />
          <Link className="landing-header__signin" to="/sign-in">
            Sign in
          </Link>
          <Link className="primary-button landing-button" to="/register">
            Create account
          </Link>
        </div>
      </header>

      <main id="main-content">
        <section className="landing-hero" aria-labelledby="landing-title">
          <span
            className="landing-hero__glow landing-hero__glow--pink"
            aria-hidden="true"
          />
          <span
            className="landing-hero__glow landing-hero__glow--blue"
            aria-hidden="true"
          />

          <div className="landing-hero__text">
            <span className="landing-pill">
              ✦ For programming courses at SDU
            </span>
            <h1 id="landing-title">
              Learn to code from <mark>every attempt.</mark>
            </h1>
            <p>
              Submit your code, see what passed and what failed, get a clear
              next step, and try again. LearnLens turns every mistake into
              progress.
            </p>
            <div className="landing-hero__actions">
              <Link className="primary-button landing-button" to="/register">
                Get started
              </Link>
              <Link className="secondary-button landing-button" to="/sign-in">
                I have an account
              </Link>
            </div>
            <ul className="landing-languages" aria-label="Supported languages">
              {landingLanguages.map((language) => (
                <li key={language}>{language}</li>
              ))}
            </ul>
          </div>

          <div className="landing-hero__demo">
            <AttemptDemo />
          </div>
        </section>

        <section
          className="landing-section"
          id="features"
          aria-labelledby="features-title"
        >
          <div className="landing-section__heading">
            <span className="eyebrow">Features</span>
            <h2 id="features-title">Everything you need to learn by doing</h2>
          </div>
          <ul className="landing-features">
            {landingFeatures.map((feature) => (
              <li key={feature.title} className="landing-feature">
                <span className="landing-feature__symbol" aria-hidden="true">
                  {feature.symbol}
                </span>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section
          className="landing-section"
          id="how-it-works"
          aria-labelledby="how-title"
        >
          <div className="landing-section__heading">
            <span className="eyebrow">How it works</span>
            <h2 id="how-title">From first try to “all tests pass”</h2>
          </div>
          <ol className="landing-steps">
            {landingSteps.map((step, index) => (
              <li key={step.title} className="landing-step">
                <span className="landing-step__number" aria-hidden="true">
                  {index + 1}
                </span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="landing-section" aria-label="Who it is for">
          <div className="landing-audiences">
            {landingAudiences.map((audience) => (
              <div key={audience.who} className="landing-audience">
                <h2>{audience.who}</h2>
                <ul>
                  {audience.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="landing-cta" aria-labelledby="cta-title">
          <div>
            <h2 id="cta-title">Ready for your next attempt?</h2>
            <p>Create a free account with your @sdu.edu.kz email.</p>
          </div>
          <div className="landing-cta__actions">
            <Link className="primary-button landing-button" to="/register">
              Create account
            </Link>
            <Link className="landing-cta__signin" to="/sign-in">
              Sign in
            </Link>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <span>
          © {currentYear} LearnLens · Academic coursework
        </span>
        <nav aria-label="Footer">
          <Link to={ABOUT_PATH}>About</Link>
          <Link to="/sign-in">Sign in</Link>
          <Link to="/register">Create account</Link>
        </nav>
      </footer>
    </div>
  );
}
