import { Link } from "react-router-dom";

export function NotFoundPage() {
  return <div className="not-found"><span className="eyebrow">404 · PAGE NOT FOUND</span><strong>Oops.</strong><h1>This page wandered off.</h1><p>The link might be old, or the page may have moved.</p><Link className="button button-primary" to="/">Back to dashboard</Link></div>;
}
