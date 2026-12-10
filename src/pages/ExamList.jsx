import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Alert, Button, Input, Modal, ModalBody, ModalFooter, ModalHeader, Spinner } from "reactstrap";
import { Link } from "react-router-dom";
import { fetchExams, removeExam } from "../redux/examSlice";
import { formatDateTime } from "../utils/dates";

// Text and icon shown for each exam type and each availability state
const TYPE_LABEL = { mcq: "MCQ", written: "Written", mixed: "Mixed" };
const TYPE_ICON = { mcq: "MC", written: "WR", mixed: "MX" };
const STATE_LABEL = { upcoming: "Upcoming", open: "Open", closed: "Closed" };

// Exam list: available exams for students, management view for instructors
export default function ExamList({ instructor = false }) {
  const dispatch = useDispatch();
  const { items, status, error } = useSelector(s => s.exams);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [toDelete, setToDelete] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => { dispatch(fetchExams()); }, [dispatch]);

  // Search: the exam title or subject must contain the typed text
  const matches = (e, text) => !text.trim() || `${e.title} ${e.subject}`.toLowerCase().includes(text.trim().toLowerCase());
  // Apply the search text and the status filter
  const filtered = useMemo(() => items.filter(e => {
    if (!matches(e, query)) return false;
    if (filter === "all") return true;
    if (instructor) return filter === "published" ? e.published : !e.published;
    return e.availability === filter;
  }), [items, query, filter, instructor]);

  // Delete after the instructor confirms in the dialog
  const confirmDelete = async () => {
    try { await dispatch(removeExam(toDelete._id)).unwrap(); setToDelete(null); setDeleteError(""); }
    catch (e) { setDeleteError(typeof e === "string" ? e : "Could not delete the exam"); }
  };

  return <>
    <div className="page-title-row">
      <div>
        <span className="eyebrow">EXAMINATIONS</span>
        <h2>{instructor ? "Manage Examinations" : "Available Exams"}</h2>
        <p>{instructor ? "Create, edit and manage your assessments." : "Start an exam while its window is open."}</p>
      </div>
      {instructor && <Button color="primary" tag={Link} to="/instructor/create">+ Create Exam</Button>}
    </div>

    {/* Search box (text) and status filter (drop-down) */}
    <div className="filter-bar d-flex gap-2">
      <Input aria-label="Search exams" placeholder="Search by exam or subject..." maxLength={50} value={query} onChange={e => setQuery(e.target.value)} />
      <Input aria-label="Filter exams" type="select" style={{ maxWidth: 160 }} value={filter} onChange={e => setFilter(e.target.value)}>
        <option value="all">All</option>
        {instructor ? <><option value="published">Published</option><option value="draft">Draft</option></>
          : <><option value="open">Open</option><option value="upcoming">Upcoming</option><option value="closed">Closed</option></>}
      </Input>
    </div>

    {status === "loading" && <div className="text-center p-5"><Spinner color="primary" /></div>}
    {error && <Alert fade={false} color="danger">{error}</Alert>}

    <div className="exam-cards">{filtered.map(e => <div className="exam-card" key={e._id}>
      <div className="exam-card-top">
        <span className="subject-icon">{TYPE_ICON[e.examType]}</span>
        {instructor
          ? <span className={`status-pill ${e.published ? "published" : "draft"}`}>{e.published ? "Published" : "Draft"}</span>
          : <span className={`status-pill ${e.completed ? "done" : e.availability}`}>{e.completed ? "Completed" : STATE_LABEL[e.availability]}</span>}
      </div>
      <h4>{e.title}</h4>
      <p>{e.description || e.subject}</p>
      <div className="small text-muted mb-2">{TYPE_LABEL[e.examType]} · {e.subject}<br />Opens {formatDateTime(e.examDate)}<br />Closes {formatDateTime(e.closeDate)}</div>
      {e.locationRequired && <div className="venue-line">📍 {e.venueName} · you must be within {e.venueRadius} m to start</div>}
      <div className="exam-meta">
        <span>◷ {e.duration} min</span><span>▤ {e.questionCount} questions</span><span>★ {e.totalMarks} marks</span>
        {instructor && <span>✎ {e.submissionCount} submissions</span>}
      </div>
      <div className="exam-card-actions">
        {instructor ? <>
          <Button color="outline-primary" tag={Link} to={`/instructor/edit/${e._id}`}>Edit</Button>
          <Button color="outline-danger" onClick={() => { setDeleteError(""); setToDelete(e); }}>Delete</Button>
        </> : e.completed ? <Button color="secondary" disabled>Completed</Button>
          : e.availability === "open" ? <Button color="primary" tag={Link} to={`/student/exam/${e._id}`}>Start Exam →</Button>
          : <Button color="secondary" disabled>{e.availability === "upcoming" ? "Not open yet" : "Closed"}</Button>}
      </div>
    </div>)}</div>
    {status !== "loading" && !filtered.length && <div className="empty-state">No examinations found.</div>}

    {/* Delete confirmation dialog */}
    <Modal isOpen={!!toDelete} toggle={() => setToDelete(null)} centered>
      <ModalHeader toggle={() => setToDelete(null)}>Delete examination</ModalHeader>
      <ModalBody>
        Delete <strong>{toDelete?.title}</strong>? Its {toDelete?.submissionCount || 0} submitted result(s) will be deleted too. This cannot be undone.
        {deleteError && <Alert fade={false} color="danger" className="mt-3 mb-0">{deleteError}</Alert>}
      </ModalBody>
      <ModalFooter>
        <Button color="light" onClick={() => setToDelete(null)}>Cancel</Button>
        <Button color="danger" onClick={confirmDelete}>Delete</Button>
      </ModalFooter>
    </Modal>
  </>;
}
