import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Alert, Button } from "reactstrap";
import { Link } from "react-router-dom";
import StatCard from "../components/StatCard";
import { fetchExams } from "../redux/examSlice";
import { fetchResults } from "../redux/resultSlice";
import axiosClient from "../services/axiosClient";
import { formatDate } from "../utils/dates";
import { distanceMeters, formatMeters, getCurrentPosition, mapLink } from "../utils/geo";

export default function StudentDashboard() {
  const dispatch = useDispatch();
  const user = useSelector(s => s.auth.user);
  const exams = useSelector(s => s.exams.items);
  const results = useSelector(s => s.results.items);
  const [position, setPosition] = useState(null);     // the student's position after pressing the button
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState({ text: "", color: "info" });
  useEffect(() => { dispatch(fetchExams()); dispatch(fetchResults()); }, [dispatch]);

  // Dashboard numbers: graded results, exams open now and exams opening later
  const graded = results.filter(r => r.status === "graded");
  const open = exams.filter(e => e.availability === "open" && !e.completed);
  const upcoming = exams.filter(e => e.availability === "upcoming");

  // Exams that must be taken at a venue, with the distance from the student once the position is known
  const venueExams = useMemo(() => exams
    .filter(e => e.locationRequired && !e.completed && e.availability !== "closed")
    .map(e => ({ ...e, distance: position ? distanceMeters(position.latitude, position.longitude, e.venueLatitude, e.venueLongitude) : null }))
    .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity)), [exams, position]);

  // Location service: read the browser position, save it on the server, then show the distance to every exam venue
  const findVenues = async () => {
    setLocating(true); setLocationMessage({ text: "Waiting for location permission...", color: "info" });
    try {
      const pos = await getCurrentPosition();
      await axiosClient.post("/location", { latitude: pos.latitude, longitude: pos.longitude, accuracy: pos.accuracy });
      setPosition(pos);
      setLocationMessage({ text: `Location saved (accuracy about ${Math.round(pos.accuracy)} m).`, color: "success" });
    } catch (err) {
      setLocationMessage({ text: err.response?.data?.message || err.message || "Your location could not be saved.", color: "warning" });
    } finally { setLocating(false); }
  };

  return <>
    <div className="welcome-banner">
      <div>
        <span className="eyebrow">STUDENT PORTAL / DASHBOARD</span>
        <h1>Assalamu Alaikum, {user?.name?.split(" ")[0]}!</h1>
        <p>Here is your examination activity at a glance.</p>
      </div>
      <Button color="light" tag={Link} to="/student/exams">Browse Exams →</Button>
    </div>
    <div className="stats-grid">
      <StatCard label="OPEN NOW" value={open.length} note="Ready to start" icon="▣" />
      <StatCard label="UPCOMING" value={upcoming.length} note="Opening soon" icon="◷" />
      <StatCard label="COMPLETED" value={results.length} note="Your submissions" icon="✓" />
      <StatCard label="AVERAGE SCORE" value={graded.length ? `${(graded.reduce((a, r) => a + r.percentage, 0) / graded.length).toFixed(1)}%` : "—"} note="Graded results" icon="↗" />
    </div>
    <div className="content-grid">
      <section className="white-panel">
        <div className="panel-heading"><div><h4>Available Examinations</h4><p>Start an exam while it is open</p></div><Link to="/student/exams">View all</Link></div>
        {exams.slice(0, 4).map(e => <div className="exam-row" key={e._id}>
          <div className="subject-icon">EX</div>
          <div className="flex-grow-1"><strong>{e.title}</strong><div className="small text-muted">{e.subject} · {e.duration} min · {e.questionCount} questions</div></div>
          <span className={`status-pill ${e.completed ? "done" : e.availability}`}>{e.completed ? "Completed" : e.availability === "open" ? "Open" : e.availability === "upcoming" ? "Upcoming" : "Closed"}</span>
        </div>)}
        {!exams.length && <p className="text-muted mb-0">No published exams at the moment.</p>}
      </section>
      <section className="white-panel">
        <div className="panel-heading"><div><h4>Recent Results</h4><p>Your latest performance</p></div><Link to="/student/results">View all</Link></div>
        {results.slice(0, 4).map(r => <div className="result-row" key={r._id}>
          <div><strong>{r.exam?.title || "Examination"}</strong><div className="small text-muted">{formatDate(r.submittedAt)}</div></div>
          <div className="text-end">{r.status === "pending" ? <strong>Pending</strong> : <strong>{r.percentage}%</strong>}<div className="small text-muted">{r.status === "pending" ? "Awaiting marking" : `Grade ${r.grade}`}</div></div>
        </div>)}
        {!results.length && <p className="text-muted mb-0">Your results will appear here.</p>}
      </section>
    </div>

    {/* Location-based service: distance to the venues of the exams that must be taken on site */}
    <section className="white-panel mt-3">
      <div className="panel-heading">
        <div><h4>Exam venues near you</h4><p>Some exams can only be started at their venue. Check how far you are.</p></div>
        <Button color="outline-primary" disabled={locating} onClick={findVenues}>{locating ? "Locating..." : "Find venues near me"}</Button>
      </div>
      {locationMessage.text && <Alert fade={false} color={locationMessage.color} className="py-2">{locationMessage.text}</Alert>}
      {venueExams.map(e => {
        const inRange = e.distance !== null && e.distance <= e.venueRadius;
        return <div className="venue-card" key={e._id}>
          <div>
            <strong>{e.title}</strong>
            <div className="small text-muted">📍 {e.venueName} · allowed distance {e.venueRadius} m · <a href={mapLink(e.venueLatitude, e.venueLongitude)} target="_blank" rel="noreferrer">Open map</a></div>
          </div>
          {e.distance === null
            ? <span className="status-pill draft">Distance unknown</span>
            : <span className={`status-pill ${inRange ? "published" : "closed"}`}>{inRange ? `In range · ${formatMeters(e.distance)}` : `${formatMeters(e.distance)} away`}</span>}
        </div>;
      })}
      {!venueExams.length && <p className="text-muted mb-0">None of your current exams requires a venue.</p>}
    </section>
  </>;
}
