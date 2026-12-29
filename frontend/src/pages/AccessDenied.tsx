import { Link } from "react-router-dom";
import "../styles/lobby.css";

export default function AccessDenied() {
  return (
    <div className="lobby-shell" style={{ gridTemplateColumns: "1fr" }}>
      <main className="lobby-main">
        <section className="panel" style={{ maxWidth: 560, margin: "12vh auto" }}>
          <span className="lobby-kicker">MEMBERS ONLY</span>
          <h1>Access restricted</h1>
          <p className="muted">
            This community is members-only. You need to be a member of our Discord
            server to access this website.
          </p>
          <Link className="btn" to="/">
            Return to Home
          </Link>
        </section>
      </main>
    </div>
  );
}
