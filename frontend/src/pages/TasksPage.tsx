import { ChangeEvent, useMemo, useState } from "react";
import { CalendarDays, Download, FilePlus2, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { api, attachmentUrl } from "../services/api";
import { Task } from "../types";
import { TaskModal, TaskValues } from "../components/TaskModal";
import { TaskDetailsModal } from "../components/TaskDetailsModal";

export function TasksPage({ tasks, reload }: { tasks: Task[]; reload: () => Promise<void> }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [priority, setPriority] = useState("All priorities");
  const [editing, setEditing] = useState<Task | null | undefined>(undefined);
  const [viewing, setViewing] = useState<Task | null>(null);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState<Task | null>(null);
  const filtered = useMemo(() => tasks.filter((task) =>
    task.title.toLowerCase().includes(search.toLowerCase()) &&
    (status === "All statuses" || task.status === status) &&
    (priority === "All priorities" || task.priority === priority)
  ), [tasks, search, status, priority]);

  async function save(values: TaskValues) {
    const body = JSON.stringify({ ...values, dueDate: values.dueDate ? new Date(`${values.dueDate}T00:00:00.000Z`).toISOString() : "" });
    await api(editing?._id ? `/tasks/${editing._id}` : "/tasks", { method: editing?._id ? "PATCH" : "POST", body });
    await reload();
  }
  async function remove(task: Task) {
    setError("");
    try { await api(`/tasks/${task._id}`, { method: "DELETE" }); await reload(); setConfirming(null); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not delete task"); }
  }
  async function upload(task: Task, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    try {
      const body = new FormData(); body.append("file", file);
      await api(`/tasks/${task._id}/attachment`, { method: "POST", body }); await reload();
    } catch (err) { setError(err instanceof Error ? err.message : "Upload failed"); }
    finally { event.target.value = ""; }
  }
  async function removeAttachment(task: Task) {
    try { await api(`/tasks/${task._id}/attachment`, { method: "DELETE" }); await reload(); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not remove attachment"); }
  }
  return <div className="page-wrap">
    <header className="topbar"><div><span className="eyebrow">MAKE IT HAPPEN</span><h1>My tasks</h1><p className="page-subtitle">{tasks.length} {tasks.length === 1 ? "task" : "tasks"} on your list</p></div><button className="button button-primary" onClick={() => setEditing(null)}><Plus size={17} /> New task</button></header>
    {error && <div className="alert-error">{error}<button onClick={() => setError("")} aria-label="Dismiss"><X size={15} /></button></div>}
    <section className="filter-bar"><label className="search-field"><Search size={17} /><input placeholder="Search tasks…" value={search} onChange={(e) => setSearch(e.target.value)} /></label><select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}><option>All statuses</option><option>Pending</option><option>In Progress</option><option>Completed</option></select><select aria-label="Filter by priority" value={priority} onChange={(e) => setPriority(e.target.value)}><option>All priorities</option><option>Low</option><option>Medium</option><option>High</option></select></section>
    <section className="task-cards">{filtered.length ? filtered.map((task) => <article className="task-card" key={task._id}>
      <div className="task-card-top"><span className={`status-pill status-${task.status.toLowerCase().replace(" ", "-")}`}>{task.status}</span><span className={`priority-label priority-${task.priority.toLowerCase()}`}><i />{task.priority} priority</span></div>
      <button className="task-title-button" onClick={() => setViewing(task)}>{task.title}</button><p>{task.description || "No description added."}</p>
      <div className="task-card-footer"><span className="task-date"><CalendarDays size={15} />{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "No due date"}</span><div className="task-actions">
        {task.attachment ? <><a className="icon-button" href={attachmentUrl(task._id)} onClick={(event) => { event.preventDefault(); fetch(attachmentUrl(task._id), { headers: { Authorization: `Bearer ${localStorage.getItem("taskflow-token")}` } }).then(async (response) => { if (!response.ok) throw new Error("Download failed"); const blob = await response.blob(); const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = task.attachment!.originalName; link.click(); URL.revokeObjectURL(link.href); }).catch((err) => setError(err.message)); }} title={`Download ${task.attachment.originalName}`} aria-label="Download attachment"><Download size={16} /></a><button className="icon-button" onClick={() => removeAttachment(task)} title="Remove attachment" aria-label="Remove attachment"><X size={16} /></button></> : <label className="icon-button upload-button" title="Add attachment"><FilePlus2 size={16} /><input type="file" accept=".pdf,.jpg,.jpeg,.png,.txt" onChange={(e) => upload(task, e)} /></label>}
        <button className="icon-button" onClick={() => setEditing(task)} title="Edit task" aria-label="Edit task"><Pencil size={16} /></button><button className="icon-button danger-icon" onClick={() => setConfirming(task)} title="Delete task" aria-label="Delete task"><Trash2 size={16} /></button>
      </div></div>{task.attachment && <div className="attachment-name"><FilePlus2 size={14} />{task.attachment.originalName}<span>{(task.attachment.size / 1024).toFixed(0)} KB</span></div>}
    </article>) : <div className="empty-state task-empty"><div className="empty-icon"><Search size={23} /></div><h3>{tasks.length ? "No tasks match" : "Nothing on the list yet"}</h3><p>{tasks.length ? "Try changing the filters or search terms." : "Add a task to give your day a little direction."}</p>{!tasks.length && <button className="button button-primary" onClick={() => setEditing(null)}><Plus size={16} /> Create a task</button>}</div>}</section>
    {editing !== undefined && <TaskModal task={editing} onClose={() => setEditing(undefined)} onSave={save} />}
    {viewing && <TaskDetailsModal task={viewing} onClose={() => setViewing(null)} onEdit={() => { setViewing(null); setEditing(viewing); }} />}
    {confirming && <div className="modal-backdrop"><section className="modal-card confirm-card" role="dialog" aria-modal="true"><div className="modal-header"><div><span className="eyebrow">THIS CAN’T BE UNDONE</span><h2>Delete this task?</h2></div></div><p>“{confirming.title}” and its attachment will be permanently removed.</p><div className="modal-actions"><button className="button button-quiet" onClick={() => setConfirming(null)}>Keep task</button><button className="button button-danger" onClick={() => remove(confirming)}>Delete task</button></div></section></div>}
  </div>;
}
