import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../api/api";
import { useAuth } from "../context/AuthContext";
import Toast from "../components/Toast";

const STATUS_COLORS = {
  booked: "#3b82f6",
  "checked-in": "#14b8a6",
  "in-consultation": "#f97316",
  completed: "#22c55e",
  cancelled: "#94a3b8"
};

const NEXT_STATUS = {
  booked: "checked-in",
  "checked-in": "in-consultation",
  "in-consultation": "completed"
};

// Doctor queue panel loaded lazily when a doctor navigates to /doctor.
export default function DoctorPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [toast, setToast] = useState({ message: "", type: "success" });

  useEffect(() => {
    let active = true;

    async function fetchTodayQueue() {
      try {
        const res = await apiRequest("/appointments/doctor/today", { token });
        if (!active) return;
        setQueue(res.data || []);
        setError("");
      } catch (err) {
        if (!active) return;
        if (err.status === 401) {
          logout();
          navigate("/");
          return;
        }
        setError(err.message || "Unable to load today's queue");
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchTodayQueue();
    return () => {
      active = false;
    };
  }, [token, logout, navigate]);

  const handleMoveNext = async (appt) => {
    const nextStatus = NEXT_STATUS[appt.status];
    if (!nextStatus) return;

    setError("");
    setUpdatingId(appt._id);

    try {
      const res = await apiRequest(`/appointments/${appt._id}/status`, {
        method: "PATCH",
        token,
        body: JSON.stringify({ status: nextStatus })
      });

      const updated = res.data;
      setQueue((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
      setToast({
        message: `${updated.appointmentNo} moved to ${updated.status}`,
        type: "success"
      });
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate("/");
        return;
      }
      const msg = err.message || "Failed to update status";
      setError(msg);
      setToast({ message: msg, type: "error" });
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <section>
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: "", type: "success" })}
      />

      <div className="page-banner">
        <img
          src="/images/doctor-panel.jpg"
          alt="Physician desk with brass lamp and deep forest interior"
          loading="lazy"
          className="page-banner-img"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
        <div className="page-banner-overlay" aria-hidden="true" />
        <div className="page-banner-content">
          <h1>Doctor Panel</h1>
          <p className="page-subtitle">
            Today&apos;s clinic queue and forward-only appointment status updates.
          </p>
        </div>
      </div>

      <div className="card">
        <h2 style={{ fontSize: "1.25rem", marginBottom: "16px" }}>Status Updates</h2>

        {error && (
          <div className="alert alert-error" role="alert" style={{ marginBottom: "16px" }}>
            {error}
          </div>
        )}

        {loading ? (
          <div className="queue-list" aria-label="Loading today's queue">
            {[1, 2, 3].map((row) => (
              <div key={row} className="skeleton" style={{ height: "80px" }} />
            ))}
          </div>
        ) : queue.length === 0 ? (
          <div className="empty-state">
            <svg
              width="52"
              height="52"
              viewBox="0 0 64 64"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="32"
                cy="32"
                r="22"
                fill="#faf7f0"
                stroke="#b8924a"
                strokeWidth="2.5"
              />
              <path
                d="M32 20V32L40 37"
                stroke="#0b2b24"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <h3 style={{ fontSize: "1.1rem", marginBottom: 0 }}>
              No appointments scheduled for today
            </h3>
            <p className="muted" style={{ marginBottom: 0 }}>
              New patient bookings for today will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="queue-list">
            {queue.map((appt) => {
              const nextStatus = NEXT_STATUS[appt.status];
              const isUpdating = updatingId === appt._id;

              return (
                <div key={appt._id} className="queue-row">
                  <div className="queue-row-main">
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                      <span className="mono" style={{ fontWeight: 700, color: "var(--forest)" }}>
                        {appt.appointmentNo}
                      </span>
                      <span className="mono muted">{appt.timeSlot}</span>
                      {appt.visitType === "video" && (
                        <span className="video-tag">VIDEO</span>
                      )}
                    </div>
                    <div>
                      <strong>{appt.patientId?.name || "Patient"}</strong>{" "}
                      {appt.patientId?.phone && (
                        <span className="mono muted" style={{ fontSize: "0.86rem" }}>
                          ({appt.patientId.phone})
                        </span>
                      )}
                      {" — "}
                      <span className="muted">
                        {appt.doctorId?.name || "Doctor"}
                      </span>
                    </div>
                  </div>

                  <div className="queue-row-actions">
                    <span
                      className="status-pill"
                      style={{
                        backgroundColor: STATUS_COLORS[appt.status] || "#94a3b8"
                      }}
                    >
                      {appt.status}
                    </span>

                    {nextStatus && (
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={isUpdating}
                        onClick={() => handleMoveNext(appt)}
                      >
                        {isUpdating && (
                          <span className="spinner" aria-hidden="true" />
                        )}
                        <span>
                          {isUpdating ? "Updating..." : "Move to next status"}
                        </span>
                        {!isUpdating && (
                          <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <line x1="5" y1="12" x2="19" y2="12" />
                            <polyline points="12 5 19 12 12 19" />
                          </svg>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
