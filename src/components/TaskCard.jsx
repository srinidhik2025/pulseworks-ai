import { CalendarDays, MoreHorizontal } from 'lucide-react';

const statusClass = status => status.toLowerCase().replaceAll(' ', '-');
export default function TaskCard({ task }) {
  return (
    <article className="task-card">
      <div className="task-card-top"><span className={`status-pill ${statusClass(task.status)}`}><i />{task.status}</span><button className="more-button" aria-label={`More options for ${task.title}`}><MoreHorizontal size={19} /></button></div>
      <h3>{task.title}</h3><p className="task-description">{task.description || 'No description provided.'}</p>
      <div className="task-tag">{task.tag}</div>
      <div className="task-card-footer"><span className="due-date"><CalendarDays size={15} />{new Date(`${task.dueDate}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span><div className="task-meta"><span className={`priority priority-${task.priority.toLowerCase()}`}>{task.priority}</span><span className="mini-avatar">{task.assignee.slice(0,2).toUpperCase()}</span></div></div>
    </article>
  );
}
