import { useAuth } from "@/context/AuthContext";
import { Navigate } from "react-router-dom";
import React from "react";

export function ProtectedRoute({ children, role }: { children: React.ReactNode, role?: "admin" | "coach" | "user" }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/auth/login" replace />;
  }

  // Admin can access everything
  if (user.role === "admin") return <>{children}</>;

  // Coach can access coach routes and user routes
  if (role === "coach" && user.role !== "coach") {
    return <Navigate to="/" replace />;
  }

  // Regular user route check
  if (role === "user" && user.role !== "user" && user.role !== "coach") {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
