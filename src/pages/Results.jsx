import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Alert, Button, FormFeedback, Input, Table } from "reactstrap";
import axiosClient from "../services/axiosClient";
import { fetchResults } from "../redux/resultSlice";
import { formatDate } from "../utils/dates";
import { validateMark } from "../utils/validators";

// Student results, or all students' results with written-answer marking for the instructor
export default function Results({ instructor = false }) {
  const dispatch = useDispatch();
  const { items, status, error } = useSelector(s => s.results);
  const [examFilter, setExamFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [marks, setMarks] = useState({});
  const [feedback, setFeedback] = useState({});
  const [markErrors, setMarkErrors] = useState({});
  const [saving, setSaving] = useState("");
  const [saveError, setSaveError] = useState("");

  useEffect(() => { dispatch(fetchResults()); }, [dispatch]);

  // Exam names for the instructor filter
  const examTitles = useMemo(() => [...new Set(items.map(r => r.exam?.title).filter(Boolean))], [items]);
  // Apply the exam and status filters
  const rows = items.filter(r =>
    (examFilter === "all" || r.exam?.title === examFilter) &&
    (statusFilter === "all" || r.status === statusFilter));

  // Instructor saves the marks of one written answer: check the marks first, then call the server and reload
  const saveMark = async (result, answer, question) => {
    const key = `${result._id}-${answer.questionId}`;
    const problem = validateMark(marks[key], question.points);
    setMarkErrors(old => ({ ...old, [key]: problem }));
    if (problem) return;
    setSaving(key); setSaveError("");
    try {
      await axiosClient.patch(`/results/${result._id}/grade`, { questionId: String(answer.questionId), awardedPoints: Number(marks[key]), feedback: (feedback[key] || "").trim() });
      await dispatch(fetchResults());
    } catch (e) { setSaveError(e.response?.data?.message || "Could not save the mark"); }
    finally { setSaving(""); }
  };

  return <>
    <div className="page-title-row"><div>
      <span className="eyebrow">{instructor ? "INSTRUCTOR TOOLS" : "STUDENT PORTAL"}</span>
      <h2>{instructor ? "Student Results" : "My Results"}</h2>
      <p>{instructor ? "Review outcomes and mark written answers." : "Your examination performance and grades."}</p>
    </div></div>

    {instructor && <div className="filter-bar d-flex gap-2">
      <Input aria-label="Filter by exam" type="select" value={examFilter} onChange={e => setExamFilter(e.target.value)}>
        <option value="all">All examinations</option>{examTitles.map(t => <option key={t} value={t}>{t}</option>)}
      </Input>
      <Input aria-label="Filter by status" type="select" style={{ maxWidth: 170 }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
        <option value="all">All statuses</option><option value="graded">Graded</option><option value="pending">Pending</option>
      </Input>
    </div>}

    {error && <Alert fade={false} color="danger">{error}</Alert>}
    {status === "loading" && <p>Loading results...</p>}
    <div className="white-panel table-panel">
      <Table responsive hover className="align-middle mb-0">
        <thead><tr>{instructor && <th>Student</th>}<th>Examination</th><th>Date</th><th>Score</th><th>Percentage</th><th>Grade</th><th>Correct / Incorrect</th>{instructor && <th>Location</th>}</tr></thead>
        <tbody>{rows.map(r => <tr key={r._id}>
          {instructor && <td><strong>{r.student?.name}</strong><div className="small text-muted">{r.student?.studentId || r.student?.email}</div></td>}
          <td><strong>{r.exam?.title || "Exam"}</strong><div className="small text-muted">{r.exam?.subject}</div></td>
          <td>{formatDate(r.submittedAt)}</td>
          <td>{r.status === "pending" ? `${r.score} so far` : `${r.score} / ${r.totalMarks}`}</td>
          <td>{r.status === "pending" ? "—" : `${r.percentage}%`}</td>
          <td><span className={`grade-pill ${r.status === "pending" ? "pending" : ""}`}>{r.grade}</span></td>
          <td>{r.correctCount} / {r.incorrectCount}</td>
          {instructor && <td className="small">{r.location?.distanceMeters !== undefined ? `${r.location.distanceMeters} m from venue` : "—"}</td>}
        </tr>)}</tbody>
      </Table>
      {!rows.length && status !== "loading" && <div className="empty-state">No results available yet.</div>}
    </div>

    {/* Instructor only: written answers that still wait for marking */}
    {instructor && rows.filter(r => r.status === "pending").map(result => <div className="question-editor mt-4" key={result._id}>
      <h5>{result.student?.name} — {result.exam?.title} <span className="grade-pill pending">Pending written marking</span></h5>
      {result.answers.filter(a => a.questionType === "written" && !a.reviewed).map(answer => {
        const question = result.exam?.questions?.find(q => String(q._id) === String(answer.questionId));
        if (!question) return null;
        const key = `${result._id}-${answer.questionId}`;
        return <div className="border rounded p-3 mt-3 bg-white" key={key}>
          <strong>{question.text}</strong>
          <p className="mt-2 mb-2"><b>Student answer:</b> {answer.writtenAnswer || "No answer provided"}</p>
          <p className="small text-muted"><b>Marking guide:</b> {question.sampleAnswer} · Maximum {question.points} marks</p>
          <div className="row g-2">
            <div className="col-md-3">
              <Input aria-label="Awarded marks" type="number" min="0" max={question.points} step="0.5" value={marks[key] ?? ""} invalid={!!markErrors[key]}
                onChange={e => { setMarks(old => ({ ...old, [key]: e.target.value })); setMarkErrors(old => ({ ...old, [key]: "" })); }} placeholder={`0 - ${question.points}`} />
              <FormFeedback>{markErrors[key]}</FormFeedback>
            </div>
            <div className="col-md-6"><Input aria-label="Feedback" maxLength={1000} value={feedback[key] ?? ""} onChange={e => setFeedback(old => ({ ...old, [key]: e.target.value }))} placeholder="Feedback (optional)" /></div>
            <div className="col-md-3"><Button color="primary" disabled={saving === key} onClick={() => saveMark(result, answer, question)}>{saving === key ? "Saving..." : "Save Mark"}</Button></div>
          </div>
        </div>;
      })}
    </div>)}
    {saveError && <Alert fade={false} color="danger" className="mt-3">{saveError}</Alert>}
  </>;
}
