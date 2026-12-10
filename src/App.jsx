// Route table of the application. Pages are grouped by who may open them.
import { Navigate, Route, Routes } from "react-router-dom";
import { useSelector } from "react-redux";
import AppLayout from "./components/AppLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Register from "./pages/Register";
import StudentDashboard from "./pages/StudentDashboard";
import InstructorDashboard from "./pages/InstructorDashboard";
import ExamList from "./pages/ExamList";
import ExamEditor from "./pages/ExamEditor";
import TakeExam from "./pages/TakeExam";
import Results from "./pages/Results";
import Developers from "./pages/Developers";

// Sends the visitor to the right home page: login, student dashboard or instructor dashboard
function HomeRedirect() {
  const user = useSelector(s => s.auth.user);
  const target = user ? (user.role === "instructor" ? "/instructor" : "/student") : "/login";
  return <Navigate to={target} replace />;
}

export default function App() {
  return <Routes>
    {/* Public pages */}
    <Route path="/" element={<HomeRedirect />} />
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />

    {/* Pages that need a signed-in user, shown inside the sidebar layout */}
    <Route element={<ProtectedRoute />}>
      <Route element={<AppLayout />}>
        <Route path="/developers" element={<Developers />} />

        {/* Student only */}
        <Route element={<ProtectedRoute role="student" />}>
          <Route path="/student" element={<StudentDashboard />} />
          <Route path="/student/exams" element={<ExamList />} />
          <Route path="/student/exam/:id" element={<TakeExam />} />
          <Route path="/student/results" element={<Results />} />
        </Route>

        {/* Instructor only */}
        <Route element={<ProtectedRoute role="instructor" />}>
          <Route path="/instructor" element={<InstructorDashboard />} />
          <Route path="/instructor/create" element={<ExamEditor />} />
          <Route path="/instructor/edit/:id" element={<ExamEditor />} />
          <Route path="/instructor/exams" element={<ExamList instructor />} />
          <Route path="/instructor/results" element={<Results instructor />} />
        </Route>
      </Route>
    </Route>

    {/* Any unknown address goes back home */}
    <Route path="*" element={<HomeRedirect />} />
  </Routes>;
}
