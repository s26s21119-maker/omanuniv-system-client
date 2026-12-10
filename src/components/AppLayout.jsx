import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Button, Navbar, NavbarBrand, Nav, NavItem } from "reactstrap";
import { logout } from "../redux/authSlice";

// Page frame shown after login: dark sidebar with the menu, top bar and the page content.
export default function AppLayout() {
  const user = useSelector(s => s.auth.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const instructor = user?.role === "instructor";

  // Menu items depend on the role: [label, path]
  const links = instructor
    ? [["Dashboard", "/instructor"], ["Create Exam", "/instructor/create"], ["Manage Exams", "/instructor/exams"], ["Student Results", "/instructor/results"]]
    : [["Dashboard", "/student"], ["Available Exams", "/student/exams"], ["My Results", "/student/results"]];

  // Sign out: clear the saved session, reset Redux and go to the login page
  const signOut = () => {
    localStorage.removeItem("omanuniv_user");
    localStorage.removeItem("omanuniv_token");
    dispatch(logout());
    navigate("/login");
  };

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand-mark">OU</div>
      <div className="brand-name">OmanUniv<span>EXAM PORTAL</span></div>
      <div className="side-label">MAIN MENU</div>
      {links.map(([label, path]) => <NavLink key={path} to={path} end className={({ isActive }) => `side-link ${isActive ? "active" : ""}`}>{label}</NavLink>)}
      <div className="side-label mt-4">INFORMATION</div>
      <NavLink to="/developers" className="side-link">Developers</NavLink>
      <div className="sidebar-bottom">
        <div className="user-mini">{user?.name?.slice(0, 1)}</div>
        <div className="small text-white">{user?.name}<div className="text-white-50">{user?.role}</div></div>
      </div>
    </aside>
    <main className="main-area">
      {/* Top navigation bar: user name and sign-out button */}
      <Navbar className="topbar px-4">
        <NavbarBrand className="d-md-none fw-bold">OmanUniv</NavbarBrand>
        <Nav className="ms-auto align-items-center" navbar>
          <NavItem className="me-3 small text-muted">{user?.name}</NavItem>
          <Button color="light" size="sm" onClick={signOut}>Sign out</Button>
        </Nav>
      </Navbar>
      <div className="page-content"><Outlet /></div>
    </main>
  </div>;
}
