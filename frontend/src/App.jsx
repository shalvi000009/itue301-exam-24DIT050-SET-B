import React, { Suspense } from "react";
import { Link, Route, Routes } from "react-router-dom";
import NavBar from "./components/NavBar";
import ProtectedRoute from "./components/ProtectedRoute";
import LoginPage from "./pages/LoginPage";
import BookAppointmentPage from "./pages/BookAppointmentPage";
import MyAppointmentsPage from "./pages/MyAppointmentsPage";

// Lazy-load DoctorPanel so patients never download doctor tools in the initial bundle.
const DoctorPanel = React.lazy(() => import("./pages/DoctorPanel"));

// Styled loading fallback matching the clinic card design system.
function DoctorToolsFallback() {
  return (
    <div className="card" role="status" aria-live="polite">
      <p style={{ fontWeight: 700, marginBottom: "0.75rem" }}>
        Loading doctor tools…
      </p>
      <div className="skeleton" style={{ height: "22px", width: "60%", marginBottom: "0.6rem" }} />
      <div className="skeleton" style={{ height: "54px", width: "100%" }} />
    </div>
  );
}

// Simple fallback view for unknown routes.
function NotFoundPage() {
  return (
    <section className="card" style={{ maxWidth: "480px", margin: "2rem auto" }}>
      <h1>404 — Page Not Found</h1>
      <p className="muted">The page you requested does not exist.</p>
      <Link to="/" className="btn btn-primary">
        Back to Home
      </Link>
    </section>
  );
}

export default function App() {
  return (
    <div>
      <NavBar />
      <main className="page-container">
        <Routes>
          <Route path="/" element={<LoginPage />} />
          <Route
            path="/book"
            element={
              <ProtectedRoute>
                <BookAppointmentPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-appointments"
            element={
              <ProtectedRoute>
                <MyAppointmentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/doctor"
            element={
              <ProtectedRoute requiredRole="doctor">
                <Suspense fallback={<DoctorToolsFallback />}>
                  <DoctorPanel />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </div>
  );
}
