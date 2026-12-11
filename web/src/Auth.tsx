import { useState, type FormEvent } from "react";
import { api, type Session } from "./model";
import { Brand, Hero } from "./Poster";
export function Auth({
  onSuccess,
  notice,
}: {
  onSuccess: (s: Session) => void;
  notice: string;
}) {
  const [register, setRegister] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError("");
    try {
      onSuccess(
        await api<Session>(
          register ? "/auth/register" : "/auth/login",
          null,
          "POST",
          data,
        ),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <nav>
        <Brand />
      </nav>
      <main className="auth-layout">
        <Hero />
        <section className="auth-panel">
          <p className="eyebrow">MEMBER ACCESS</p>
          <h2>{register ? "Create your account" : "Welcome back"}</h2>
          <p>
            {register
              ? "Join to discover events and book tickets."
              : "Sign in to discover events and manage your tickets."}
          </p>
          <form onSubmit={submit}>
            <label>
              Email
              <input autoComplete="email" type="email" name="email" required />
            </label>
            <label>
              Password
              <input
                autoComplete={register ? "new-password" : "current-password"}
                type="password"
                name="password"
                minLength={8}
                required
              />
            </label>
            {(error || notice) && <p role="alert">{error || notice}</p>}
            <button className="primary" disabled={busy}>
              {busy ? "Please wait…" : register ? "Register" : "Sign in"}
            </button>
          </form>
          <button
            className="link"
            onClick={() => {
              setRegister(!register);
              setError("");
            }}
          >
            {register ? "Back to sign in" : "Create account"}
          </button>
        </section>
      </main>
    </>
  );
}
