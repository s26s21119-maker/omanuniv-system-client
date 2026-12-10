import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";

// Guards routes: visitors who are not signed in go to the login page,
// and a user with the wrong role is sent back to their own dashboard.
export default function ProtectedRoute({ role }) {
  const user = useSelector(s => s.auth.user);
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to={user.role === "instructor" ? "/instructor" : "/student"} replace />;
  return <Outlet />;   // allowed: render the nested pages
}
