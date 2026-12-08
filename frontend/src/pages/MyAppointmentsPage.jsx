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

      <div className="page-header">
        <h1>My Appointments</h1>
        <p className="page-subtitle">
          Track upcoming visits, filter by status or mode, and cancel booked slots.
        </p>
      </div>

      {loading && (
        <div className="cards-grid" aria-label="Loading appointments">
          {[1, 2, 3].map((item) => (
            <div key={item} className="card">
              <div className="skeleton" style={{ height: "20px", width: "45%", marginBottom: "0.75rem" }} />
              <div className="skeleton" style={{ height: "24px", width: "75%", marginBottom: "1rem" }} />
              <div className="skeleton" style={{ height: "64px", marginBottom: "0.9rem" }} />
              <div className="skeleton" style={{ height: "28px", width: "35%" }} />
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
            <div className="alert alert-error" role="alert" style={{ marginBottom: "1rem" }}>
              {cancelError}
            </div>
          )}

          <div className="filters-bar">
            <div className="field">
              <label htmlFor="statusFilter">Filter by Status</label>
              <select
                id="statusFilter"
                aria-label="Filter appointments by status"
                className="select"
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

            <div className="field">
              <label htmlFor="typeFilter">Filter by Visit Type</label>
              <select
                id="typeFilter"
                aria-label="Filter appointments by visit type"
                className="select"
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

          {filteredAppointments.length === 0 ? (
            <div className="card">
              <h2 style={{ fontSize: "1.15rem" }}>No appointments found</h2>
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
