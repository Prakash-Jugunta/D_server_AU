import { useState } from "react";
import type { FormEvent } from "react";
import { apiFetch, readError } from "../services/api";

export default function IdLoginForm() {
  const [discordId, setDiscordId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const response = await apiFetch("/api/auth/id-login", {
        method: "POST",
        body: JSON.stringify({ discordId: discordId.trim() }),
      });
      if (!response.ok) {
        throw new Error(await readError(response));
      }
      window.location.href = "/dashboard";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in with that ID.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form id="id-login" className="id-login-form" onSubmit={(event) => void onSubmit(event)}>
      <label htmlFor="discord-id-login">Enter your Discord ID</label>
      <div className="id-login-row">
        <input
          id="discord-id-login"
          inputMode="numeric"
          autoComplete="off"
          placeholder="1165706196729221301"
          value={discordId}
          onChange={(event) => setDiscordId(event.target.value)}
        />
        <button className="discord-login-button" type="submit" disabled={submitting}>
          {submitting ? "Signing in..." : "Continue"}
        </button>
      </div>
      <p className="id-login-help">
        In Discord, open Settings → Advanced, turn on Developer Mode, then
        right-click your name and choose Copy User ID.
      </p>
      {error && <p className="id-login-error">{error}</p>}
    </form>
  );
}
