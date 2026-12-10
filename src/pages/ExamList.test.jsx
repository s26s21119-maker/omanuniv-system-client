// Test for the student exam list: only exams whose time window is open can be started.
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../redux/authSlice";
import examReducer from "../redux/examSlice";
import resultReducer from "../redux/resultSlice";

const exam = (id, title, availability, extra = {}) => ({ _id: id, title, subject: "Full Stack", description: "", examType: "mcq", examDate: "2026-12-01T09:00:00Z", closeDate: "2027-01-01T09:00:00Z", duration: 30, questionCount: 10, totalMarks: 20, published: true, availability, completed: false, ...extra });
const EXAMS = [exam("1", "Open Quiz", "open"), exam("2", "Future Quiz", "upcoming"), exam("3", "Old Quiz", "closed"), exam("4", "Done Quiz", "open", { completed: true })];

vi.mock("../services/axiosClient", () => ({ default: { get: vi.fn(() => Promise.resolve({ data: EXAMS })), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }));
import ExamList from "./ExamList";

describe("student exam list", () => {
  it("lets students start only exams whose window is open", async () => {
    const store = configureStore({ reducer: { auth: authReducer, exams: examReducer, results: resultReducer } });
    render(<Provider store={store}><MemoryRouter><ExamList /></MemoryRouter></Provider>);
    expect(await screen.findByText("Open Quiz")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Start Exam/ })).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Not open yet" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Closed" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Completed" })).toBeDisabled();
  });
});
