import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { Alert } from "reactstrap";
import ExamForm from "../components/ExamForm";
import { fetchExam, saveExam, clearCurrent } from "../redux/examSlice";

// Page used to create a new exam or edit an existing one
export default function ExamEditor() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const current = useSelector(s => s.exams.current);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");

  // When editing, load the full exam; always clear the stored exam when leaving the page
  useEffect(() => {
    dispatch(clearCurrent());
    setLoadError("");
    if (id) dispatch(fetchExam(id)).unwrap().catch(e => setLoadError(typeof e === "string" ? e : "Could not load exam"));
    return () => { dispatch(clearCurrent()); };
  }, [id, dispatch]);

  // Send the exam to the server; on success go back to the exam list, otherwise show the server message
  const save = async data => {
    setBusy(true); setError("");
    try {
      await dispatch(saveExam({ ...data, id })).unwrap();
      navigate("/instructor/exams");
    } catch (e) {
      setError(typeof e === "string" ? e : "Could not save exam");
      window.scrollTo?.({ top: 0 });
    } finally { setBusy(false); }
  };

  // Wait until the exam to edit has been loaded before showing the form
  const loading = id && (!current || current._id !== id) && !loadError;
  return <>
    <div className="page-title-row"><div>
      <span className="eyebrow">INSTRUCTOR TOOLS</span>
      <h2>{id ? "Edit Examination" : "Create New Examination"}</h2>
      <p>Choose the examination type and the number of questions, then set the schedule.</p>
    </div></div>
    {error && <Alert fade={false} color="danger">{error}</Alert>}
    {loadError && <Alert fade={false} color="danger">{loadError}</Alert>}
    {loading ? <p>Loading exam...</p> : !loadError && <ExamForm key={id || "new"} initial={id ? current : undefined} onSave={save} busy={busy} />}
  </>;
}
