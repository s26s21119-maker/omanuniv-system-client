import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axiosClient from "../services/axiosClient";
import { logout } from "./authSlice";

// Pulls the server message out of an Axios error, or uses a default text
const message = (err, fallback) => err.response?.data?.message || fallback;

// Loads the exam list (students get published exams, instructors get their own)
export const fetchExams = createAsyncThunk("exams/fetch", async (_, { rejectWithValue }) => {
  try { return (await axiosClient.get("/exams")).data; } catch (err) { return rejectWithValue(message(err, "Could not load exams")); }
});
// Instructor only: loads the complete exam (with answers) for editing
export const fetchExam = createAsyncThunk("exams/fetchOne", async (id, { rejectWithValue }) => {
  try { return (await axiosClient.get(`/exams/${id}`)).data; } catch (err) { return rejectWithValue(message(err, "Could not load exam")); }
});
// Creates a new exam, or updates it when an id is given
export const saveExam = createAsyncThunk("exams/save", async ({ id, ...data }, { rejectWithValue }) => {
  try { return (await (id ? axiosClient.put(`/exams/${id}`, data) : axiosClient.post("/exams", data))).data; } catch (err) { return rejectWithValue(message(err, "Could not save exam")); }
});
// Deletes an exam (and its results) - instructor only
export const removeExam = createAsyncThunk("exams/remove", async (id, { rejectWithValue }) => {
  try { await axiosClient.delete(`/exams/${id}`); return id; } catch (err) { return rejectWithValue(message(err, "Could not delete exam")); }
});
// Student: starts the exam (the server records the start time and calculates the end time)
// For location-based exams the student's position is sent so the server can check the distance to the venue
export const startExam = createAsyncThunk("exams/start", async ({ id, location }, { rejectWithValue }) => {
  try {
    const { data } = await axiosClient.post(`/exams/${id}/start`, location ? { location } : {});
    return { ...data, clockOffset: new Date(data.serverNow).getTime() - Date.now() };
  } catch (err) { return rejectWithValue(message(err, "Could not start the exam")); }
});

// State shape: items = list, current = exam being edited, attempt = exam being taken
const initialState = { items: [], current: null, attempt: null, status: "idle", error: null };
const slice = createSlice({
  // Reducers: clearCurrent empties the edited exam and the running attempt
  name: "exams", initialState,
  reducers: { clearCurrent(state) { state.current = null; state.attempt = null; } },
  extraReducers: builder => {
    // Loading states of the exam list
    builder.addCase(fetchExams.pending, s => { s.status = "loading"; s.error = null; });
    builder.addCase(fetchExams.fulfilled, (s, a) => { s.status = "succeeded"; s.items = a.payload; });
    builder.addCase(fetchExams.rejected, (s, a) => { s.status = "failed"; s.error = a.payload; });
    builder.addCase(fetchExam.fulfilled, (s, a) => { s.current = a.payload; });
    builder.addCase(startExam.fulfilled, (s, a) => { s.attempt = a.payload; });
    // Insert a newly created exam, or replace the updated one
    builder.addCase(saveExam.fulfilled, (s, a) => {
      const i = s.items.findIndex(x => x._id === a.payload._id);
      if (i >= 0) s.items[i] = a.payload; else s.items.push(a.payload);
    });
    // Remove the deleted exam from the list
    builder.addCase(removeExam.fulfilled, (s, a) => { s.items = s.items.filter(x => x._id !== a.payload); });
    // Forget everything when the user signs out
    builder.addCase(logout, () => initialState);
  }
});
export const { clearCurrent } = slice.actions;
export default slice.reducer;
