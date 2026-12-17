import { FormEvent, useState } from "react";
import { X } from "lucide-react";
import { Task } from "../types";

export interface TaskValues { title: string; description: string; status: string; priority: string; dueDate: string }

export function TaskModal({ task, onClose, onSave }: {
  task: Task | null;
  onClose: () => void;
  onSave: (values: TaskValues) => Promise<void>;
}) {
  const [values, setValues] = useState<TaskValues>({
    title: task?.title || "", description: task?.description || "", status: task?.status || "Pending",
    priority: task?.priority || "Medium", dueDate: task?.dueDate?.slice(0, 10) || ""
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true); setError("");
    try { await onSave(values); onClose(); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not save task"); }
    finally { setSaving(false); }
  }
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="task-modal-title">
      <div className="modal-header"><div><span className="eyebrow">{task ? "MAKE AN UPDATE" : "NEW TASK"}</span><h2 id="task-modal-title">{task ? "Edit task" : "Create a task"}</h2></div><button className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={19} /></button></div>
      <form onSubmit={submit} className="form-stack">
        <label>Task title<input required maxLength={120} autoFocus placeholder="What needs to get done?" value={values.title} onChange={(e) => setValues({ ...values, title: e.target.value })} /></label>
        <label>Description<textarea rows={3} maxLength={2000} placeholder="Add a few details…" value={values.description} onChange={(e) => setValues({ ...values, description: e.target.value })} /></label>
        <div className="form-row">
          <label>Status<select value={values.status} onChange={(e) => setValues({ ...values, status: e.target.value })}><option>Pending</option><option>In Progress</option><option>Completed</option></select></label>
          <label>Priority<select value={values.priority} onChange={(e) => setValues({ ...values, priority: e.target.value })}><option>Low</option><option>Medium</option><option>High</option></select></label>
        </div>
        <label>Due date<input type="date" value={values.dueDate} onChange={(e) => setValues({ ...values, dueDate: e.target.value })} /></label>
        {error && <p className="error-text">{error}</p>}
        <div className="modal-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? "Saving…" : task ? "Save changes" : "Create task"}</button></div>
      </form>
    </section>
  </div>;
}
