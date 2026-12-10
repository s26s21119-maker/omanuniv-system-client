import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Alert, Button, Form, FormFeedback, FormGroup, Input, Label } from "reactstrap";
import { registerUser } from "../redux/authSlice";
import { validateRegister } from "../utils/validators";

// Registration page: checks every field in the browser before calling the server
export default function Register() {
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "student", studentId: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const dispatch = useDispatch(), navigate = useNavigate();
  const { error, status } = useSelector(s => s.auth);
  // Returns an onChange handler for one form field
  const set = key => e => setForm({ ...form, [key]: e.target.value });
  const submit = async e => {
    e.preventDefault();
    const errs = validateRegister(form);
    setFieldErrors(errs);
    if (Object.keys(errs).length) return;
    try {
      const data = await dispatch(registerUser({ ...form, studentId: form.role === "student" ? form.studentId.trim() : undefined })).unwrap();
      navigate(data.user.role === "instructor" ? "/instructor" : "/student");
    } catch {}
  };
  return <div className="auth-page">
    <div className="auth-visual"><div className="auth-logo">OU <span>OmanUniv</span></div><div><h1>Your academic<br />journey, organized.</h1><p>One place for exams and results.</p></div><small>OmanUniv Examination Portal</small></div>
    <div className="auth-form-wrap"><div className="auth-form"><div className="brand-mark mb-3">OU</div><h2>Create Account</h2><p className="text-muted mb-4">Join the examination portal</p>
      {error && <Alert fade={false} color="danger">{error}</Alert>}
      <Form onSubmit={submit} noValidate>
        <FormGroup><Label for="reg-name">Full Name</Label><Input id="reg-name" invalid={!!fieldErrors.name} value={form.name} onChange={set("name")} /><FormFeedback>{fieldErrors.name}</FormFeedback></FormGroup>
        <FormGroup><Label for="reg-email">Email</Label><Input id="reg-email" type="email" invalid={!!fieldErrors.email} value={form.email} onChange={set("email")} /><FormFeedback>{fieldErrors.email}</FormFeedback></FormGroup>
        <FormGroup><Label for="reg-password">Password (8+ characters, letters and numbers)</Label><Input id="reg-password" type="password" invalid={!!fieldErrors.password} value={form.password} onChange={set("password")} /><FormFeedback>{fieldErrors.password}</FormFeedback></FormGroup>
        <FormGroup tag="fieldset"><Label className="d-block">Role</Label>
          <FormGroup check inline><Input id="role-student" type="radio" name="role" value="student" checked={form.role === "student"} onChange={set("role")} /><Label check for="role-student">Student</Label></FormGroup>
          <FormGroup check inline><Input id="role-instructor" type="radio" name="role" value="instructor" checked={form.role === "instructor"} onChange={set("role")} /><Label check for="role-instructor">Instructor</Label></FormGroup>
        </FormGroup>
        {form.role === "student" && <FormGroup><Label for="reg-sid">Student ID</Label><Input id="reg-sid" placeholder="e.g. 26S21119" maxLength={8} invalid={!!fieldErrors.studentId} value={form.studentId} onChange={e => setForm({ ...form, studentId: e.target.value.toUpperCase() })} /><FormFeedback>{fieldErrors.studentId}</FormFeedback></FormGroup>}
        <Button color="primary" block className="w-100" disabled={status === "loading"}>Register</Button>
      </Form>
      <p className="text-center mt-4">Already registered? <Link to="/login">Sign in</Link></p>
    </div></div>
  </div>;
}
