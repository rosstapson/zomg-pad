import { useState } from "react";
import type { PublicUser } from "@shared/contracts";
import { ApiError, login, register } from "../api/client";

type AuthMode = "login" | "register";

interface AuthPageProps {
  onAuthenticated: (user: PublicUser) => void;
}

export function AuthPage({ onAuthenticated }: AuthPageProps) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const response =
        mode === "register" ? await register(email, password) : await login(email, password);

      onAuthenticated(response.user);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Unable to authenticate right now.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="centered-shell">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>ZOMG Pad</h1>
        <p>{mode === "login" ? "Welcome back" : "Create your account"}</p>

        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            autoComplete="email"
          />
        </label>

        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            minLength={8}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
          />
        </label>

        {error ? <div className="error-text">{error}</div> : null}

        <button disabled={submitting} type="submit">
          {submitting
            ? "Please wait..."
            : mode === "login"
              ? "Login"
              : "Register"}
        </button>

        <button
          className="ghost-button"
          disabled={submitting}
          type="button"
          onClick={() => {
            setMode((currentMode) => (currentMode === "login" ? "register" : "login"));
            setError(null);
          }}
        >
          {mode === "login" ? "Need an account? Register" : "Already have an account? Login"}
        </button>
      </form>
    </div>
  );
}