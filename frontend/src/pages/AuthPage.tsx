import { FormEvent, useState } from "react";
import { CheckSquare, ArrowRight } from "lucide-react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function AuthPage({ register = false }: { register?: boolean }) {
  const { user, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      if (register) await signUp(name, email, password);
      else await signIn(email, password);
      navigate("/");
    } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong"); }
    finally { setBusy(false); }
  }
  return <div className="auth-page">
    <div className="auth-decoration"><div className="auth-orb orb-one" /><div className="auth-orb orb-two" /><div className="auth-brand"><span className="brand-mark"><CheckSquare size={20} /></span>taskflow<span className="brand-period">.</span></div><div className="auth-quote"><span className="eyebrow">A LITTLE MORE FOCUS</span><h1>Make room for<br />great work.</h1><p>A calmer way to organize your day, keep momentum, and get things done.</p><div className="auth-dots"><i /><i /><i /></div></div><span className="auth-footer">YOUR WORK, IN GOOD ORDER.</span></div>
    <div className="auth-panel"><div className="auth-form-wrap"><span className="eyebrow">{register ? "START YOUR WORKSPACE" : "WELCOME BACK"}</span><h2>{register ? "Create your account" : "Sign in to Taskflow"}</h2><p className="auth-subtitle">{register ? "A clear head starts with a clear plan." : "Your next big thing is waiting for you."}</p>
      <form onSubmit={submit} className="form-stack">
        {register && <label>Your name<input autoComplete="name" required minLength={2} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder="Alex Morgan" /></label>}
        <label>Email address<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></label>
        <label>Password<input type="password" autoComplete={register ? "new-password" : "current-password"} required minLength={8} maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" /></label>
        {error && <p className="error-text">{error}</p>}
        <button className="button button-primary auth-submit" disabled={busy}>{busy ? "Please wait…" : register ? "Create account" : "Sign in"} <ArrowRight size={17} /></button>
      </form><p className="auth-switch">{register ? "Already have an account?" : "New to Taskflow?"} <Link to={register ? "/login" : "/register"}>{register ? "Sign in" : "Create an account"}</Link></p>
    </div></div>
  </div>;
}
