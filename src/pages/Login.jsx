import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Alert, Button, Form, FormFeedback, FormGroup, Input, Label } from "reactstrap";
import { validateLogin } from "../utils/validators";
import { loginUser } from "../redux/authSlice";

// Login page: checks the fields in the browser, then asks the server to sign the user in.
export default function Login() {
  const [form, setForm] = useState({ email: "", password: "", role: "student" });
  const [fieldErrors, setFieldErrors] = useState({});   // message shown under each invalid field
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, status, error } = useSelector(s => s.auth);

  // Already signed in: go straight to the dashboard
  if (user) return <Navigate to={user.role === "instructor" ? "/instructor" : "/student"} replace />;

  const submit = async e => {
    e.preventDefault();
    const errs = validateLogin(form);
    setFieldErrors(errs);
    if (Object.keys(errs).length) return;   // stop here if the browser checks fail
    try {
      const data = await dispatch(loginUser(form)).unwrap();
      navigate(data.user.role === "instructor" ? "/instructor" : "/student");
    } catch {
      // The server message is already stored in Redux and shown in the alert below
    }
  };

  return <div className="auth-page">
    <div className="auth-visual">
      <div className="auth-logo">OU <span>OmanUniv</span></div>
      <div><h1>Excellence starts<br />with preparation.</h1><p>University Examination & Assessment Portal</p></div>
      <small>Secure assessments · Academic progress · Student success</small>
    </div>
    <div className="auth-form-wrap"><div className="auth-form">
      <div className="brand-mark mb-3">OU</div>
      <h2>Welcome Back</h2>
      <p className="text-muted mb-4">Sign in to your OmanUniv account</p>
      {error && <Alert fade={false} color="danger">{error}</Alert>}
      <Form onSubmit={submit} noValidate>
        {/* Drop-down: the server checks that the account really has this role */}
        <FormGroup>
          <Label for="login-role">Account type</Label>
          <Input id="login-role" type="select" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
            <option value="student">Student</option>
            <option value="instructor">Instructor</option>
          </Input>
        </FormGroup>
        <FormGroup>
          <Label for="login-email">Email Address</Label>
          <Input id="login-email" type="email" invalid={!!fieldErrors.email} value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="name@omanuniv.edu.om" />
          <FormFeedback>{fieldErrors.email}</FormFeedback>
        </FormGroup>
        <FormGroup>
          <Label for="login-password">Password</Label>
          <Input id="login-password" type="password" invalid={!!fieldErrors.password} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="Enter your password" />
          <FormFeedback>{fieldErrors.password}</FormFeedback>
        </FormGroup>
        <Button color="primary" block className="w-100 mt-3" disabled={status === "loading"}>{status === "loading" ? "Signing in..." : "Sign In"}</Button>
      </Form>
      <p className="text-center mt-4 mb-0">New to OmanUniv? <Link to="/register">Create an account</Link></p>
      <div className="demo-note mt-4">Demo: instructor@omanuniv.edu.om / Instructor123!<br />student1@omanuniv.edu.om / Student123!</div>
    </div></div>
  </div>;
}
