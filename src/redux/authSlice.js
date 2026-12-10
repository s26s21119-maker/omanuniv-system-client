import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import axiosClient from "../services/axiosClient";

// Restore the session saved in the browser so a refresh does not sign the user out
const savedUser = localStorage.getItem("omanuniv_user");
const initialState = {
  user: savedUser ? JSON.parse(savedUser) : null,
  token: localStorage.getItem("omanuniv_token"),
  status: "idle",   // idle | loading | succeeded | failed
  error: null
};

// Sends the login request; on failure the server message becomes the error text
export const loginUser = createAsyncThunk("auth/login", async (payload, { rejectWithValue }) => {
  try { return (await axiosClient.post("/auth/login", payload)).data; }
  catch (err) { return rejectWithValue(err.response?.data?.message || "Login failed"); }
});

// Sends the registration request
export const registerUser = createAsyncThunk("auth/register", async (payload, { rejectWithValue }) => {
  try { return (await axiosClient.post("/auth/register", payload)).data; }
  catch (err) { return rejectWithValue(err.response?.data?.message || "Registration failed"); }
});

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    // Clears the user from Redux (the layout also clears the saved browser data)
    logout(state) {
      state.user = null;
      state.token = null;
      state.status = "idle";
    }
  },
  extraReducers: builder => {
    // Login and register behave the same way, so they share the same three cases
    [loginUser, registerUser].forEach(thunk => {
      builder.addCase(thunk.pending, state => { state.status = "loading"; state.error = null; });
      builder.addCase(thunk.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.user = action.payload.user;
        state.token = action.payload.token;
        // Save the session in the browser
        localStorage.setItem("omanuniv_user", JSON.stringify(action.payload.user));
        localStorage.setItem("omanuniv_token", action.payload.token);
      });
      builder.addCase(thunk.rejected, (state, action) => { state.status = "failed"; state.error = action.payload; });
    });
  }
});

export const { logout } = authSlice.actions;
export default authSlice.reducer;
