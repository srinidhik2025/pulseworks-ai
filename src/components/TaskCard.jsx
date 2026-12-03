
import { useState } from 'react';
import {
  CalendarDays,
  MoreHorizontal,
  Paperclip,
  Sparkles,
  Pencil,
  Trash2
} from 'lucide-react';

import { generateTaskSummary } from '../lib/aiSummary';

const statusClass = status =>
  (status || 'To Do').toLowerCase().replaceAll(' ', '-');

const initials = assignee => {
  if (!assignee) return 'NA';

  const name =
    typeof assignee === 'string'
      ? assignee
      : assignee.name || '';

  return name
    .split(' ')
    .filter(Boolean)
    .map(word => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
};

function TaskCard({
  task,
  onEdit,
  onDelete,
  userRole = 'member'
}) {
  const [summary, setSummary] = useState('');
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  // Generate AI Task Summary
  const handleGenerateSummary = async () => {
    try {
      setSummaryLoading(true);
      setSummaryError('');
      setSummary('');

      const result = await generateTaskSummary(task);
      setSummary(result);
    } catch (error) {
      setSummaryError(
        error.message || 'Unable to generate summary.'
      );
    } finally {
      setSummaryLoading(false);
    }
  };

  const assigneeName =
    typeof task.assignee === 'string'
      ? task.assignee
      : task.assignee?.name || 'Unassigned';

  return (
    <div className="task-card">

      {/* Task Header */}
      <div className="task-card-header">

        <span className={`task-status ${statusClass(task.status)}`}>
          {task.status || 'To Do'}
        </span>

        {/* Three Dot Menu */}
        <div className="task-menu">

          <button
            type="button"
            className="task-menu-button"
            onClick={() => setMenuOpen(previous => !previous)}
            title="Task options"
            aria-label="Task options"
            aria-expanded={menuOpen}
          >
            <MoreHorizontal size={20} />
          </button>

          {menuOpen && (
            <div className="task-dropdown">

              {/* Edit available to Member and Admin */}
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onEdit?.(task);
                }}
              >
                <Pencil size={15} />
                Edit Task
              </button>

              {/* Delete available only to Admin */}
              {userRole === 'admin' && (
                <button
                  type="button"
                  className="delete-option"
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete?.(task);
                  }}
                >
                  <Trash2 size={15} />
                  Delete Task
                </button>
              )}

            </div>
          )}

        </div>
      </div>

      {/* Task Details */}
      <div className="task-card-body">

        <h3 className="task-title">
          {task.title}
        </h3>

        <p className="task-description">
          {task.description || 'No description provided.'}
        </p>

        {task.tag && (
          <span className="task-tag">
            {task.tag}
          </span>
        )}

      </div>

      {/* AI Task Auto-Summarizer */}
      <div className="ai-summary-section">

        <button
          type="button"
          className="ai-summary-button"
          onClick={handleGenerateSummary}
          disabled={summaryLoading}
        >
          <Sparkles size={16} />

          {summaryLoading
            ? 'Generating Summary...'
            : 'Generate AI Summary'}
        </button>

        {summaryError && (
          <p className="ai-summary-error">
            {summaryError}
          </p>
        )}

        {summary && (
          <div className="ai-summary-result">

            <strong>
              <Sparkles size={15} />
              AI Task Summary
            </strong>

            <p>{summary}</p>

          </div>
        )}

      </div>

      {/* Attachments */}
      {task.attachments?.length > 0 && (
        <div className="task-attachments">

          {task.attachments.map((attachment, index) => {

            const attachmentUrl =
              typeof attachment === 'string'
                ? attachment
                : attachment.url;

            const attachmentName =
              typeof attachment === 'string'
                ? `Attachment ${index + 1}`
                : attachment.name ||
                  attachment.originalName ||
                  `Attachment ${index + 1}`;

            return (
              <a
                key={attachment._id || attachment.id || index}
                href={attachmentUrl}
                target="_blank"
                rel="noreferrer"
                className="task-attachment"
              >
                <Paperclip size={14} />
                {attachmentName}
              </a>
            );
          })}

        </div>
      )}

      {/* Task Footer */}
      <div className="task-card-footer">

        <div className="task-due-date">
          <CalendarDays size={15} />

          <span>
            {task.dueDate
              ? new Date(task.dueDate).toLocaleDateString()
              : 'No due date'}
          </span>
        </div>

        <span
          className={`task-priority ${(task.priority || 'medium').toLowerCase()}`}
        >
          {task.priority || 'Medium'}
        </span>

        <div className="task-assignee">

          <span className="assignee-avatar">
            {initials(task.assignee)}
          </span>

          <span>{assigneeName}</span>

        </div>

      </div>

    </div>
  );
}

export default TaskCard;
