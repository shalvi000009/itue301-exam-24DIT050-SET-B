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

      <div className="page-header">
        <h1>Doctor Panel</h1>
        <p className="page-subtitle">
          Today&apos;s clinic queue and forward-only appointment status updates.
        </p>
      </div>

      <div className="card">
        <h2 style={{ fontSize: "1.15rem", marginBottom: "1rem" }}>Status Updates</h2>

        {error && (
          <div className="alert alert-error" role="alert" style={{ marginBottom: "1rem" }}>
            {error}
          </div>
        )}

        {loading ? (
          <div className="queue-list" aria-label="Loading today's queue">
            {[1, 2, 3].map((row) => (
              <div key={row} className="skeleton" style={{ height: "72px" }} />
            ))}
          </div>
        ) : queue.length === 0 ? (
          <div style={{ padding: "0.75rem 0" }}>
            <h3 style={{ fontSize: "1.05rem" }}>No appointments scheduled for today</h3>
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
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                      <span className="mono" style={{ fontWeight: 700 }}>
                        {appt.appointmentNo}
                      </span>
                      <span className="mono muted">{appt.timeSlot}</span>
                      {appt.visitType === "video" && (
                        <span className="video-tag">VIDEO</span>
                      )}
                    </div>
                    <div>
                      <strong>{appt.patientId?.name || "Patient"}</strong>{" "}
                      <span className="muted">
                        with {appt.doctorId?.name || "Doctor"}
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
