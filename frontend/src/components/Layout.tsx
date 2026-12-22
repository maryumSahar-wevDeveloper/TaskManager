import { ClipboardList, LayoutDashboard, LogOut, Shield, CheckSquare } from "lucide-react";
import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function Layout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState("");
  async function logout() {
    setLogoutError("");
    try {
      await signOut();
      navigate("/login");
    } catch {
      setLogoutError("Could not safely sign out. Check your connection and try again.");
    }
  }
  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="/"><span className="brand-mark"><CheckSquare size={20} /></span><span>taskflow<span className="brand-period">.</span></span></a>
      <div className="nav-caption">WORKSPACE</div>
      <nav className="side-nav">
        <NavLink to="/" end><LayoutDashboard size={18} /> Dashboard</NavLink>
        <NavLink to="/tasks"><ClipboardList size={18} /> My tasks</NavLink>
        {user?.role === "admin" && <NavLink to="/admin"><Shield size={18} /> Admin panel</NavLink>}
      </nav>
      <div className="sidebar-bottom">
        <div className="user-chip"><div className="avatar">{user?.name.slice(0, 1).toUpperCase()}</div><div className="user-copy"><strong>{user?.name}</strong><span>{user?.role === "admin" ? "Administrator" : "Personal workspace"}</span></div></div>
        {logoutError && <p role="alert" className="error-text">{logoutError}</p>}
        <button className="logout-button" onClick={logout}><LogOut size={17} /> Sign out</button>
      </div>
    </aside>
    <main className="main-content"><Outlet /></main>
  </div>;
}
