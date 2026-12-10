// Tests for the route guard (login / role redirects) and the login form validation messages.
import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { configureStore } from "@reduxjs/toolkit";
import ProtectedRoute from "./ProtectedRoute";
import Login from "../pages/Login";
import authReducer from "../redux/authSlice";
import examReducer from "../redux/examSlice";
import resultReducer from "../redux/resultSlice";

const makeStore = user => configureStore({ reducer: { auth: authReducer, exams: examReducer, results: resultReducer }, preloadedState: { auth: { user, token: null, status: "idle", error: null } } });
const renderAt = (user, path) => render(<Provider store={makeStore(user)}><MemoryRouter initialEntries={[path]}><Routes>
  <Route path="/login" element={<div>Login page</div>} />
  <Route path="/student" element={<div>Student home</div>} />
  <Route path="/instructor" element={<div>Instructor home</div>} />
  <Route element={<ProtectedRoute role="instructor" />}><Route path="/secret" element={<div>Secret</div>} /></Route>
</Routes></MemoryRouter></Provider>);

describe("ProtectedRoute and Login form", () => {
  it("redirects visitors who are not signed in to the login page", () => {
    renderAt(null, "/secret");
    expect(screen.getByText("Login page")).toBeInTheDocument();
  });
  it("sends a student away from an instructor-only page", () => {
    renderAt({ role: "student", name: "Ali" }, "/secret");
    expect(screen.getByText("Student home")).toBeInTheDocument();
  });
  it("lets an instructor open the instructor-only page", () => {
    renderAt({ role: "instructor", name: "Dr" }, "/secret");
    expect(screen.getByText("Secret")).toBeInTheDocument();
  });
  it("shows a message under each empty login field", async () => {
    render(<Provider store={makeStore(null)}><MemoryRouter><Login /></MemoryRouter></Provider>);
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));
    expect(await screen.findByText("Email is required")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();
  });
});
