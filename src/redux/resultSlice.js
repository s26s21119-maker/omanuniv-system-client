import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axiosClient from "../services/axiosClient";
import { logout } from "./authSlice";

// Loads results: an instructor gets every student's results, a student gets only their own
export const fetchResults = createAsyncThunk("results/fetch", async (_, { getState, rejectWithValue }) => {
  try {
    const path = getState().auth.user?.role === "instructor" ? "/results" : "/results/my";
    return (await axiosClient.get(path)).data;
  } catch (err) { return rejectWithValue(err.response?.data?.message || "Could not load results"); }
});

// Student submits the answers of an exam; the server calculates the score
export const submitExam = createAsyncThunk("results/submit", async ({ examId, answers }, { rejectWithValue }) => {
  try { return (await axiosClient.post(`/results/submit/${examId}`, { answers })).data; }
  catch (err) { return rejectWithValue(err.response?.data?.message || "Could not submit exam"); }
});

const initialState = { items: [], latest: null, status: "idle", error: null };

const slice = createSlice({
  name: "results",
  initialState,
  reducers: { clearLatest(s) { s.latest = null; } },
  extraReducers: builder => {
    builder.addCase(fetchResults.pending, s => { s.status = "loading"; s.error = null; });
    builder.addCase(fetchResults.fulfilled, (s, a) => { s.status = "succeeded"; s.items = a.payload; });
    builder.addCase(fetchResults.rejected, (s, a) => { s.status = "failed"; s.error = a.payload; });
    // A new submission is added at the top of the list
    builder.addCase(submitExam.fulfilled, (s, a) => { s.latest = a.payload; s.items.unshift(a.payload); });
    builder.addCase(submitExam.rejected, (s, a) => { s.error = a.payload; });
    // Forget everything when the user signs out
    builder.addCase(logout, () => initialState);
  }
});

export const { clearLatest } = slice.actions;
export default slice.reducer;
