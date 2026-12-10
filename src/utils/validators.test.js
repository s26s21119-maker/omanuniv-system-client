// Unit tests for the browser-side validation (login, register, exam form, marks) and the grade letters.
import { describe, it, expect } from "vitest";
import { validateLogin, validateRegister, validateExam, validateMark, calculateGrade } from "./validators";

const NOW = new Date("2026-12-05T10:00:00Z").getTime();
const mcq = i => ({ type: "mcq", text: `Question number ${i}`, options: ["a1", "b2", "c3", "d4"], correctAnswer: 0, points: 2 });
const written = i => ({ type: "written", text: `Written question ${i}`, options: [], sampleAnswer: "model", points: 5 });
const validExam = () => ({
  title: "Web Quiz", subject: "Full Stack", examType: "mixed", mcqCount: 2, writtenCount: 1,
  examDate: "2026-12-10T09:00", closeDate: "2026-12-12T09:00", duration: 30,
  questions: [mcq(1), mcq(2), written(3)]
});

describe("login and register validation", () => {
  it("reports all missing login fields at once", () => {
    expect(validateLogin({})).toEqual({ email: "Email is required", password: "Password is required" });
  });
  it("rejects an invalid email format", () => {
    expect(validateLogin({ email: "abc", password: "x" }).email).toBe("Enter a valid email address");
  });
  it("accepts valid login data", () => {
    expect(validateLogin({ email: "a@b.om", password: "secret" })).toEqual({});
  });
  it("requires a password with a letter and a number", () => {
    expect(validateRegister({ name: "Ali", email: "a@b.om", password: "abcdefgh", studentId: "26S21101" }).password).toContain("letter and a number");
  });
  it("requires a valid student ID for students only", () => {
    expect(validateRegister({ name: "Ali", email: "a@b.om", password: "abc12345", studentId: "" }).studentId).toBe("Student ID is required");
    expect(validateRegister({ name: "Ali", email: "a@b.om", password: "abc12345", studentId: "26-S!" }).studentId).toContain("26S21119");
    expect(validateRegister({ name: "Dr Ali", email: "a@b.om", password: "abc12345", role: "instructor" })).toEqual({});
  });
  it("rejects names containing digits", () => {
    expect(validateRegister({ name: "Ali123", email: "a@b.om", password: "abc12345", studentId: "26S21101" }).name).toBe("Name must contain letters only");
  });
});

describe("exam validation", () => {
  it("accepts a complete valid mixed exam", () => expect(validateExam(validExam(), { now: NOW })).toEqual({}));
  it("requires title, subject and duration", () => {
    const e = validateExam({ ...validExam(), title: " ", subject: "", duration: "" }, { now: NOW });
    expect(e.title).toBeTruthy(); expect(e.subject).toBeTruthy(); expect(e.duration).toBeTruthy();
  });
  it("refuses an opening time in the past", () => {
    expect(validateExam({ ...validExam(), examDate: "2026-12-01T09:00" }, { now: NOW }).examDate).toContain("future");
  });
  it("allows an unchanged past opening time when editing", () => {
    const exam = { ...validExam(), examDate: "2026-12-01T09:00" };
    expect(validateExam(exam, { now: NOW, originalExamDate: new Date("2026-12-01T09:00").toISOString() }).examDate).toBeUndefined();
  });
  it("requires the closing time to be after opening and long enough", () => {
    expect(validateExam({ ...validExam(), closeDate: "2026-12-10T08:00" }, { now: NOW }).closeDate).toContain("after");
    expect(validateExam({ ...validExam(), closeDate: "2026-12-10T09:10" }, { now: NOW }).closeDate).toContain("at least as long");
  });
  it("validates the number of questions per type", () => {
    expect(validateExam({ ...validExam(), mcqCount: 0 }, { now: NOW }).mcqCount).toBeTruthy();
    expect(validateExam({ ...validExam(), examType: "written", mcqCount: 0, writtenCount: 51 }, { now: NOW }).writtenCount).toBeTruthy();
  });
  it("checks every MCQ and written question", () => {
    const exam = validExam();
    exam.questions[0] = { ...mcq(1), options: ["same", "same", "x", "y"], correctAnswer: "" };
    exam.questions[2] = { ...written(3), sampleAnswer: "" };
    const e = validateExam(exam, { now: NOW });
    expect(e["q0.options"]).toBe("Options must be different");
    expect(e["q0.correctAnswer"]).toBeTruthy();
    expect(e["q2.sampleAnswer"]).toBeTruthy();
  });
});

describe("exam location rule", () => {
  const withVenue = extra => ({ ...validExam(), locationRequired: true, venueName: "Lab 3", venueLatitude: "23.588", venueLongitude: "58.3829", venueRadius: "300", ...extra });
  it("does not ask for a venue when the rule is off", () => {
    expect(validateExam(validExam(), { now: NOW })).toEqual({});
  });
  it("requires venue name, coordinates and radius when the rule is on", () => {
    const e = validateExam({ ...validExam(), locationRequired: true, venueName: "", venueLatitude: "", venueLongitude: "", venueRadius: "" }, { now: NOW });
    expect(e.venueName).toBeTruthy(); expect(e.venueLatitude).toBeTruthy(); expect(e.venueLongitude).toBeTruthy(); expect(e.venueRadius).toBeTruthy();
  });
  it("accepts a complete venue", () => {
    expect(validateExam(withVenue(), { now: NOW })).toEqual({});
  });
  it("rejects out-of-range coordinates and a tiny radius", () => {
    const e = validateExam(withVenue({ venueLatitude: "95", venueLongitude: "-200", venueRadius: "5" }), { now: NOW });
    expect(e.venueLatitude).toContain("-90 and 90");
    expect(e.venueLongitude).toContain("-180 and 180");
    expect(e.venueRadius).toContain("20 to 5000");
  });
});

describe("grading helpers", () => {
  it("returns the right letter for each percentage", () => {
    expect([95, 85, 75, 65, 50].map(calculateGrade)).toEqual(["A", "B", "C", "D", "F"]);
  });
  it("validates marks for written answers", () => {
    expect(validateMark("", 5)).toBeTruthy();
    expect(validateMark("6", 5)).toBe("Maximum is 5 marks");
    expect(validateMark("-1", 5)).toBeTruthy();
    expect(validateMark("3", 5)).toBe("");
  });
});
