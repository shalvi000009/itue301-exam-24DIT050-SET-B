// Colour map for each appointment status pill.
const STATUS_COLORS = {
  booked: "#3b82f6",
  "checked-in": "#14b8a6",
  "in-consultation": "#f97316",
  completed: "#22c55e",
  cancelled: "#94a3b8"
};

// Format an ISO date string or Date into DD/MM/YYYY using UTC date parts.
function formatDate(value) {
  if (!value) return "--/--/----";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "--/--/----";
  const day = String(d.getUTCDate()).padStart(2, "0");
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

// Purely presentational appointment card (never calls any API).
export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel
}) {
  const pillColor = STATUS_COLORS[status] || "#94a3b8";

  return (
    <article className="card card-interactive">
      <div className="appt-card-top">
        <div>
          <div className="appt-no mono">{appointmentNo}</div>
          <h3 className="appt-doctor">{doctorName}</h3>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
          {visitType === "video" && <span className="video-tag">VIDEO</span>}
          <span
            className="status-pill"
            style={{ backgroundColor: pillColor }}
          >
            {status}
          </span>
        </div>
      </div>

      <div className="appt-meta">
        <div>
          <span className="appt-meta-label">Date</span>
          <span>{formatDate(date)}</span>
        </div>
        <div>
          <span className="appt-meta-label">Time Slot</span>
          <span className="mono">{timeSlot}</span>
        </div>
        <div>
          <span className="appt-meta-label">Visit Type</span>
          <span style={{ textTransform: "capitalize" }}>{visitType}</span>
        </div>
        <div>
          <span className="appt-meta-label">Status</span>
          <span style={{ textTransform: "capitalize" }}>{status}</span>
        </div>
      </div>

      <div className="appt-card-footer">
        <div className="appt-fee mono">
          {"\u20B9"}
          {fee}
        </div>

        {status === "booked" && typeof onCancel === "function" && (
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => onCancel(appointmentNo)}
          >
            Cancel
          </button>
        )}
      </div>
    </article>
  );
}
