import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Guards private routes by checking authentication token and optional required role.
export default function ProtectedRoute({ children, requiredRole }) {
  const { token, role } = useAuth();

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (requiredRole && role !== requiredRole) {
    const fallback = role === "doctor" ? "/doctor" : "/my-appointments";
    return <Navigate to={fallback} replace />;
  }

  return children;
}
