import { CalendarDays, Download, FileText, Pencil, X } from "lucide-react";
import { Task } from "../types";

export function TaskDetailsModal({ task, onClose, onEdit }: { task: Task; onClose: () => void; onEdit: () => void }) {
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="task-details-title">
      <div className="modal-header"><div><span className="eyebrow">TASK DETAILS</span><h2 id="task-details-title">{task.title}</h2></div><button className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={19} /></button></div>
      <div className="details-pills"><span className={`status-pill status-${task.status.toLowerCase().replace(" ", "-")}`}>{task.status}</span><span className={`priority-label priority-${task.priority.toLowerCase()}`}><i />{task.priority} priority</span></div>
      <div className="details-section"><span className="eyebrow">DESCRIPTION</span><p>{task.description || "No description added."}</p></div>
      <div className="details-section"><span className="eyebrow">DUE DATE</span><p className="details-date"><CalendarDays size={15} />{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "No due date"}</p></div>
      {task.attachment && <div className="details-attachment"><FileText size={17} /><span>{task.attachment.originalName}<small>{(task.attachment.size / 1024).toFixed(0)} KB</small></span><Download size={15} /></div>}
      <div className="modal-actions"><button className="button button-quiet" onClick={onClose}>Close</button><button className="button button-primary" onClick={onEdit}><Pencil size={15} /> Edit task</button></div>
    </section>
  </div>;
}
