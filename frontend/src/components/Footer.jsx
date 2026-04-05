import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-copy">
        <strong>Api_solver</strong>
        <span>Copyright © 2026 Api_solver. All rights reserved.</span>
      </div>

      <Link className="footer-home-button" to="/">
        Back To Home
      </Link>
    </footer>
  );
}
