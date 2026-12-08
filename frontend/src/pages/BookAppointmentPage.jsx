import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../api/api";
import { useAuth } from "../context/AuthContext";
import Toast from "../components/Toast";

const TIME_SLOTS = [
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30"
];

// Format local today as YYYY-MM-DD for the date input min attribute.
function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function BookAppointmentPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const today = getTodayDateString();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState(today);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [visitType, setVisitType] = useState("in-person");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [bookedAppointmentNo, setBookedAppointmentNo] = useState("");
  const [toast, setToast] = useState({ message: "", type: "success" });

  useEffect(() => {
    let active = true;

    async function fetchDoctors() {
      try {
        const res = await apiRequest("/doctors");
        if (!active) return;
        const list = res.data || [];
        setDoctors(list);

        // Pre-select the first available doctor.
        const firstAvailable = list.find((doc) => doc.isAvailable);
        if (firstAvailable) {
          setDoctorId(firstAvailable._id);
        }
      } catch (err) {
        if (!active) return;
        if (err.status === 401) {
          logout();
          navigate("/");
          return;
        }
        const msg = err.message || "Unable to load doctors";
        setError(msg);
        setToast({ message: msg, type: "error" });
      } finally {
        if (active) setLoadingDoctors(false);
      }
    }

    fetchDoctors();
    return () => {
      active = false;
    };
  }, [logout, navigate]);

  // Derive payable fee during render from the selected doctor and visit type (never in separate state).
  const selectedDoctor = doctors.find((doc) => doc._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === "video"
      ? Math.round(0.8 * selectedDoctor.consultationFee)
      : selectedDoctor.consultationFee
    : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBookedAppointmentNo("");
    setSubmitting(true);

    try {
      const res = await apiRequest("/appointments", {
        method: "POST",
        body: JSON.stringify({
          doctorId,
          date,
          timeSlot,
          visitType
        })
      });

      const apptNo = res.data?.appointmentNo || "";
      setBookedAppointmentNo(apptNo);
      setToast({
        message: `Appointment ${apptNo} booked successfully`,
        type: "success"
      });
      window.dispatchEvent(new Event("medislot:appointments-changed"));
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate("/");
        return;
      }
      const msg = err.message || "Unable to book appointment";
      setError(msg);
      setToast({ message: msg, type: "error" });
    } finally {
      setSubmitting(false);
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
          src="/images/doctor-consult.jpg"
          alt="Private medical consultation suite with warm ivory walls and forest green cabinetry"
          loading="lazy"
          className="page-banner-img"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
        <div className="page-banner-overlay" aria-hidden="true" />
        <div className="page-banner-content">
          <h1>Book Appointment</h1>
          <p className="page-subtitle">
            Reserve a 30-minute consultation with our clinic specialists, in person or via video.
          </p>
        </div>
      </div>

      <div className="book-grid">
        <div className="card">
          {error && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: "16px" }}>
              {error}
            </div>
          )}

          {bookedAppointmentNo && (
            <div className="ticket-card" role="status">
              <span className="ticket-kicker">Appointment Confirmed</span>
              <div className="ticket-number">{bookedAppointmentNo}</div>
              <p className="muted" style={{ marginBottom: "4px" }}>
                Your reservation is confirmed and an SMS reminder has been queued.
              </p>
              <Link
                to="/my-appointments"
                className="btn btn-outline"
                style={{ alignSelf: "flex-start" }}
              >
                View My Appointments
              </Link>
            </div>
          )}

          {loadingDoctors ? (
            <div className="form-stack">
              <div className="skeleton" style={{ height: "48px" }} />
              <div className="skeleton" style={{ height: "48px" }} />
              <div className="skeleton" style={{ height: "96px" }} />
            </div>
          ) : doctors.length === 0 ? (
            <div className="empty-state">
              <h2 style={{ fontSize: "1.15rem" }}>No doctors available</h2>
              <p className="muted">Please check back later when clinic doctors are listed.</p>
            </div>
          ) : (
            <form className="form-stack" onSubmit={handleSubmit}>
              <div className="field">
                <label htmlFor="doctor">Doctor</label>
                <select
                  id="doctor"
                  aria-label="Select Doctor"
                  className="select"
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                  required
                >
                  <option value="" disabled>
                    Select a doctor
                  </option>
                  {doctors.map((doc) => (
                    <option
                      key={doc._id}
                      value={doc._id}
                      disabled={!doc.isAvailable}
                    >
                      {doc.name} — {doc.specialization} ({"\u20B9"}
                      {doc.consultationFee})
                      {!doc.isAvailable ? " — Unavailable" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="date">Date (past dates disabled)</label>
                <input
                  id="date"
                  aria-label="Appointment Date"
                  type="date"
                  className="input"
                  min={today}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              <div className="field">
                <label id="timeSlotLabel">Time Slot</label>
                <div
                  className="slot-chips"
                  role="group"
                  aria-labelledby="timeSlotLabel"
                >
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      className={`slot-chip ${timeSlot === slot ? "selected" : ""}`}
                      aria-pressed={timeSlot === slot}
                      onClick={() => setTimeSlot(slot)}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <label id="visitTypeLabel">Visit Type</label>
                <div
                  className="segmented-control"
                  role="group"
                  aria-labelledby="visitTypeLabel"
                >
                  <button
                    type="button"
                    className={`segment-btn ${visitType === "in-person" ? "active" : ""}`}
                    aria-pressed={visitType === "in-person"}
                    onClick={() => setVisitType("in-person")}
                  >
                    In-Person Consultation
                  </button>
                  <button
                    type="button"
                    className={`segment-btn ${visitType === "video" ? "active" : ""}`}
                    aria-pressed={visitType === "video"}
                    onClick={() => setVisitType("video")}
                  >
                    Video (20% off)
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting || !doctorId}
              >
                {submitting && <span className="spinner" aria-hidden="true" />}
                <span>{submitting ? "Booking..." : "Confirm Appointment"}</span>
              </button>
            </form>
          )}
        </div>

        <aside className="card booking-summary" aria-label="Booking summary">
          <h2 style={{ fontSize: "1.35rem" }}>Booking summary</h2>
          <p className="page-subtitle">Review your selected consultation details.</p>

          <div className="summary-list">
            <div className="summary-row">
              <span className="summary-label">Doctor</span>
              <span className="summary-value">
                {selectedDoctor ? selectedDoctor.name : "Not selected"}
              </span>
            </div>
            <div className="summary-row">
              <span className="summary-label">Specialization</span>
              <span className="summary-value">
                {selectedDoctor ? selectedDoctor.specialization : "—"}
              </span>
            </div>
            <div className="summary-row">
              <span className="summary-label">Date</span>
              <span className="summary-value mono">{date || "—"}</span>
            </div>
            <div className="summary-row">
              <span className="summary-label">Time Slot</span>
              <span className="summary-value mono">{timeSlot}</span>
            </div>
            <div className="summary-row">
              <span className="summary-label">Visit Type</span>
              <span className="summary-value" style={{ textTransform: "capitalize" }}>
                {visitType}
              </span>
            </div>
          </div>

          <div className="summary-fee-box">
            <span>Payable fee: </span>
            <strong className="summary-fee-amount">
              {payableFee !== null ? `\u20B9${payableFee}` : "—"}
            </strong>
          </div>
        </aside>
      </div>
    </section>
  );
}
