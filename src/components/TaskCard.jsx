import { CalendarDays, MoreHorizontal } from 'lucide-react';

const statusClass = status => status.toLowerCase().replaceAll(' ', '-');
const initials = assignee => assignee.trim().split(/\s+/).length > 1
  ? assignee.trim().split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase()
  : assignee.slice(0, 2).toUpperCase();
export default function TaskCard({ task, onEdit, onDelete }) {
  return (
    <article className="task-card">
      <div className="task-card-top"><span className={`status-pill ${statusClass(task.status)}`}><i />{task.status}</span><details className="task-menu"><summary className="more-button" aria-label={`More options for ${task.title}`}><MoreHorizontal size={19} /></summary><div className="task-menu-items"><button type="button" onClick={onEdit}>Edit task</button><button type="button" className="danger-action" onClick={onDelete}>Delete task</button></div></details></div>
      <h3>{task.title}</h3><p className="task-description">{task.description || 'No description provided.'}</p>
      <div className="task-tag">{task.tag}</div>
      <div className="task-card-footer"><span className="due-date"><CalendarDays size={15} />{new Date(`${task.dueDate}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span><div className="task-meta"><span className={`priority priority-${task.priority.toLowerCase()}`}>{task.priority}</span><span className="mini-avatar" title={task.assignee}>{initials(task.assignee)}</span></div></div>
    </article>
  );
}
