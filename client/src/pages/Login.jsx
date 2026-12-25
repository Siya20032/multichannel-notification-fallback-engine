
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/auth.js";

import {
  Zap,
  ShieldCheck,
  Radio,
  ArrowRight,
  Mail,
  LockKeyhole,
  Activity,
  CheckCircle2,
  BellRing,
  GitBranch,
} from "lucide-react";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(email, password);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">

      {/* LEFT SHOWCASE */}

      <section className="auth-showcase">

        <div className="auth-brand">
          <div className="auth-brand-icon">
            <Radio size={23} />
          </div>
          <span>NotifyFlow</span>
        </div>

        <div className="auth-showcase-content">

          <h1>
            Every message.
            <br />
            <span>Always moving.</span>
          </h1>

          <p className="auth-intro">
            Manage scheduled notifications, automate delivery
            workflows and keep communication moving with
            intelligent multi-channel fallback.
          </p>

          {/* FEATURES */}

          <div className="auth-feature-list">

            <div className="auth-feature">
              <div className="auth-feature-icon">
                <Zap size={19} />
              </div>

              <div>
                <h3>Smart fallback engine</h3>
                <p>
                  Automatically switch channels when delivery fails.
                </p>
              </div>
            </div>

            <div className="auth-feature">
              <div className="auth-feature-icon">
                <Activity size={19} />
              </div>

              <div>
                <h3>Real-time monitoring</h3>
                <p>
                  Track notification activity and delivery attempts.
                </p>
              </div>
            </div>

            <div className="auth-feature">
              <div className="auth-feature-icon">
                <ShieldCheck size={19} />
              </div>

              <div>
                <h3>Centralized control</h3>
                <p>
                  Manage your notification workflows in one place.
                </p>
              </div>
            </div>

          </div>

          {/* WORKFLOW PREVIEW */}

          <div className="auth-product-preview">

            <div className="auth-preview-header">

              <div>
                <span className="auth-preview-label">
                  WORKFLOW OVERVIEW
                </span>

                <h3>Notification delivery</h3>
              </div>

              <span className="auth-preview-status">
                <span></span>
                Automated flow
              </span>

            </div>

            <div className="auth-workflow">

              <div className="auth-workflow-node">

                <div className="auth-node-icon">
                  <BellRing size={18} />
                </div>

                <div>
                  <strong>Notification created</strong>
                  <span>New delivery request</span>
                </div>

                <CheckCircle2
                  size={18}
                  className="auth-node-check"
                />

              </div>

              <div className="auth-workflow-line">
                <span></span>
              </div>

              <div className="auth-workflow-node">

                <div className="auth-node-icon">
                  <GitBranch size={18} />
                </div>

                <div>
                  <strong>Fallback sequence</strong>
                  <span>Email · SMS · WhatsApp</span>
                </div>

                <ArrowRight
                  size={18}
                  className="auth-node-arrow"
                />

              </div>

            </div>

            <div className="auth-preview-footer">
              <span>One platform. Multiple channels.</span>
              <span>NotifyFlow</span>
            </div>

          </div>

        </div>

      </section>

      {/* RIGHT LOGIN SECTION */}

      <section className="auth-form-section">

        <div className="auth-form-wrapper">

          {/* MOBILE BRAND */}

          <div className="auth-mobile-brand">
            <div className="auth-brand-icon">
              <Radio size={21} />
            </div>
            <span>NotifyFlow</span>
          </div>

          {/* FORM HEADING */}

          <div className="auth-form-heading">

            <span className="auth-form-overline">
              YOUR WORKSPACE
            </span>

            <h2>Welcome back</h2>

            <p>
              Sign in to continue managing your notifications.
            </p>

          </div>

          {/* LOGIN FORM */}

          <form className="auth-form" onSubmit={handleSubmit}>

            {error && (
              <div className="auth-error">
                {error}
              </div>
            )}

            <div className="auth-field">

              <label htmlFor="login-email">
                Email address
              </label>

              <div className="auth-input-wrapper">
                <Mail size={19} />

                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  autoComplete="email"
                  required
                />
              </div>

            </div>

            <div className="auth-field">

              <label htmlFor="login-password">
                Password
              </label>

              <div className="auth-input-wrapper">
                <LockKeyhole size={19} />

                <input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
              </div>

            </div>

            {/* SUBMIT BUTTON */}

            <button
              type="submit"
              className="auth-submit-button"
              disabled={loading}
            >
              <span>
                {loading ? "Signing in..." : "Sign in to NotifyFlow"}
              </span>

              {!loading && <ArrowRight size={19} />}
            </button>

          </form>

          {/* REGISTER LINK */}

          <div className="auth-register-prompt">
            <span>New to NotifyFlow?</span>

            <Link to="/register">
              Create an account
              <ArrowRight size={15} />
            </Link>
          </div>

          {/* SECURITY NOTE */}

          <div className="auth-security-note">
            <ShieldCheck size={17} />

            <span>
              Your workspace is protected by secure authentication.
            </span>
          </div>

        </div>

        {/* SINGLE FOOTER */}

        <div className="auth-form-bottom">
          <span>© 2026 NotifyFlow</span>
        </div>

      </section>

    </main>
  );
}

export default Login;
