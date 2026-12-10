// All browser-side checks. The server repeats the same checks (the browser alone is never trusted).
// Patterns shared by the login and register checks
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NAME = /^[\p{L}][\p{L} .'-]*$/u;
const STUDENT_ID = /^\d{2}[A-Za-z]\d{5}$/;

// Letter grade for a percentage: A >= 90, B >= 80, C >= 70, D >= 60, otherwise F
export function calculateGrade(percentage) {
  if (percentage >= 90) return "A";
  if (percentage >= 80) return "B";
  if (percentage >= 70) return "C";
  if (percentage >= 60) return "D";
  return "F";
}

// Login form: email and password are required and the email must look valid
export function validateLogin({ email = "", password = "" }) {
  const errors = {};
  if (!email.trim()) errors.email = "Email is required";
  else if (!EMAIL.test(email.trim())) errors.email = "Enter a valid email address";
  if (!password) errors.password = "Password is required";
  return errors;
}

// Register form: name letters only, valid email, strong password, student ID for students
export function validateRegister({ name = "", email = "", password = "", role = "student", studentId = "" }) {
  const errors = {};
  if (!name.trim()) errors.name = "Full name is required";
  else if (name.trim().length < 2) errors.name = "Name must contain at least 2 characters";
  else if (!NAME.test(name.trim())) errors.name = "Name must contain letters only";
  if (!email.trim()) errors.email = "Email is required";
  else if (!EMAIL.test(email.trim())) errors.email = "Enter a valid email address";
  if (!password) errors.password = "Password is required";
  else if (password.length < 8) errors.password = "Password must contain at least 8 characters";
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) errors.password = "Password must contain a letter and a number";
  if (!["student", "instructor"].includes(role)) errors.role = "Choose a valid role";
  if (role === "student") {
    if (!studentId.trim()) errors.studentId = "Student ID is required";
    else if (!STUDENT_ID.test(studentId.trim())) errors.studentId = "Student ID must look like 26S21119";
  }
  return errors;
}

// Options of the Examination Type drop-down: [value, label]
export const EXAM_TYPES = [["mcq", "MCQ only"], ["written", "Written only"], ["mixed", "Mixed (MCQ + Written)"]];
// Options of the Subject drop-down
export const SUBJECTS = ["Computer Science", "Software Engineering", "Full Stack", "Database", "Networking", "Cyber Security", "Information Systems", "Mathematics", "Physics", "English"];
// Maximum number of questions of one type in a single exam
export const MAX_PER_TYPE = 50;

// Returns a flat errors object. Keys: title, subject, examType, mcqCount, writtenCount, examDate,
// closeDate, duration, and q{i}.text / q{i}.options / q{i}.correctAnswer / q{i}.points / q{i}.sampleAnswer
export function validateExam(exam, { originalExamDate = null, now = Date.now() } = {}) {
  const e = {};
  if (!exam.title?.trim()) e.title = "Exam title is required";
  else if (exam.title.trim().length < 3) e.title = "Title must contain at least 3 characters";
  else if (exam.title.length > 120) e.title = "Title must be 120 characters or fewer";
  if (!exam.subject?.trim()) e.subject = "Choose a subject";
  if ((exam.description || "").length > 1000) e.description = "Instructions must be 1000 characters or fewer";
  if (!["mcq", "written", "mixed"].includes(exam.examType)) e.examType = "Choose an examination type";

  // Question counts: required only for the types that use them
  const mcq = Number(exam.mcqCount), wr = Number(exam.writtenCount);
  const needMcq = exam.examType === "mcq" || exam.examType === "mixed";
  const needWr = exam.examType === "written" || exam.examType === "mixed";
  if (needMcq && (!Number.isInteger(mcq) || mcq < 1 || mcq > MAX_PER_TYPE)) e.mcqCount = `Enter 1 to ${MAX_PER_TYPE} MCQ questions`;
  if (needWr && (!Number.isInteger(wr) || wr < 1 || wr > MAX_PER_TYPE)) e.writtenCount = `Enter 1 to ${MAX_PER_TYPE} written questions`;

  // Location rule (optional): a venue name, valid coordinates and a radius of 20 to 5000 meters
  if (exam.locationRequired) {
    if (!exam.venueName?.trim()) e.venueName = "Venue name is required";
    else if (exam.venueName.trim().length < 2 || exam.venueName.length > 80) e.venueName = "Venue name must be 2 to 80 characters";
    const lat = Number(exam.venueLatitude), lng = Number(exam.venueLongitude), radius = Number(exam.venueRadius);
    if (exam.venueLatitude === "" || exam.venueLatitude === undefined || !Number.isFinite(lat) || lat < -90 || lat > 90) e.venueLatitude = "Latitude must be between -90 and 90";
    if (exam.venueLongitude === "" || exam.venueLongitude === undefined || !Number.isFinite(lng) || lng < -180 || lng > 180) e.venueLongitude = "Longitude must be between -180 and 180";
    if (exam.venueRadius === "" || exam.venueRadius === undefined || !Number.isInteger(radius) || radius < 20 || radius > 5000) e.venueRadius = "Radius: a whole number from 20 to 5000 meters";
  }

  // Duration must be a whole number of minutes between 5 and 300
  const duration = Number(exam.duration);
  if (exam.duration === "" || exam.duration === undefined || !Number.isInteger(duration) || duration < 5 || duration > 300) e.duration = "Duration must be a whole number from 5 to 300 minutes";

  // Dates: opening in the future (unless unchanged while editing), closing after opening and long enough for the duration
  const open = new Date(exam.examDate).getTime(), close = new Date(exam.closeDate).getTime();
  if (!exam.examDate || Number.isNaN(open)) e.examDate = "Opening date and time are required";
  else if (!(originalExamDate && open === new Date(originalExamDate).getTime()) && open < now - 60000) e.examDate = "Opening time must be in the future";
  if (!exam.closeDate || Number.isNaN(close)) e.closeDate = "Closing date and time are required";
  else if (!e.examDate && close <= open) e.closeDate = "Closing time must be after the opening time";
  else if (!e.examDate && !e.duration && (close - open) / 60000 < duration) e.closeDate = "The window must be at least as long as the duration";

  // Check every question: text, marks, then MCQ options / correct answer or the written model answer
  (exam.questions || []).forEach((q, i) => {
    if (!q.text?.trim()) e[`q${i}.text`] = "Question text is required";
    else if (q.text.trim().length < 5) e[`q${i}.text`] = "Question text must contain at least 5 characters";
    const points = Number(q.points);
    if (q.points === "" || !Number.isInteger(points) || points < 1 || points > 100) e[`q${i}.points`] = "Marks: whole number 1 to 100";
    if (q.type === "mcq") {
      const opts = (q.options || []).map(o => (o || "").trim());
      if (opts.some(o => !o)) e[`q${i}.options`] = "Complete all four options";
      else if (new Set(opts.map(o => o.toLowerCase())).size !== opts.length) e[`q${i}.options`] = "Options must be different";
      if (q.correctAnswer === "" || q.correctAnswer === null || q.correctAnswer === undefined) e[`q${i}.correctAnswer`] = "Select the correct answer";
    } else if (!q.sampleAnswer?.trim() || q.sampleAnswer.trim().length < 3) e[`q${i}.sampleAnswer`] = "Add a model answer (at least 3 characters)";
  });
  return e;
}

// Checks the marks the instructor awards to a written answer
export function validateMark(value, max) {
  if (value === undefined || value === "") return "Enter the awarded marks";
  const n = Number(value);
  if (!Number.isFinite(n)) return "Marks must be a number";
  if (n < 0) return "Marks cannot be negative";
  if (n > max) return `Maximum is ${max} marks`;
  return "";
}
