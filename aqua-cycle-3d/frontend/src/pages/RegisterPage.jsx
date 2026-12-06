import { AlertCircle, ArrowRight, Check, Eye, EyeOff, Loader2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthShell from "../components/AuthShell";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function RegisterPage() {
  const { register } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: "", email: "", password: "", confirm: "" });
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) => setForm({ ...form, [field]: event.target.value });

  const rules = useMemo(
    () => [
      { label: "At least 8 characters", ok: form.password.length >= 8 },
      { label: "Passwords match", ok: form.password.length > 0 && form.password === form.confirm },
      { label: "Valid email address", ok: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email) },
    ],
    [form]
  );

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (form.full_name.trim().length < 2) return setError("Enter your full name.");
    if (!rules[2].ok) return setError("Enter a valid email address.");
    if (form.password.length < 8) return setError("Password must be at least 8 characters.");
    if (form.password !== form.confirm) return setError("Passwords do not match.");

    setSubmitting(true);
    try {
      await register({
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      push("Account created. Register your first greywater sample.", "success");
      navigate("/app/samples", { replace: true });
    } catch (caught) {
      setError(caught.message || "Could not create the account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      side="register"
      title="Create your simulation account"
      subtitle="Register samples, run the 3D treatment model and generate irrigation reports."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="link-quiet font-medium">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="name" className="label">Full name</label>
          <input
            id="name"
            className="field"
            placeholder="e.g. Aisha Rahman"
            autoComplete="name"
            value={form.full_name}
            onChange={update("full_name")}
            required
          />
        </div>
        <div>
          <label htmlFor="email" className="label">Email address</label>
          <input
            id="email"
            type="email"
            className="field"
            placeholder="you@example.com"
            autoComplete="email"
            value={form.email}
            onChange={update("email")}
            required
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="password" className="label">Password</label>
            <div className="relative">
              <input
                id="password"
                type={show ? "text" : "password"}
                className="field pr-10"
                placeholder="Min. 8 characters"
                autoComplete="new-password"
                value={form.password}
                onChange={update("password")}
                required
                minLength={8}
              />
              <button
                type="button"
                onClick={() => setShow((value) => !value)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-mist hover:text-cyan"
                aria-label={show ? "Hide password" : "Show password"}
              >
                {show ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="confirm" className="label">Confirm</label>
            <input
              id="confirm"
              type={show ? "text" : "password"}
              className="field"
              placeholder="Repeat password"
              autoComplete="new-password"
              value={form.confirm}
              onChange={update("confirm")}
              required
            />
          </div>
        </div>

        <div className="grid gap-1.5 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5">
          {rules.map((rule) => (
            <p
              key={rule.label}
              className={`flex items-center gap-2 text-[11px] ${
                rule.ok ? "text-aqua" : "text-mist/60"
              }`}
            >
              <span
                className={`grid h-4 w-4 place-items-center rounded-full border ${
                  rule.ok ? "border-aqua/50 bg-aqua/10" : "border-white/15"
                }`}
              >
                {rule.ok && <Check size={10} />}
              </span>
              {rule.label}
            </p>
          ))}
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
              <Loader2 size={16} className="animate-spin" /> Creating account…
            </>
          ) : (
            <>
              Create account <ArrowRight size={15} />
            </>
          )}
        </button>
      </form>
    </AuthShell>
  );
}
