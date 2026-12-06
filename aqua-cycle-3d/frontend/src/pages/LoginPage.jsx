import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthShell from "../components/AuthShell";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) => setForm({ ...form, [field]: event.target.value });

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (!form.email || !form.password) {
      setError("Enter your email and password.");
      return;
    }
    setSubmitting(true);
    try {
      await login(form.email.trim(), form.password);
      const target = location.state?.from || "/app/dashboard";
      navigate(target, { replace: true });
    } catch (caught) {
      setError(caught.message || "Could not sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      side="login"
      title="Sign in to your lab"
      subtitle="Continue to your samples, treatment simulations and irrigation decisions."
      footer={
        <>
          No account yet?{" "}
          <Link to="/register" className="link-quiet font-medium">
            Create one free
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="email" className="label">Email address</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            className={`field ${error && !form.email ? "field-error" : ""}`}
            placeholder="you@example.com"
            value={form.email}
            onChange={update("email")}
            required
          />
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <div className="relative">
            <input
              id="password"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              className="field pr-11"
              placeholder="Your password"
              value={form.password}
              onChange={update("password")}
              required
            />
            <button
              type="button"
              onClick={() => setShow((value) => !value)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-mist transition hover:text-cyan"
              aria-label={show ? "Hide password" : "Show password"}
            >
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-400/25 bg-red-500/[0.06] px-3.5 py-3 text-xs text-red-200">
            <AlertCircle size={14} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button type="submit" className="btn-primary w-full py-3.5" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 size={16} className="animate-spin" /> Signing in…
            </>
          ) : (
            <>
              Sign in <ArrowRight size={15} />
            </>
          )}
        </button>
      </form>

      <div className="mt-5 rounded-xl border border-cyan/15 bg-cyan/[0.04] p-3.5 text-[11px] leading-relaxed text-mist">
        New here for a demonstration? <Link to="/register" className="text-cyan hover:underline">Create an account</Link>,
        then use <strong className="font-medium text-ice">Demo mode</strong> on the Samples page to generate a clearly
        labelled demonstration sample.
      </div>
    </AuthShell>
  );
}
