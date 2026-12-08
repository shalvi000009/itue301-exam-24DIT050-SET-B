import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../api/api";
import { useAuth } from "../context/AuthContext";
import Toast from "../components/Toast";

// Handles patient/doctor sign-in and new patient registration.
export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState({ message: "", type: "success" });

  const toggleMode = () => {
    setIsRegister((prev) => !prev);
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isRegister) {
        await apiRequest("/auth/register", {
          method: "POST",
          body: JSON.stringify({ name, email, phone, password })
        });
      }

      const res = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });

      login(res.data);

      const userRole = res.data?.user?.role;
      if (userRole === "doctor") {
        navigate("/doctor");
      } else {
        navigate("/my-appointments");
      }
    } catch (err) {
      const msg = err.message || "Authentication failed";
      setError(msg);
      setToast({ message: msg, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="login-split">
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: "", type: "success" })}
      />

      <div className="login-hero">
        <img
          src="/images/hero-clinic.jpg"
          alt="Serene private clinic consultation lounge"
          className="login-hero-img"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
        <div className="login-hero-overlay" aria-hidden="true" />

        <div className="login-hero-content">
          <div className="hero-brand">
            <span className="brand-dot" aria-hidden="true" />
            <span>MediSlot</span>
          </div>
          <h2 className="hero-headline">Care, scheduled with grace.</h2>
          <ul className="hero-trust-list">
            <li className="hero-trust-item">
              <span className="hero-trust-mark" aria-hidden="true" />
              <span>Board-certified specialists across core clinics</span>
            </li>
            <li className="hero-trust-item">
              <span className="hero-trust-mark" aria-hidden="true" />
              <span>Transparent in-person and 20% discounted video fees</span>
            </li>
            <li className="hero-trust-item">
              <span className="hero-trust-mark" aria-hidden="true" />
              <span>Guaranteed 30-minute slots with instant reminders</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="login-panel">
        <div className="login-mobile-banner">
          <div className="hero-brand" style={{ marginBottom: 0 }}>
            <span className="brand-dot" aria-hidden="true" />
            <span>MediSlot</span>
          </div>
          <p>Care, scheduled with grace.</p>
        </div>

        <div className="card">
          <div className="page-header" style={{ marginBottom: "16px" }}>
            <h1>{isRegister ? "Create Patient Account" : "Welcome to MediSlot"}</h1>
            <p className="page-subtitle">
              {isRegister
                ? "Register once to book in-person or video consultations."
                : "Sign in to book appointments or manage the clinic queue."}
            </p>
          </div>

          {error && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: "16px" }}>
              {error}
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit}>
            {isRegister && (
              <>
                <div className="field">
                  <label htmlFor="name">Full Name</label>
                  <input
                    id="name"
                    aria-label="Full Name"
                    type="text"
                    className="input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Rohan Mehta"
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="phone">Phone (10 digits)</label>
                  <input
                    id="phone"
                    aria-label="Phone number"
                    type="tel"
                    className="input mono"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    pattern="[0-9]{10}"
                    required
                  />
                </div>
              </>
            )}

            <div className="field">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                aria-label="Email Address"
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="patient@medislot.com"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                aria-label="Password"
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                minLength={6}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading && <span className="spinner" aria-hidden="true" />}
              <span>
                {loading
                  ? isRegister
                    ? "Creating account..."
                    : "Signing in..."
                  : isRegister
                  ? "Register"
                  : "Sign In"}
              </span>
            </button>
          </form>

          <div style={{ marginTop: "16px", textAlign: "center" }}>
            <button type="button" className="btn btn-outline" onClick={toggleMode}>
              {isRegister
                ? "Already have an account? Sign In"
                : "New patient? Create an account"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
