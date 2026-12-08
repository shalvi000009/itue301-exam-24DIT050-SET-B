import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../api/api";
import { useAuth } from "../context/AuthContext";
import AppointmentCard from "../components/AppointmentCard";
import Toast from "../components/Toast";

const STATUS_OPTIONS = [
  "All",
  "booked",
  "checked-in",
  "in-consultation",
  "completed",
  "cancelled"
];

const VISIT_TYPE_OPTIONS = ["All", "in-person", "video"];

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelError, setCancelError] = useState("");
  const [toast, setToast] = useState({ message: "", type: "success" });

  const [status, setStatus] = useState("All");
  const [type, setType] = useState("All");

  useEffect(() => {
    let active = true;

    async function fetchMyAppointments() {
      try {
        const res = await apiRequest("/appointments/my", { token });
        if (!active) return;
        setAppointments(res.data || []);
        setError("");
      } catch (err) {
        if (!active) return;
        if (err.status === 401) {
          logout();
          navigate("/");
          return;
        }
        setError("Unable to load your appointments. Please try again.");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchMyAppointments();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  // Cancel the selected appointment and replace only that item in state.
  const handleCancel = async (appointmentNo) => {
    setCancelError("");
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!target) return;

    try {
      const res = await apiRequest(`/appointments/${target._id}/cancel`, {
        method: "PATCH",
        token
      });

      const updated = res.data;
      setAppointments((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
      setToast({
        message: `Appointment ${appointmentNo} cancelled`,
        type: "success"
      });
      window.dispatchEvent(new Event("medislot:appointments-changed"));
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate("/");
        return;
      }
      const msg = err.message || "Unable to cancel appointment";
      setCancelError(msg);
      setToast({ message: msg, type: "error" });
    }
  };

  // Combine both filters on the already-fetched array with no new API call.
  const filteredAppointments = appointments.filter(
    (a) =>
      (status === "All" || a.status === status) &&
      (type === "All" || a.visitType === type)
  );

  return (
    <section>
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: "", type: "success" })}
      />

      <div className="page-banner">
        <img
          src="/images/appointments-banner.jpg"
          alt="Calm private clinic waiting lounge with stone walls and gold lighting"
          loading="lazy"
          className="page-banner-img"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
        <div className="page-banner-overlay" aria-hidden="true" />
        <div className="page-banner-content">
          <h1>My Appointments</h1>
          <p className="page-subtitle">
            Track upcoming visits, filter by status or mode, and cancel booked slots.
          </p>
        </div>
      </div>

      {loading && (
        <div className="cards-grid" aria-label="Loading appointments">
          {[1, 2, 3].map((item) => (
            <div key={item} className="card">
              <div className="skeleton" style={{ height: "18px", width: "45%", marginBottom: "12px" }} />
              <div className="skeleton" style={{ height: "26px", width: "75%", marginBottom: "16px" }} />
              <div className="skeleton" style={{ height: "68px", marginBottom: "16px" }} />
              <div className="skeleton" style={{ height: "32px", width: "38%" }} />
            </div>
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="alert alert-error" role="alert">
          Unable to load your appointments. Please try again.
        </div>
      )}

      {!loading && !error && (
        <>
          {cancelError && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: "16px" }}>
              {cancelError}
            </div>
          )}

          <div className="appointments-toolbar">
            <p className="muted" style={{ marginBottom: 0 }}>
              Showing <strong className="mono">{filteredAppointments.length}</strong> of{" "}
              <strong className="mono">{appointments.length}</strong> appointments
            </p>

            <div className="pill-toolbar">
              <div className="pill-filter-group">
                <label htmlFor="statusFilter">Status</label>
                <select
                  id="statusFilter"
                  aria-label="Filter appointments by status"
                  className="pill-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pill-filter-group">
                <label htmlFor="typeFilter">Type</label>
                <select
                  id="typeFilter"
                  aria-label="Filter appointments by visit type"
                  className="pill-select"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                >
                  {VISIT_TYPE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {filteredAppointments.length === 0 ? (
            <div className="card empty-state">
              <svg
                width="56"
                height="56"
                viewBox="0 0 64 64"
                fill="none"
                aria-hidden="true"
              >
                <rect
                  x="10"
                  y="14"
                  width="44"
                  height="40"
                  rx="8"
                  fill="#faf7f0"
                  stroke="#b8924a"
                  strokeWidth="2.5"
                />
                <path d="M10 25H54" stroke="#e6dfcf" strokeWidth="2.5" />
                <path
                  d="M22 9V18M42 9V18"
                  stroke="#0b2b24"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <path
                  d="M24 38L29.5 43.5L40 33"
                  stroke="#0f6b52"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <h2 style={{ fontSize: "1.25rem", marginBottom: 0 }}>
                No appointments found
              </h2>
              <p className="muted">
                {appointments.length === 0
                  ? "You have not booked any clinic appointments yet."
                  : "No appointments match the selected status and visit type filters."}
              </p>
              {appointments.length === 0 ? (
                <Link to="/book" className="btn btn-primary">
                  Book Your First Appointment
                </Link>
              ) : (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setStatus("All");
                    setType("All");
                  }}
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <div className="cards-grid">
              {filteredAppointments.map((appt) => (
                <AppointmentCard
                  key={appt._id}
                  appointmentNo={appt.appointmentNo}
                  doctorName={appt.doctorId?.name || "Doctor"}
                  date={appt.date}
                  timeSlot={appt.timeSlot}
                  visitType={appt.visitType}
                  status={appt.status}
                  fee={appt.fee}
                  onCancel={handleCancel}
                />
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
