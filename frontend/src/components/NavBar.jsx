import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { apiRequest } from "../api/api";
import { useAuth } from "../context/AuthContext";

// Navigation bar using React Router Links (no full page reloads).
export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [appointmentCount, setAppointmentCount] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const loadAppointmentCount = useCallback(async () => {
    if (!token || role === "doctor") {
      setAppointmentCount(null);
      return;
    }

    try {
      const res = await apiRequest("/appointments/my", { token });
      setAppointmentCount((res.data || []).length);
    } catch {
      // Keep navigation usable even if the badge request fails.
    }
  }, [token, role]);

  useEffect(() => {
    loadAppointmentCount();
    const handleRefresh = () => {
      loadAppointmentCount();
    };
    window.addEventListener("medislot:appointments-changed", handleRefresh);
    return () => {
      window.removeEventListener("medislot:appointments-changed", handleRefresh);
    };
  }, [loadAppointmentCount]);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate("/");
  };

  const homePath = !token ? "/" : role === "doctor" ? "/doctor" : "/my-appointments";

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={homePath} className="brand">
          <span className="brand-dot" aria-hidden="true" />
          <span>MediSlot</span>
        </Link>

        <button
          type="button"
          className="nav-toggle"
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          <span aria-hidden="true" style={{ fontSize: "1.2rem", lineHeight: 1 }}>
            {menuOpen ? "✕" : "☰"}
          </span>
        </button>

        <nav
          id="primary-navigation"
          className={`nav-links ${menuOpen ? "open" : ""}`}
          aria-label="Main navigation"
        >
          {!token ? (
            <Link
              to="/"
              className={`nav-link ${location.pathname === "/" ? "active" : ""}`}
            >
              Sign In
            </Link>
          ) : (
            <>
              {role === "doctor" ? (
                <Link
                  to="/doctor"
                  className={`nav-link ${location.pathname === "/doctor" ? "active" : ""}`}
                >
                  Doctor Panel
                </Link>
              ) : (
                <>
                  <Link
                    to="/book"
                    className={`nav-link ${location.pathname === "/book" ? "active" : ""}`}
                  >
                    Book Appointment
                  </Link>
                  <Link
                    to="/my-appointments"
                    className={`nav-link ${
                      location.pathname === "/my-appointments" ? "active" : ""
                    }`}
                  >
                    My appointments
                    {appointmentCount !== null && (
                      <span
                        className="badge-count"
                        aria-label={`${appointmentCount} appointments`}
                      >
                        {appointmentCount}
                      </span>
                    )}
                  </Link>
                </>
              )}

              <span className="user-chip">
                {user?.name} ({role})
              </span>

              <button
                type="button"
                className="btn btn-outline"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
