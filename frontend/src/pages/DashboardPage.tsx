import { ArrowRight, CheckCircle2, CircleDashed, Clock3, Plus, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { Task, TaskStatus } from "../types";

const icons = [TrendingUp, CircleDashed, Clock3, CheckCircle2];
const colors = ["violet", "amber", "blue", "green"];
export function DashboardPage({ tasks, onCreate }: { tasks: Task[]; onCreate: () => void }) {
  const counts = [tasks.length, tasks.filter((t) => t.status === "Pending").length, tasks.filter((t) => t.status === "In Progress").length, tasks.filter((t) => t.status === "Completed").length];
  const labels = ["Total tasks", "Pending", "In progress", "Completed"];
  const latest = tasks.slice(0, 5);
  return <div className="page-wrap">
    <header className="topbar"><div><span className="eyebrow">YOUR OVERVIEW</span><h1>Dashboard</h1></div><button className="button button-primary" onClick={onCreate}><Plus size={17} /> New task</button></header>
    <section className="welcome-banner"><div className="welcome-copy"><span className="eyebrow">YOUR SPACE, YOUR PACE</span><h2>Small steps add up.</h2><p>Keep your focus on what matters today.</p></div><div className="welcome-mark">✳</div><div className="welcome-stat"><strong>{counts[3]}</strong><span>tasks finished</span></div></section>
    <section className="stats-grid">{counts.map((count, i) => { const Icon = icons[i]; return <article className="stat-card" key={labels[i]}><div className={`stat-icon ${colors[i]}`}><Icon size={19} /></div><div className="stat-meta"><span>{labels[i]}</span><strong>{count}</strong></div><span className={`stat-dot ${colors[i]}`} /></article>; })}</section>
    <section className="section-heading"><div><span className="eyebrow">STAY IN THE FLOW</span><h2>Recently updated</h2></div><Link className="text-link" to="/tasks">View all tasks <ArrowRight size={16} /></Link></section>
    <section className="task-list-card">{latest.length ? latest.map((task) => <TaskLine key={task._id} task={task} />) : <div className="empty-state"><div className="empty-icon"><CheckCircle2 size={24} /></div><h3>A fresh start</h3><p>Your task list is clear. Add your first task and get moving.</p><button className="button button-primary" onClick={onCreate}><Plus size={16} /> Create a task</button></div>}</section>
  </div>;
}

export function TaskLine({ task }: { task: Task }) {
  return <div className="task-line"><span className={`task-check ${task.status === "Completed" ? "is-done" : ""}`}>{task.status === "Completed" && <CheckCircle2 size={16} />}</span><div className="task-line-main"><strong>{task.title}</strong><span>{task.description || "No description"}</span></div><span className={`status-pill status-${task.status.toLowerCase().replace(" ", "-")}`}>{task.status}</span><span className={`priority-label priority-${task.priority.toLowerCase()}`}>{task.priority}</span></div>;
}
