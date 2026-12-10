import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Alert, Button, Modal, ModalBody, ModalFooter, ModalHeader, Progress } from "reactstrap";
import { clearCurrent, fetchExams, startExam } from "../redux/examSlice";
import { distanceMeters, formatMeters, getCurrentPosition } from "../utils/geo";
import { submitExam } from "../redux/resultSlice";

// A question counts as answered when an option is chosen or the written text is not empty
const isAnswered = (q, value) => (q.type === "written" ? typeof value === "string" && value.trim() !== "" : Number.isInteger(value));

// Exam-taking page: the server decides the start and end time, the browser only shows the countdown
export default function TakeExam() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const attempt = useSelector(s => s.exams.attempt);
  const examItems = useSelector(s => s.exams.items);
  const itemsRef = useRef(examItems);       // latest exam list, readable inside the start effect
  itemsRef.current = examItems;
  const ready = attempt && attempt.exam?._id === id ? attempt : null;
  const exam = ready?.exam;

  const [answers, setAnswers] = useState({});
  const [index, setIndex] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [loadError, setLoadError] = useState("");
  const [statusText, setStatusText] = useState("Loading examination...");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const autoSubmitted = useRef(false);

  // Ask the server to start (or resume) the attempt when the page opens
  useEffect(() => {
    let cancelled = false;
    dispatch(clearCurrent());
    (async () => {
      // 1) Find out whether this exam is tied to a venue (load the list if the page was opened directly)
      const list = itemsRef.current.length ? itemsRef.current : await dispatch(fetchExams()).unwrap();
      const info = list.find(e => e._id === id);
      let location;
      if (info?.locationRequired) {
        // 2) Location exam: read the student's position and check the distance before asking the server
        if (!cancelled) setStatusText("Checking your location...");
        location = await getCurrentPosition();
        const distance = distanceMeters(location.latitude, location.longitude, info.venueLatitude, info.venueLongitude);
        if (distance > info.venueRadius) {
          throw new Error(`You are ${formatMeters(distance)} from "${info.venueName}". Move within ${info.venueRadius} m of the venue to start the exam.`);
        }
      }
      // 3) The server repeats the distance check and records the attempt
      await dispatch(startExam({ id, location })).unwrap();
    })().catch(e => { if (!cancelled) setLoadError(typeof e === "string" ? e : e?.message || "Could not start the exam"); });
    return () => { cancelled = true; dispatch(clearCurrent()); };
  }, [id, dispatch]);

  // Clock that updates every second after the exam starts
  useEffect(() => {
    if (!ready) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [ready]);

  // Remaining seconds = server end time minus the current time (corrected by the server clock offset)
  const seconds = ready ? Math.max(0, Math.ceil((new Date(ready.expiresAt).getTime() - (now + ready.clockOffset)) / 1000)) : null;
  const formatted = seconds === null ? "--:--" : `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  // Only answered questions are sent to the server
  const answerList = useMemo(() => (exam?.questions || []).filter(q => isAnswered(q, answers[q._id])).map(q =>
    (q.type === "written" ? { questionId: q._id, writtenAnswer: answers[q._id] } : { questionId: q._id, selectedOption: answers[q._id] })), [exam, answers]);

  // Submit the answers; on success open the results page
  const finish = async () => {
    if (!exam || sending) return;
    setSending(true); setError(""); setConfirmOpen(false);
    try {
      await dispatch(submitExam({ examId: id, answers: answerList })).unwrap();
      navigate("/student/results");
    } catch (e) { setError(typeof e === "string" ? e : "Could not submit the exam"); setSending(false); }
  };

  // When time runs out, the exam is submitted automatically (only once)
  useEffect(() => {
    if (seconds === 0 && exam && !autoSubmitted.current) { autoSubmitted.current = true; finish(); }
  }, [seconds]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loadError) return <div className="exam-taking">
    <Alert fade={false} color="danger">{loadError}</Alert>
    <Button color="primary" tag={Link} to="/student/exams">Back to exams</Button>
  </div>;
  if (!exam) return <p>{statusText}</p>;

  // Values used by the screen: question count, current question and unanswered count
  const total = exam.questions.length;
  const question = exam.questions[index];
  const unanswered = total - answerList.length;

  return <div className="exam-taking">
    <div className="exam-taking-head">
      <div>
        <span className="eyebrow">{exam.subject}</span>
        <h2>{exam.title}</h2>
        <p className="text-muted mb-0">{total} questions · {exam.duration} minutes · {exam.totalMarks} marks</p>
      </div>
      <div className={`timer-box ${seconds < 60 ? "timer-warning" : ""}`} role="timer"><small>TIME REMAINING</small><strong>{formatted}</strong></div>
    </div>
    {exam.description && <Alert fade={false} color="info">{exam.description}</Alert>}
    {/* Progress bar and the current question */}
    <Progress value={((index + 1) / total) * 100} className="mb-4" />
    {error && <Alert fade={false} color="danger">{error}</Alert>}

    <div className="question-panel">
      <div className="d-flex justify-content-between mb-4">
        <span className="status-pill published">Question {index + 1} of {total}</span>
        <span className="text-muted small">{question.points} mark(s) · {question.type === "written" ? "Written" : "MCQ"}</span>
      </div>
      <h4>{question.text}</h4>
      {question.type === "written"
        ? <>
          <textarea aria-label="Your answer" className="form-control" rows="6" maxLength={5000} value={answers[question._id] || ""} placeholder="Write your answer here..."
            onChange={e => setAnswers(old => ({ ...old, [question._id]: e.target.value }))} />
          <div className="small text-muted text-end mt-1">{(answers[question._id] || "").length} / 5000</div>
        </>
        : <div className="answer-options">{question.options.map((option, oi) => <label key={oi} className={`answer-option ${answers[question._id] === oi ? "selected" : ""}`}>
          <input type="radio" name={`question-${question._id}`} checked={answers[question._id] === oi} onChange={() => setAnswers(old => ({ ...old, [question._id]: oi }))} />
          <span className="option-letter">{String.fromCharCode(65 + oi)}</span>{option}
        </label>)}</div>}
      <div className="d-flex justify-content-between mt-4">
        <Button color="light" disabled={index === 0} onClick={() => setIndex(index - 1)}>← Previous</Button>
        {index < total - 1
          ? <Button color="primary" onClick={() => setIndex(index + 1)}>Next Question →</Button>
          : <Button color="success" disabled={sending} onClick={() => setConfirmOpen(true)}>{sending ? "Submitting..." : "Submit Exam"}</Button>}
      </div>
    </div>

    {/* Question navigator: jump to any question and see which ones are answered */}
    <div className="question-nav">
      <strong>Question Navigator</strong>
      <div className="d-flex flex-wrap gap-2 mt-3">{exam.questions.map((q, i) =>
        <Button key={q._id} size="sm" color={i === index ? "primary" : isAnswered(q, answers[q._id]) ? "success" : "light"} onClick={() => setIndex(i)}>{i + 1}</Button>)}</div>
      <div className="d-flex justify-content-between align-items-center mt-3">
        <p className="small text-muted mb-0">{answerList.length} of {total} answered</p>
        <Button color="outline-success" size="sm" disabled={sending} onClick={() => setConfirmOpen(true)}>Finish and Submit</Button>
      </div>
    </div>

    {/* Confirmation dialog before submitting */}
    <Modal isOpen={confirmOpen} toggle={() => setConfirmOpen(false)} centered>
      <ModalHeader toggle={() => setConfirmOpen(false)}>Submit your exam?</ModalHeader>
      <ModalBody>
        {unanswered > 0 ? <Alert fade={false} color="warning" className="mb-2">You have {unanswered} unanswered {unanswered === 1 ? "question" : "questions"}. Unanswered MCQs score zero.</Alert> : <p className="mb-2">You answered every question.</p>}
        <p className="mb-0">After submitting you cannot change your answers.</p>
      </ModalBody>
      <ModalFooter>
        <Button color="light" onClick={() => setConfirmOpen(false)}>Keep working</Button>
        <Button color="success" onClick={finish}>Submit now</Button>
      </ModalFooter>
    </Modal>
  </div>;
}
