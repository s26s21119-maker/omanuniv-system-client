// Component tests for the exam form: exam type, number of questions, validation messages and saving.
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import ExamForm from "./ExamForm";

const change = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("ExamForm", () => {
  it("starts as an MCQ exam with five question blocks", () => {
    render(<ExamForm onSave={vi.fn()} />);
    expect(screen.getByText("Questions (5)")).toBeInTheDocument();
    expect(screen.getByLabelText(/Number of MCQ/)).toHaveValue(5);
  });

  it("lets the instructor choose how many questions the exam has", () => {
    render(<ExamForm onSave={vi.fn()} />);
    change(/Number of MCQ/, "8");
    expect(screen.getByText("Questions (8)")).toBeInTheDocument();
  });

  it("shows both counts for a mixed exam and builds MCQ and written questions", () => {
    render(<ExamForm onSave={vi.fn()} />);
    change(/Examination Type/, "mixed");
    expect(screen.getByLabelText(/Number of Written/)).toBeInTheDocument();
    change(/Number of MCQ/, "2");
    change(/Number of Written/, "3");
    expect(screen.getByText("Questions (5)")).toBeInTheDocument();
    expect(screen.getAllByText("Written").length).toBeGreaterThanOrEqual(3);
  });

  it("hides the MCQ count for a written-only exam", () => {
    render(<ExamForm onSave={vi.fn()} />);
    change(/Examination Type/, "written");
    expect(screen.queryByLabelText(/Number of MCQ/)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Number of Written/)).toBeInTheDocument();
  });

  it("shows an error under every empty required field and does not save", () => {
    const onSave = vi.fn();
    render(<ExamForm onSave={onSave} />);
    fireEvent.click(screen.getByRole("button", { name: "Publish Exam" }));
    expect(screen.getByText("Exam title is required")).toBeInTheDocument();
    expect(screen.getByText("Choose a subject")).toBeInTheDocument();
    expect(screen.getAllByText("Question text is required").length).toBe(5);
    expect(onSave).not.toHaveBeenCalled();
  });

  it("shows the venue fields only when the location rule is switched on", () => {
    render(<ExamForm onSave={vi.fn()} />);
    expect(screen.queryByLabelText(/Venue name/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(/Students must be at the exam venue/));
    expect(screen.getByLabelText(/Venue name/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Allowed distance/)).toHaveValue(500);
  });

  it("asks for the venue before saving a location exam", () => {
    const onSave = vi.fn();
    render(<ExamForm onSave={onSave} />);
    fireEvent.click(screen.getByLabelText(/Students must be at the exam venue/));
    fireEvent.click(screen.getByRole("button", { name: "Publish Exam" }));
    expect(screen.getByText("Venue name is required")).toBeInTheDocument();
    expect(screen.getByText("Latitude must be between -90 and 90")).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("saves a valid exam with the chosen status", () => {
    const onSave = vi.fn();
    render(<ExamForm onSave={onSave} />);
    change(/Exam Title/, "Web Quiz");
    change(/Subject/, "Full Stack");
    change(/Number of MCQ/, "1");
    change(/Question Text/, "What does HTML stand for?");
    ["Hyper Text Markup Language", "High Tech Modern Language", "Home Tool Markup Language", "Hyperlinks Text Mark Language"].forEach((text, i) => change(new RegExp(`Option ${"ABCD"[i]} `), text));
    change(/Correct Answer/, "0");
    fireEvent.click(screen.getByRole("button", { name: "Publish Exam" }));
    expect(onSave).toHaveBeenCalledTimes(1);
    const payload = onSave.mock.calls[0][0];
    expect(payload.published).toBe(true);
    expect(payload.questions).toHaveLength(1);
    expect(payload.questions[0]).toMatchObject({ type: "mcq", correctAnswer: 0, points: 2 });
    expect(payload.duration).toBe(30);
  });
});
