import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./authSlice";
import examReducer from "./examSlice";
import resultReducer from "./resultSlice";

// The single Redux store: one slice for the session, one for exams and one for results
export const store = configureStore({
  reducer: { auth: authReducer, exams: examReducer, results: resultReducer }
});
