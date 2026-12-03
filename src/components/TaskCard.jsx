
import { CalendarDays, MoreHorizontal, Paperclip } from 'lucide-react';

const statusClass = status =>
  (status || '').toLowerCase().replaceAll(' ', '-');

const initials = assignee => {
  const name = (assignee || 'User').trim();

  return name.split(/\s+/).length > 1
    ? name.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase()
    : name.slice(0, 2).toUpperCase();
};

export default function TaskCard({
  task,
  onEdit,
  onDelete,
  userRole = 'member'
}) {
  const attachments = task.attachments || [];
  const isAdmin = userRole === 'admin';

  return (
    <article className="task-card">
      <div className="task-card-top">
        <span className={`status-pill ${statusClass(task.status)}`}>
          <i />
          {task.status}
        </span>

        <details className="task-menu">
          <summary
            className="more-button"
            aria-label={`More options for ${task.title}`}
          >
            <MoreHorizontal size={19} />
          </summary>

          <div className="task-menu-items">
            <button type="button" onClick={onEdit}>
              Edit task
            </button>

            {isAdmin && (
              <button
                type="button"
                className="danger-action"
                onClick={onDelete}
              >
                Delete task
              </button>
            )}
          </div>
        </details>
      </div>

      <h3>{task.title}</h3>

      <p className="task-description">
        {task.description || 'No description provided.'}
      </p>

      <div className="task-tag">{task.tag}</div>

      {attachments.length > 0 && (
        <div className="task-attachments">
          <div className="attachment-heading">
            <Paperclip size={15} />
            <span>Attachments ({attachments.length})</span>
          </div>

          <div className="attachment-list">
            {attachments.map((attachment, index) => (
              <a
                key={attachment.publicId || index}
                href={attachment.url}
                target="_blank"
                rel="noopener noreferrer"
                className="attachment-link"
              >
                <img
                  src={attachment.url}
                  alt={attachment.originalName || 'Task attachment'}
                  className="task-attachment-image"
                />
                <span>
                  {attachment.originalName || 'View image'}
                </span>
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="task-card-footer">
        <span className="due-date">
          <CalendarDays size={15} />
          {task.dueDate
            ? new Date(`${task.dueDate}T00:00:00`).toLocaleDateString(
                'en-US',
                { month: 'short', day: 'numeric' }
              )
            : 'No due date'}
        </span>

        <div className="task-meta">
          <span className={`priority priority-${(task.priority || '').toLowerCase()}`}>
            {task.priority}
          </span>

          <span className="mini-avatar" title={task.assignee || 'Unassigned'}>
            {initials(task.assignee)}
          </span>
        </div>
      </div>
    </article>
  );
}
