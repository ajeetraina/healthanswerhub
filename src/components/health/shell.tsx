import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Activity, ArrowUpRight, ChevronDown, Globe2, Menu, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { countries, nav, topics } from "@/lib/site";
export function Logo() {
  return (
    <Link to="/" className="brand" aria-label="HealthAnswerHub home">
      <span className="brand-mark">
        <Activity size={25} />
      </span>
      <span>
        Health<span className="text-primary">Answer</span>Hub
        <span className="brand-tagline">YOUR HEALTH QUESTIONS. EVIDENCE-BASED ANSWERS.</span>
      </span>
    </Link>
  );
}
export function Header() {
  const [open, setOpen] = useState(false);
  const [mega, setMega] = useState(false);
  return (
    <>
      <div className="utility-bar">
        <div className="site-width utility-inner">
          <span>Discover. Understand. Stay Informed.</span>
          <div>
            <Link to="/write-for-us">
              Write for Us <ArrowUpRight size={12} />
            </Link>
            <Link to="/advertise">Advertise</Link>
            <label className="region-control">
              <Globe2 size={14} />
              <select aria-label="Country or region">
                <option>Global</option>
                {countries.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <select aria-label="Language">
              <option>English</option>
              <option disabled>Hindi — coming later</option>
              <option disabled>Spanish — coming later</option>
              <option disabled>French — coming later</option>
              <option disabled>Arabic — coming later</option>
              <option disabled>German — coming later</option>
            </select>
          </div>
        </div>
      </div>
      <header className="main-header">
        <div className="site-width brand-row">
          <Logo />
          <div className="header-note">
            <span className="small-pulse" />
            Independent health information. A global perspective.
          </div>
          <Button asChild variant="ghost" size="icon">
            <Link
              to="/search"
              search={{ q: "", category: "all" }}
              aria-label="Search health information"
            >
              <Search />
            </Link>
          </Button>
          <Button
            className="mobile-toggle"
            variant="ghost"
            size="icon"
            aria-label={open ? "Close navigation" : "Open navigation"}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
        <div className={`nav-wrap ${open ? "mobile-open" : ""}`}>
          <nav className="site-width primary-nav" aria-label="Main navigation">
            {nav.map(([name, to], i) => (
              <div className="nav-item" key={to}>
                <Link to={to} onClick={() => setOpen(false)}>
                  {name}
                </Link>
                {i === 0 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="mega-trigger"
                    aria-label="Expand health categories"
                    aria-expanded={mega}
                    onClick={() => setMega(!mega)}
                  >
                    <ChevronDown size={12} />
                  </Button>
                )}
              </div>
            ))}
          </nav>
        </div>
        {mega && (
          <div className="mega-menu site-width">
            <div className="section-heading">
              <h2>Explore health conditions</h2>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close health categories"
                onClick={() => setMega(false)}
              >
                <X />
              </Button>
            </div>
            <div className="mega-links">
              {topics.map(([name, slug]) => (
                <Link
                  key={slug}
                  to="/conditions/$condition"
                  params={{ condition: slug }}
                  onClick={() => {
                    setMega(false);
                    setOpen(false);
                  }}
                >
                  {name}
                  <ArrowUpRight size={14} />
                </Link>
              ))}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
export function Footer() {
  return (
    <footer className="footer">
      <div className="site-width">
        <div className="footer-grid">
          <div>
            <Logo />
            <p>
              Clear information. Thoughtful perspectives.
              <br />
              Better-informed health conversations.
            </p>
          </div>
          <div>
            <h3>Explore health</h3>
            {nav.slice(0, 6).map(([name, to]) => (
              <Link key={to} to={to}>
                {name}
              </Link>
            ))}
          </div>
          <div>
            <h3>Our publication</h3>
            <Link to="/about">About us</Link>
            <Link to="/authors">Contributors</Link>
            <Link to="/write-for-us">Write for Us</Link>
            <Link to="/advertise">Advertise</Link>
            <Link to="/contact">Contact</Link>
          </div>
          <div>
            <h3>Our standards</h3>
            {(
              [
                "editorial-policy",
                "medical-review-policy",
                "fact-checking-policy",
                "corrections-policy",
                "advertising-policy",
              ] as const
            ).map((p) => (
              <Link key={p} to={`/${p}`}>
                {p.replaceAll("-", " ").replace(/^./, (s) => s.toUpperCase())}
              </Link>
            ))}
          </div>
        </div>
        <div className="footer-disclaimer">
          HealthAnswerHub provides educational health information and does not replace professional
          medical advice, diagnosis or treatment.
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getUTCFullYear()} HealthAnswerHub. All rights reserved.</span>
          <div>
            <Link to="/privacy-policy">Privacy Policy</Link>
            <Link to="/terms">Terms</Link>
            <Link to="/medical-disclaimer">Medical Disclaimer</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
