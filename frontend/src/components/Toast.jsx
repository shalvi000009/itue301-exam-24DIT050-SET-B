import { useEffect } from "react";

// Small dismissible toast banner for success and error feedback.
export default function Toast({ message, type = "success", onClose }) {
  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => {
      if (onClose) onClose();
    }, 3500);
    return () => clearTimeout(timer);
  }, [message, onClose]);

  if (!message) return null;

  const isError = type === "error";

  return (
    <div
      className={`toast ${isError ? "toast-error" : "toast-success"}`}
      role={isError ? "alert" : "status"}
      aria-live="polite"
    >
      <span>{message}</span>
      <button
        type="button"
        className="toast-close"
        aria-label="Dismiss notification"
        onClick={onClose}
      >
        ×
      </button>
    </div>
  );
}
