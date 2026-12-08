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
    <section style={{ maxWidth: "620px", margin: "0 auto" }}>
      <Toast
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ message: "", type: "success" })}
      />

      <div className="page-header">
        <h1>Book Appointment</h1>
        <p className="page-subtitle">
          Choose an available specialist, date, time slot, and consultation mode.
        </p>
      </div>

      <div className="card">
        {error && (
          <div className="alert alert-error" role="alert" style={{ marginBottom: "1rem" }}>
            {error}
          </div>
        )}

        {bookedAppointmentNo && (
          <div className="alert alert-success" role="status" style={{ marginBottom: "1rem" }}>
            <strong>Appointment confirmed!</strong> Reference:{" "}
            <span className="mono">{bookedAppointmentNo}</span>.{" "}
            <Link to="/my-appointments" style={{ textDecoration: "underline", fontWeight: 700 }}>
              View My Appointments
            </Link>
          </div>
        )}

        {loadingDoctors ? (
          <div className="form-stack">
            <div className="skeleton" style={{ height: "42px" }} />
            <div className="skeleton" style={{ height: "42px" }} />
            <div className="skeleton" style={{ height: "42px" }} />
          </div>
        ) : doctors.length === 0 ? (
          <div>
            <h2 style={{ fontSize: "1.1rem" }}>No doctors available</h2>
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
              <label htmlFor="timeSlot">Time Slot</label>
              <select
                id="timeSlot"
                aria-label="Time Slot"
                className="select mono"
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                required
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="visitType">Visit Type</label>
              <select
                id="visitType"
                aria-label="Visit Type"
                className="select"
                value={visitType}
                onChange={(e) => setVisitType(e.target.value)}
                required
              >
                <option value="in-person">In-Person Consultation</option>
                <option value="video">Video Consultation (20% off)</option>
              </select>
            </div>

            <div
              className="card"
              style={{
                backgroundColor: "var(--bg-page)",
                padding: "0.9rem 1rem",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}
            >
              <span>Payable fee: </span>
              <strong className="mono" style={{ fontSize: "1.15rem" }}>
                {payableFee !== null ? `\u20B9${payableFee}` : "—"}
              </strong>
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
    </section>
  );
}
