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
    <article className="card card-interactive appt-card">
      <div
        className="appt-status-strip"
        style={{ backgroundColor: pillColor }}
        aria-hidden="true"
      />

      <div className="appt-card-top">
        <div>
          <div className="appt-no mono">{appointmentNo}</div>
          <h3 className="appt-doctor">{doctorName}</h3>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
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
          <span className="appt-meta-value">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <span>{formatDate(date)}</span>
          </span>
        </div>
        <div>
          <span className="appt-meta-label">Time Slot</span>
          <span className="appt-meta-value mono">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <span>{timeSlot}</span>
          </span>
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
            className="btn btn-cancel-outline"
            onClick={() => onCancel(appointmentNo)}
          >
            Cancel
          </button>
        )}
      </div>
    </article>
  );
}
