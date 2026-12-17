import { useEffect, useState } from "react";
import { Shield, Users, ClipboardList, Trash2 } from "lucide-react";
import { api } from "../services/api";
import { Task, User } from "../types";

export function AdminPage({ reloadTasks }: { reloadTasks: () => Promise<void> }) {
  const [users, setUsers] = useState<User[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    Promise.all([api<{ users: User[] }>("/admin/users"), api<{ tasks: Task[] }>("/admin/tasks")])
      .then(([userData, taskData]) => { setUsers(userData.users); setTasks(taskData.tasks); })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load admin data"));
  }, []);
  async function remove(id: string) {
    if (!window.confirm("Delete this task permanently?")) return;
    try { await api(`/tasks/${id}`, { method: "DELETE" }); await reloadTasks(); setTasks((current) => current.filter((task) => task._id !== id)); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not delete task"); }
  }
  return <div className="page-wrap">
    <header className="topbar"><div><span className="eyebrow">WORKSPACE SETTINGS</span><h1>Admin panel</h1><p className="page-subtitle">A quick overview of users and tasks across your workspace.</p></div><span className="admin-badge"><Shield size={15} /> Admin view</span></header>
    {error && <div className="alert-error">{error}</div>}
    <section className="admin-summary"><article><div className="stat-icon violet"><Users size={19} /></div><div><span>Registered users</span><strong>{users.length}</strong></div></article><article><div className="stat-icon blue"><ClipboardList size={19} /></div><div><span>All tasks</span><strong>{tasks.length}</strong></div></article></section>
    <section className="admin-section"><div className="section-heading"><div><span className="eyebrow">PEOPLE</span><h2>Registered users</h2></div></div><div className="table-card"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th></tr></thead><tbody>{users.map((user) => <tr key={user.id}><td><div className="table-person"><div className="avatar">{user.name[0]?.toUpperCase()}</div><strong>{user.name}</strong></div></td><td>{user.email}</td><td><span className={`role-tag ${user.role}`}>{user.role}</span></td><td>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"}</td></tr>)}</tbody></table>{!users.length && <p className="table-empty">No registered users yet.</p>}</div></section>
    <section className="admin-section"><div className="section-heading"><div><span className="eyebrow">WORK IN PROGRESS</span><h2>All tasks</h2></div></div><div className="table-card"><table><thead><tr><th>Task</th><th>Owner</th><th>Status</th><th>Priority</th><th /></tr></thead><tbody>{tasks.map((task) => <tr key={task._id}><td><strong>{task.title}</strong><div className="table-sub">{task.description || "No description"}</div></td><td>{typeof task.createdBy === "string" ? "—" : task.createdBy.name}</td><td><span className={`status-pill status-${task.status.toLowerCase().replace(" ", "-")}`}>{task.status}</span></td><td><span className={`priority-label priority-${task.priority.toLowerCase()}`}>{task.priority}</span></td><td><button className="icon-button danger-icon" aria-label={`Delete ${task.title}`} onClick={() => remove(task._id)}><Trash2 size={16} /></button></td></tr>)}</tbody></table>{!tasks.length && <p className="table-empty">No tasks to show.</p>}</div></section>
  </div>;
}
