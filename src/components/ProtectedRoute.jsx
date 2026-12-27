import React from "react";
import { Navigate } from "react-router-dom";

function homeForRole(role) {
  if (role === "admin") return "/admin/dashboard";
  if (role === "landlord") return "/landlord/dashboard";
  return "/tenant/dashboard";
}

export default function ProtectedRoute({ allowedRoles, children }) {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && role && !allowedRoles.includes(role)) {
    return <Navigate to={homeForRole(role)} replace />;
  }

  return children;
}
