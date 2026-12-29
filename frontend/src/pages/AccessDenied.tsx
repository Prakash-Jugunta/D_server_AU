import { Link, useSearchParams } from "react-router-dom";
import "../styles/lobby.css";

function copyForReason(reason: string | null): {
  kicker: string;
  title: string;
  body: string;
} {
  if (reason === "discord_unavailable") {
    return {
      kicker: "DISCORD UNAVAILABLE",
      title: "Discord is temporarily unavailable",
      body: "Discord is temporarily unavailable, try again later. Your login could not be completed because Discord did not respond.",
    };
  }

  if (reason === "not_member") {
    return {
      kicker: "MEMBERS ONLY",
      title: "Join our server",
      body: "This community is members-only. Join our Discord server, then sign in again.",
    };
  }

  return {
    kicker: "SIGN-IN FAILED",
    title: "We couldn't finish Discord login",
    body: "Something went wrong while signing you in. Try again in a moment.",
  };
}

export default function AccessDenied() {
  const [params] = useSearchParams();
  const copy = copyForReason(params.get("reason"));

  return (
    <div className="lobby-shell" style={{ gridTemplateColumns: "1fr" }}>
      <main className="lobby-main">
        <section className="panel" style={{ maxWidth: 560, margin: "12vh auto" }}>
          <span className="lobby-kicker">{copy.kicker}</span>
          <h1>{copy.title}</h1>
          <p className="muted">{copy.body}</p>
          <Link className="btn" to="/">
            Return to Home
          </Link>
        </section>
      </main>
    </div>
  );
}
