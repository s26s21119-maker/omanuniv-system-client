import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { Button } from "reactstrap";
import StatCard from "../components/StatCard";
import { fetchExams } from "../redux/examSlice";
import { fetchResults } from "../redux/resultSlice";
import { formatDateTime } from "../utils/dates";

export default function InstructorDashboard() {
  const dispatch = useDispatch();
  const exams = useSelector(s => s.exams.items);
  const results = useSelector(s => s.results.items);
  const user = useSelector(s => s.auth.user);
  useEffect(() => { dispatch(fetchExams()); dispatch(fetchResults()); }, [dispatch]);

  // Dashboard numbers: the average uses graded results only, pending ones wait for marking
  const graded = results.filter(r => r.status === "graded");
  const average = graded.length ? (graded.reduce((sum, r) => sum + r.percentage, 0) / graded.length).toFixed(1) : "0";
  const pending = results.filter(r => r.status === "pending").length;

  return <>
    <div className="welcome-banner instructor-banner">
      <div>
        <span className="eyebrow">INSTRUCTOR PORTAL / OVERVIEW</span>
        <h1>Welcome back, {user?.name?.split(" ")[0]}!</h1>
        <p>Manage examinations and monitor student performance.</p>
      </div>
      <Button color="light" tag={Link} to="/instructor/create">+ Create New Exam</Button>
    </div>
    <div className="stats-grid">
      <StatCard label="TOTAL EXAMS" value={exams.length} note="Created by you" icon="▣" />
      <StatCard label="PUBLISHED EXAMS" value={exams.filter(e => e.published).length} note="Visible to students" icon="✓" />
      <StatCard label="SUBMISSIONS" value={results.length} note={`${pending} waiting for marking`} icon="▤" />
      <StatCard label="AVERAGE SCORE" value={`${average}%`} note="Graded submissions only" icon="↗" />
    </div>
    <div className="white-panel">
      <div className="panel-heading"><div><h4>Recent Examinations</h4><p>Your latest created exams</p></div><Link to="/instructor/exams">Manage all</Link></div>
      {exams.slice(0, 6).map(e => <div className="exam-row" key={e._id}>
        <div className="subject-icon">EX</div>
        <div className="flex-grow-1"><strong>{e.title}</strong><div className="small text-muted">{e.subject} · {e.duration} min · {e.questionCount} questions · opens {formatDateTime(e.examDate)}</div></div>
        <span className={`status-pill ${e.published ? "published" : "draft"}`}>{e.published ? "Published" : "Draft"}</span>
      </div>)}
      {!exams.length && <p className="text-muted mb-0">You have not created any exams yet.</p>}
    </div>
  </>;
}
