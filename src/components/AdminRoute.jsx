// AdminRoute.jsx
// Redirects non-admin (client) users to /projects if they try to access admin-only pages
import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

export function AdminRoute({ children }) {
    const { user } = useAuth();

    // If user is a client, redirect them to the projects page (their home)
    if (user && user.role === "client") {
        return <Navigate to="/projects" replace />;
    }

    return <>{children}</>;
}
