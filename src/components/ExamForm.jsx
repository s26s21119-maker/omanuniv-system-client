import { useMemo, useState } from "react";
import { Alert, Button, Col, Form, FormFeedback, FormGroup, FormText, Input, Label, Row } from "reactstrap";
import { EXAM_TYPES, MAX_PER_TYPE, SUBJECTS, validateExam } from "../utils/validators";
import { defaultLocalInput, formatDateTime, fromLocalInput, toLocalInput } from "../utils/dates";
import { getCurrentPosition } from "../utils/geo";

// Creates an empty question of the given type
const blankQuestion = type => type === "mcq"
  ? { type, text: "", options: ["", "", "", ""], correctAnswer: "", sampleAnswer: "", points: 2 }
  : { type, text: "", options: [], correctAnswer: null, sampleAnswer: "", points: 5 };

const countOf = (questions, type) => questions.filter(q => q.type === type).length;

// Adjusts the number of questions per type (MCQ first, then written) and keeps what was already typed
function applyCounts(questions, mcqN, writtenN) {
  const fit = (list, n, type) => (n <= list.length ? list.slice(0, n) : [...list, ...Array.from({ length: n - list.length }, () => blankQuestion(type))]);
  return [
    ...fit(questions.filter(q => q.type === "mcq"), mcqN, "mcq"),
    ...fit(questions.filter(q => q.type === "written"), writtenN, "written")
  ];
}

// Builds the form values: defaults for a new exam, or the saved exam when editing
function buildInitial(initial) {
  if (!initial) {
    return {
      title: "", subject: "", description: "", examType: "mcq", mcqCount: "5", writtenCount: "0",
      examDate: defaultLocalInput(60), closeDate: defaultLocalInput(60 + 24 * 60), duration: "30",
      shuffleQuestions: false, questions: applyCounts([], 5, 0),
      locationRequired: false, venueName: "", venueLatitude: "", venueLongitude: "", venueRadius: "500"
    };
  }
  return {
    title: initial.title, subject: initial.subject, description: initial.description || "", examType: initial.examType,
    mcqCount: String(countOf(initial.questions, "mcq")), writtenCount: String(countOf(initial.questions, "written")),
    examDate: toLocalInput(initial.examDate), closeDate: toLocalInput(initial.closeDate), duration: String(initial.duration),
    shuffleQuestions: !!initial.shuffleQuestions,
    locationRequired: !!initial.locationRequired, venueName: initial.venueName || "",
    venueLatitude: initial.venueLatitude ?? "", venueLongitude: initial.venueLongitude ?? "", venueRadius: String(initial.venueRadius ?? 500),
    questions: initial.questions.map(q => ({ ...q, options: q.type === "mcq" ? [...q.options] : [], correctAnswer: q.type === "mcq" ? q.correctAnswer : null }))
  };
}

// Exam form shared by "Create" and "Edit". onSave receives the cleaned payload for the server.
export default function ExamForm({ initial, onSave, busy = false }) {
  const [form, setForm] = useState(() => buildInitial(initial));
  const [touched, setTouched] = useState({});
  const [showAll, setShowAll] = useState(false);
  const [geoMessage, setGeoMessage] = useState("");      // result of the "use my current location" button
  const [locating, setLocating] = useState(false);
  const locked = (initial?.submissionCount || 0) > 0;   // Once students have submitted, the questions are locked

  // Errors are recalculated on every change but only shown after the field is touched or Save is pressed
  const errors = useMemo(() => validateExam(form, { originalExamDate: initial?.examDate }), [form, initial]);
  const errorCount = Object.keys(errors).length;
  const show = key => (showAll || touched[key]) && errors[key];
  const touch = key => () => setTouched(t => ({ ...t, [key]: true }));
  const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }));

  // Total marks shown in the summary panel
  // Fills the venue coordinates from the instructor's current position (browser permission needed)
  const useMyLocation = async () => {
    setLocating(true); setGeoMessage("");
    try {
      const pos = await getCurrentPosition();
      setForm(f => ({ ...f, venueLatitude: pos.latitude.toFixed(6), venueLongitude: pos.longitude.toFixed(6) }));
      setGeoMessage(`Coordinates filled from your current location (accuracy about ${Math.round(pos.accuracy)} m).`);
    } catch (err) { setGeoMessage(err.message); }
    finally { setLocating(false); }
  };

  const totalMarks = form.questions.reduce((sum, q) => sum + (Number(q.points) || 0), 0);

  // Changing the type sets sensible question counts and rebuilds the question blocks
  const changeType = type => setForm(f => {
    const mcq = type === "written" ? 0 : Math.max(Number(f.mcqCount) || 0, type === "mixed" ? 3 : 5);
    const written = type === "mcq" ? 0 : Math.max(Number(f.writtenCount) || 0, type === "mixed" ? 2 : 5);
    return { ...f, examType: type, mcqCount: String(mcq), writtenCount: String(written), questions: applyCounts(f.questions, mcq, written) };
  });

  // Changing a count adds or removes question blocks (only when the typed number is valid)
  const changeCount = (key, raw) => setForm(f => {
    const next = { ...f, [key]: raw };
    const n = Number(raw);
    if (raw !== "" && Number.isInteger(n) && n >= 1 && n <= MAX_PER_TYPE) {
      const mcq = key === "mcqCount" ? n : countOf(f.questions, "mcq");
      const written = key === "writtenCount" ? n : countOf(f.questions, "written");
      next.questions = applyCounts(f.questions, mcq, written);
    }
    return next;
  });

  // Helpers that update one question or one option immutably
  const updateQuestion = (i, patch) => setForm(f => ({ ...f, questions: f.questions.map((q, qi) => (qi === i ? { ...q, ...patch } : q)) }));
  const updateOption = (i, oi, value) => setForm(f => ({
    ...f, questions: f.questions.map((q, qi) => (qi === i ? { ...q, options: q.options.map((o, k) => (k === oi ? value : o)) } : q))
  }));

  // Validates, then builds the payload (dates to ISO, numbers to Number) and sends it with the chosen status
  const submit = published => e => {
    e.preventDefault();
    setShowAll(true);
    if (errorCount) { setTimeout(() => document.querySelector(".is-invalid")?.scrollIntoView?.({ block: "center" }), 0); return; }
    onSave({
      title: form.title.trim(), subject: form.subject, description: form.description.trim(), examType: form.examType,
      examDate: fromLocalInput(form.examDate), closeDate: fromLocalInput(form.closeDate), duration: Number(form.duration),
      published, shuffleQuestions: form.shuffleQuestions,
      locationRequired: form.locationRequired,
      ...(form.locationRequired ? { venueName: form.venueName.trim(), venueLatitude: Number(form.venueLatitude), venueLongitude: Number(form.venueLongitude), venueRadius: Number(form.venueRadius) } : {}),
      questions: form.questions.map(q => {
        const base = { ...(q._id ? { _id: q._id } : {}), type: q.type, text: q.text.trim(), points: Number(q.points) };
        return q.type === "mcq"
          ? { ...base, options: q.options.map(o => o.trim()), correctAnswer: Number(q.correctAnswer), sampleAnswer: "" }
          : { ...base, options: [], sampleAnswer: q.sampleAnswer.trim() };
      })
    });
  };

  // Keep an old subject selectable when editing an exam whose subject is not in the list
  const subjects = form.subject && !SUBJECTS.includes(form.subject) ? [form.subject, ...SUBJECTS] : SUBJECTS;
  const needMcq = form.examType !== "written", needWritten = form.examType !== "mcq";

  return <Form noValidate className="exam-form-grid" onSubmit={submit(false)}>
    <div>
      {locked && <Alert fade={false} color="warning">This exam already has student submissions, so its type and questions are locked. You can still change the title, schedule and status.</Alert>}
      {showAll && errorCount > 0 && <Alert fade={false} color="danger">Please fix {errorCount} highlighted {errorCount === 1 ? "field" : "fields"} before saving.</Alert>}

      {/* Section 1: title, subject (drop-down) and instructions */}
      <section className="form-panel mb-3">
        <h5 className="mb-3">General Information</h5>
        <Row>
          <Col md={7}><FormGroup>
            <Label for="exam-title">Exam Title *</Label>
            <Input id="exam-title" value={form.title} maxLength={120} placeholder="e.g. CS302 - Data Structures Final Exam" invalid={!!show("title")} onChange={set("title")} onBlur={touch("title")} />
            <FormFeedback>{errors.title}</FormFeedback>
          </FormGroup></Col>
          <Col md={5}><FormGroup>
            <Label for="exam-subject">Subject *</Label>
            <Input id="exam-subject" type="select" value={form.subject} invalid={!!show("subject")} onChange={set("subject")} onBlur={touch("subject")}>
              <option value="">Select subject</option>
              {subjects.map(s => <option key={s} value={s}>{s}</option>)}
            </Input>
            <FormFeedback>{errors.subject}</FormFeedback>
          </FormGroup></Col>
        </Row>
        <FormGroup>
          <Label for="exam-description">Instructions for Students</Label>
          <Input id="exam-description" type="textarea" rows="3" value={form.description} maxLength={1000} invalid={!!show("description")} placeholder="Rules, allowed materials or general guidance..." onChange={set("description")} onBlur={touch("description")} />
          <FormFeedback>{errors.description}</FormFeedback>
        </FormGroup>
      </section>

      {/* Section 2: the instructor chooses the exam type and how many questions of each type */}
      <section className="form-panel mb-3">
        <h5 className="mb-3">Examination Type and Questions</h5>
        <Row>
          <Col md={5}><FormGroup>
            <Label for="exam-type">Examination Type *</Label>
            <Input id="exam-type" type="select" value={form.examType} disabled={locked} invalid={!!show("examType")} onChange={e => changeType(e.target.value)}>
              {EXAM_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </Input>
            <FormFeedback>{errors.examType}</FormFeedback>
          </FormGroup></Col>
          {needMcq && <Col md={3} xs={6}><FormGroup>
            <Label for="mcq-count">Number of MCQ *</Label>
            <Input id="mcq-count" type="number" min="1" max={MAX_PER_TYPE} value={form.mcqCount} disabled={locked} invalid={!!show("mcqCount")} onChange={e => changeCount("mcqCount", e.target.value)} onBlur={touch("mcqCount")} />
            <FormFeedback>{errors.mcqCount}</FormFeedback>
          </FormGroup></Col>}
          {needWritten && <Col md={3} xs={6}><FormGroup>
            <Label for="written-count">Number of Written *</Label>
            <Input id="written-count" type="number" min="1" max={MAX_PER_TYPE} value={form.writtenCount} disabled={locked} invalid={!!show("writtenCount")} onChange={e => changeCount("writtenCount", e.target.value)} onBlur={touch("writtenCount")} />
            <FormFeedback>{errors.writtenCount}</FormFeedback>
          </FormGroup></Col>}
        </Row>
        <FormText>You decide how many questions the exam has (up to {MAX_PER_TYPE} per type). Lowering a number removes the last questions of that type.</FormText>
      </section>

      {/* Section 3: opening time, closing time (date controls), duration and shuffle checkbox */}
      <section className="form-panel mb-3">
        <h5 className="mb-3">Scheduling and Duration</h5>
        <Row>
          <Col md={4}><FormGroup>
            <Label for="exam-open">Opens (date and time) *</Label>
            <Input id="exam-open" type="datetime-local" value={form.examDate} invalid={!!show("examDate")} onChange={set("examDate")} onBlur={touch("examDate")} />
            <FormFeedback>{errors.examDate}</FormFeedback>
          </FormGroup></Col>
          <Col md={4}><FormGroup>
            <Label for="exam-close">Closes (date and time) *</Label>
            <Input id="exam-close" type="datetime-local" value={form.closeDate} invalid={!!show("closeDate")} onChange={set("closeDate")} onBlur={touch("closeDate")} />
            <FormFeedback>{errors.closeDate}</FormFeedback>
          </FormGroup></Col>
          <Col md={4}><FormGroup>
            <Label for="exam-duration">Duration (minutes) *</Label>
            <Input id="exam-duration" type="number" min="5" max="300" value={form.duration} invalid={!!show("duration")} onChange={set("duration")} onBlur={touch("duration")} />
            <FormFeedback>{errors.duration}</FormFeedback>
          </FormGroup></Col>
        </Row>
        <FormGroup check className="mt-1">
          <Input id="exam-shuffle" type="checkbox" checked={form.shuffleQuestions} onChange={e => setForm(f => ({ ...f, shuffleQuestions: e.target.checked }))} />
          <Label check for="exam-shuffle">Shuffle question order for each student</Label>
        </FormGroup>
      </section>

      {/* Section 4: optional location rule - students must be near the exam venue to start */}
      <section className="form-panel mb-3">
        <h5 className="mb-2">Exam Location (optional)</h5>
        <FormGroup check>
          <Input id="exam-location" type="checkbox" checked={form.locationRequired} onChange={e => setForm(f => ({ ...f, locationRequired: e.target.checked }))} />
          <Label check for="exam-location">Students must be at the exam venue to start this exam</Label>
        </FormGroup>
        {form.locationRequired && <div className="mt-3">
          <Row>
            <Col md={6}><FormGroup>
              <Label for="venue-name">Venue name *</Label>
              <Input id="venue-name" value={form.venueName} maxLength={80} placeholder="e.g. Main Campus - Lab 3" invalid={!!show("venueName")} onChange={set("venueName")} onBlur={touch("venueName")} />
              <FormFeedback>{errors.venueName}</FormFeedback>
            </FormGroup></Col>
            <Col md={6}><FormGroup>
              <Label for="venue-radius">Allowed distance (meters) *</Label>
              <Input id="venue-radius" type="number" min="20" max="5000" value={form.venueRadius} invalid={!!show("venueRadius")} onChange={set("venueRadius")} onBlur={touch("venueRadius")} />
              <FormFeedback>{errors.venueRadius}</FormFeedback>
            </FormGroup></Col>
          </Row>
          <Row>
            <Col md={4}><FormGroup>
              <Label for="venue-lat">Latitude *</Label>
              <Input id="venue-lat" type="number" step="any" value={form.venueLatitude} invalid={!!show("venueLatitude")} onChange={set("venueLatitude")} onBlur={touch("venueLatitude")} />
              <FormFeedback>{errors.venueLatitude}</FormFeedback>
            </FormGroup></Col>
            <Col md={4}><FormGroup>
              <Label for="venue-lng">Longitude *</Label>
              <Input id="venue-lng" type="number" step="any" value={form.venueLongitude} invalid={!!show("venueLongitude")} onChange={set("venueLongitude")} onBlur={touch("venueLongitude")} />
              <FormFeedback>{errors.venueLongitude}</FormFeedback>
            </FormGroup></Col>
            <Col md={4} className="d-flex align-items-end"><FormGroup className="w-100">
              <Button type="button" color="outline-primary" className="w-100" disabled={locating} onClick={useMyLocation}>{locating ? "Locating..." : "Use my current location"}</Button>
            </FormGroup></Col>
          </Row>
          {geoMessage && <FormText>{geoMessage}</FormText>}
          <FormText>The server checks the student's distance from this point when the exam is started. Use a radius of at least 50 m, because GPS is not exact.</FormText>
        </div>}
      </section>

      {/* Section 5: one editor per question (MCQ or written) */}
      <section className="form-panel">
        <h5 className="mb-1">Questions ({form.questions.length})</h5>
        <p className="text-muted small">Every question needs text and valid marks. MCQs need four different options and a correct answer. Written questions need a model answer for marking.</p>
        {form.questions.map((q, i) => <div className="question-editor" key={q._id || i}>
          <div className="d-flex justify-content-between align-items-center mb-2">
            <strong>Question {i + 1}</strong>
            <span className={`status-pill ${q.type === "mcq" ? "published" : "draft"}`}>{q.type === "mcq" ? "MCQ" : "Written"}</span>
          </div>
          <FormGroup>
            <Label for={`q${i}-text`}>Question Text *</Label>
            <Input id={`q${i}-text`} type="textarea" rows="2" value={q.text} disabled={locked} maxLength={1000} invalid={!!show(`q${i}.text`)} onChange={e => updateQuestion(i, { text: e.target.value })} onBlur={touch(`q${i}.text`)} />
            <FormFeedback>{errors[`q${i}.text`]}</FormFeedback>
          </FormGroup>
          {q.type === "mcq" ? <>
            <Row>{q.options.map((option, oi) => <Col md={6} key={oi}><FormGroup>
              <Label for={`q${i}-opt${oi}`}>Option {String.fromCharCode(65 + oi)} *</Label>
              <Input id={`q${i}-opt${oi}`} value={option} disabled={locked} maxLength={200} invalid={!!show(`q${i}.options`) && (!option.trim() || undefined)} onChange={e => updateOption(i, oi, e.target.value)} onBlur={touch(`q${i}.options`)} />
            </FormGroup></Col>)}</Row>
            {show(`q${i}.options`) && <div className="text-danger small mb-2">{errors[`q${i}.options`]}</div>}
            <Row>
              <Col md={8}><FormGroup>
                <Label for={`q${i}-correct`}>Correct Answer *</Label>
                <Input id={`q${i}-correct`} type="select" value={q.correctAnswer ?? ""} disabled={locked} invalid={!!show(`q${i}.correctAnswer`)} onChange={e => updateQuestion(i, { correctAnswer: e.target.value })} onBlur={touch(`q${i}.correctAnswer`)}>
                  <option value="">Select correct answer</option>
                  {q.options.map((_, oi) => <option key={oi} value={oi}>Option {String.fromCharCode(65 + oi)}</option>)}
                </Input>
                <FormFeedback>{errors[`q${i}.correctAnswer`]}</FormFeedback>
              </FormGroup></Col>
              <Col md={4}><FormGroup>
                <Label for={`q${i}-points`}>Marks *</Label>
                <Input id={`q${i}-points`} type="number" min="1" max="100" value={q.points} disabled={locked} invalid={!!show(`q${i}.points`)} onChange={e => updateQuestion(i, { points: e.target.value })} onBlur={touch(`q${i}.points`)} />
                <FormFeedback>{errors[`q${i}.points`]}</FormFeedback>
              </FormGroup></Col>
            </Row>
          </> : <Row>
            <Col md={8}><FormGroup>
              <Label for={`q${i}-model`}>Model Answer (for marking) *</Label>
              <Input id={`q${i}-model`} type="textarea" rows="2" value={q.sampleAnswer} disabled={locked} maxLength={2000} invalid={!!show(`q${i}.sampleAnswer`)} onChange={e => updateQuestion(i, { sampleAnswer: e.target.value })} onBlur={touch(`q${i}.sampleAnswer`)} />
              <FormFeedback>{errors[`q${i}.sampleAnswer`]}</FormFeedback>
            </FormGroup></Col>
            <Col md={4}><FormGroup>
              <Label for={`q${i}-points`}>Marks *</Label>
              <Input id={`q${i}-points`} type="number" min="1" max="100" value={q.points} disabled={locked} invalid={!!show(`q${i}.points`)} onChange={e => updateQuestion(i, { points: e.target.value })} onBlur={touch(`q${i}.points`)} />
              <FormFeedback>{errors[`q${i}.points`]}</FormFeedback>
            </FormGroup></Col>
          </Row>}
        </div>)}
      </section>
    </div>

    {/* Right column: live summary and the Publish / Save as Draft buttons */}
    <aside>
      <div className="form-panel summary-panel">
        <h6 className="eyebrow mb-3">CONFIGURATION SUMMARY</h6>
        <div className="summary-row"><span>Total Questions</span><strong>{form.questions.length}</strong></div>
        <div className="summary-row"><span>Total Marks</span><strong>{totalMarks}</strong></div>
        <div className="summary-row"><span>Duration</span><strong>{Number(form.duration) || 0} min</strong></div>
        <div className="summary-row"><span>Opens</span><strong>{form.examDate ? formatDateTime(form.examDate) : "—"}</strong></div>
        <div className="summary-row"><span>Closes</span><strong>{form.closeDate ? formatDateTime(form.closeDate) : "—"}</strong></div>
        <Button type="button" color="primary" className="w-100 mt-3" disabled={busy} onClick={submit(true)}>{busy ? "Saving..." : "Publish Exam"}</Button>
        <Button type="submit" color="light" className="w-100 mt-2" disabled={busy}>Save as Draft</Button>
        <p className="small text-muted mt-3 mb-0">Draft exams are hidden from students. Published exams can be started only between the opening and closing times.</p>
      </div>
    </aside>
  </Form>;
}
