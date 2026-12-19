import { Arrow } from '../components/Icons';
import { COMPANY } from '../lib/content';
import { useTitle } from '../lib/hooks';
import { Link } from '../lib/router';

export default function NotFound() {
  useTitle(`Page not found | ${COMPANY.name}`);
  return (
    <section className="section">
      <div className="container not-found">
        <span className="kicker">404</span>
        <h1>This page doesn't exist.</h1>
        <p className="lead">It may have moved, or the link may be wrong.</p>
        <div className="btn-row">
          <Link to="/" className="btn">
            Back to home <Arrow />
          </Link>
          <Link to="/contact" className="btn btn--ghost">
            Contact us
          </Link>
        </div>
      </div>
    </section>
  );
}
