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
    <section className="auth-wrapper">
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: "", type: "success" })}
      />

      <div className="card">
        <div className="page-header" style={{ marginBottom: "1rem" }}>
          <h1>{isRegister ? "Create Patient Account" : "Welcome to MediSlot"}</h1>
          <p className="page-subtitle">
            {isRegister
              ? "Register once to book in-person or video consultations."
              : "Sign in to book appointments or manage the clinic queue."}
          </p>
        </div>

        {error && (
          <div className="alert alert-error" role="alert" style={{ marginBottom: "1rem" }}>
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

        <div style={{ marginTop: "1rem", textAlign: "center" }}>
          <button type="button" className="btn btn-outline" onClick={toggleMode}>
            {isRegister
              ? "Already have an account? Sign In"
              : "New patient? Create an account"}
          </button>
        </div>
      </div>
    </section>
  );
}
